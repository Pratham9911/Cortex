import asyncio
import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from database import SessionLocal
from dependencies import get_current_user
from models import ProjectMember, Team, TeamDiscussion, User
from routers.teams.chats.connection_manager import manager
from routers.teams.chats.models_schemas import (
    CreateMessageRequest,
    EditMessageRequest,
    ToggleReactionRequest,
)
from routers.teams.chats.service import (
    create_message,
    delete_message,
    edit_message,
    list_messages,
    toggle_reaction,
)
from services.ai_usage import finish_ai_request, reserve_ai_request

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _require_project_member(db: Session, project_id: int, user_id: int) -> ProjectMember:
    membership = (
        db.query(ProjectMember)
        .filter(ProjectMember.project_id == project_id, ProjectMember.user_id == user_id)
        .first()
    )
    if not membership:
        raise HTTPException(status_code=403, detail="Access denied")
    return membership


def _require_team(db: Session, project_id: int, team_id: int) -> Team:
    team = db.query(Team).filter(Team.team_id == team_id, Team.project_id == project_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    return team


def _require_discussion(db: Session, team_id: int, discussion_id: int) -> TeamDiscussion:
    discussion = (
        db.query(TeamDiscussion)
        .filter(TeamDiscussion.id == discussion_id, TeamDiscussion.team_id == team_id)
        .first()
    )
    if not discussion:
        raise HTTPException(status_code=404, detail="Discussion not found")
    return discussion


# ---------------------------------------------------
# GET MESSAGES
# ---------------------------------------------------
@router.get("/projects/{project_id}/teams/{team_id}/discussions/{discussion_id}/messages")
def get_discussion_messages(
    project_id: int,
    team_id: int,
    discussion_id: int,
    limit: int = Query(10, ge=1, le=100),
    before_id: Optional[int] = Query(None),
    target_id: Optional[int] = Query(None),
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_project_member(db, project_id, user_id)
    _require_team(db, project_id, team_id)
    _require_discussion(db, team_id, discussion_id)

    messages = list_messages(
        db, discussion_id, user_id, limit=limit, before_id=before_id, target_id=target_id
    )
    has_more = len(messages) == limit if target_id is None else True
    return {
        "discussion_id": discussion_id,
        "messages": messages,
        "has_more": has_more,
    }


async def _handle_send_discussion_message(
    *,
    db: Session,
    discussion_id: int,
    project_id: int,
    team_id: int,
    user_id: int,
    user_role: str,
    content: str,
    parent_message_id: Optional[int] = None,
    selected_document_ids: Optional[list[int]] = None,
) -> dict:
    """Persist a discussion message, broadcast it, and trigger @cortex if mentioned."""
    invokes_cortex = "@cortex" in content.lower()
    usage_date = None
    if invokes_cortex:
        usage_date = reserve_ai_request(db, user_id, project_id)

    try:
        msg_data = create_message(
            db,
            discussion_id=discussion_id,
            sender_id=user_id,
            content=content,
            parent_message_id=parent_message_id,
        )
        await manager.broadcast(
            discussion_id,
            {
                "event": "new_message",
                "message": msg_data,
            },
        )
    except Exception:
        if usage_date is not None:
            finish_ai_request(db, user_id, project_id, usage_date, succeeded=False)
        raise

    if invokes_cortex:
        cleaned_query = content.replace("@Cortex", "").replace("@cortex", "").strip()
        if not cleaned_query:
            cleaned_query = content
        try:
            asyncio.create_task(
                _trigger_cortex_discussion_agent_ws(
                    discussion_id=discussion_id,
                    project_id=project_id,
                    team_id=team_id,
                    user_id=user_id,
                    user_role=user_role,
                    query_text=cleaned_query,
                    parent_message_id=msg_data.get("id"),
                    selected_document_ids=selected_document_ids,
                    usage_date=usage_date,
                )
            )
        except Exception:
            if usage_date is not None:
                finish_ai_request(db, user_id, project_id, usage_date, succeeded=False)
            raise

    return msg_data


# ---------------------------------------------------
# SEND MESSAGE (REST)
# ---------------------------------------------------
@router.post("/projects/{project_id}/teams/{team_id}/discussions/{discussion_id}/messages")
async def send_discussion_message(
    project_id: int,
    team_id: int,
    discussion_id: int,
    body: CreateMessageRequest,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    membership = _require_project_member(db, project_id, user_id)
    _require_team(db, project_id, team_id)
    _require_discussion(db, team_id, discussion_id)

    msg_data = await _handle_send_discussion_message(
        db=db,
        discussion_id=discussion_id,
        project_id=project_id,
        team_id=team_id,
        user_id=user_id,
        user_role=membership.role,
        content=body.content,
        parent_message_id=body.parent_message_id,
        selected_document_ids=body.selected_document_ids,
    )

    return {"message": "Message sent", "data": msg_data}


# ---------------------------------------------------
# REAL-TIME SSE STREAM FALLBACK
# ---------------------------------------------------
@router.get("/projects/{project_id}/teams/{team_id}/discussions/{discussion_id}/events")
async def stream_discussion_events(
    project_id: int,
    team_id: int,
    discussion_id: int,
    request: Request,
    user_id: int = Depends(get_current_user),
):
    # Verify membership using a short-lived session before opening the long-lived stream
    db = SessionLocal()
    try:
        _require_project_member(db, project_id, user_id)
        _require_team(db, project_id, team_id)
        _require_discussion(db, team_id, discussion_id)
    finally:
        db.close()

    queue = manager.subscribe_sse(discussion_id)

    async def event_generator():
        try:
            yield f"data: {json.dumps({'event': 'connected', 'discussion_id': discussion_id})}\n\n"
            while True:
                if await request.is_disconnected():
                    break
                try:
                    payload = await asyncio.wait_for(queue.get(), timeout=20.0)
                    yield f"data: {json.dumps(payload)}\n\n"
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        except asyncio.CancelledError:
            pass
        finally:
            manager.unsubscribe_sse(discussion_id, queue)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


# ---------------------------------------------------
# EDIT MESSAGE
# ---------------------------------------------------
@router.patch(
    "/projects/{project_id}/teams/{team_id}/discussions/{discussion_id}/messages/{message_id}"
)
async def update_discussion_message(
    project_id: int,
    team_id: int,
    discussion_id: int,
    message_id: int,
    body: EditMessageRequest,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_project_member(db, project_id, user_id)
    _require_team(db, project_id, team_id)
    _require_discussion(db, team_id, discussion_id)

    updated_msg = edit_message(
        db,
        discussion_id=discussion_id,
        message_id=message_id,
        user_id=user_id,
        new_content=body.content,
    )

    if not updated_msg:
        raise HTTPException(
            status_code=403,
            detail="Cannot edit message: not found, already deleted, or permission denied",
        )

    # Real-time WebSocket broadcast
    await manager.broadcast(
        discussion_id,
        {
            "event": "edit_message",
            "message": updated_msg,
        },
    )

    return {"message": "Message updated", "data": updated_msg}


# ---------------------------------------------------
# DELETE MESSAGE
# ---------------------------------------------------
@router.delete(
    "/projects/{project_id}/teams/{team_id}/discussions/{discussion_id}/messages/{message_id}"
)
async def remove_discussion_message(
    project_id: int,
    team_id: int,
    discussion_id: int,
    message_id: int,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    membership = _require_project_member(db, project_id, user_id)
    _require_team(db, project_id, team_id)
    _require_discussion(db, team_id, discussion_id)

    is_admin = membership.role == "admin"
    deleted_msg = delete_message(
        db,
        discussion_id=discussion_id,
        message_id=message_id,
        deleter_user_id=user_id,
        is_admin=is_admin,
    )

    if not deleted_msg:
        raise HTTPException(
            status_code=403,
            detail="Cannot delete message: permission denied or message not found",
        )

    # Real-time WebSocket broadcast
    await manager.broadcast(
        discussion_id,
        {
            "event": "delete_message",
            "message": deleted_msg,
        },
    )

    return {"message": "Message deleted", "data": deleted_msg}


# ---------------------------------------------------
# TOGGLE REACTION
# ---------------------------------------------------
@router.post(
    "/projects/{project_id}/teams/{team_id}/discussions/{discussion_id}/messages/{message_id}/reactions"
)
async def toggle_discussion_message_reaction(
    project_id: int,
    team_id: int,
    discussion_id: int,
    message_id: int,
    body: ToggleReactionRequest,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_project_member(db, project_id, user_id)
    _require_team(db, project_id, team_id)
    _require_discussion(db, team_id, discussion_id)

    updated_msg = toggle_reaction(
        db,
        discussion_id=discussion_id,
        message_id=message_id,
        user_id=user_id,
        emoji=body.emoji,
    )

    if not updated_msg:
        raise HTTPException(
            status_code=400,
            detail="Cannot react to deleted or non-existent message",
        )

    # Real-time WebSocket broadcast
    await manager.broadcast(
        discussion_id,
        {
            "event": "reaction_update",
            "message": updated_msg,
        },
    )

    return {"message": "Reaction updated", "data": updated_msg}


# ---------------------------------------------------
# GET REACTION DETAILS
# ---------------------------------------------------
@router.get(
    "/projects/{project_id}/teams/{team_id}/discussions/{discussion_id}/messages/{message_id}/reactions/details"
)
def get_message_reactions_details_endpoint(
    project_id: int,
    team_id: int,
    discussion_id: int,
    message_id: int,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_project_member(db, project_id, user_id)
    _require_team(db, project_id, team_id)
    _require_discussion(db, team_id, discussion_id)

    from routers.teams.chats.service import get_message_reactions_details
    reactors = get_message_reactions_details(db, discussion_id, message_id)
    return {"message_id": message_id, "reactors": reactors}


# ---------------------------------------------------
# WEBSOCKET REAL-TIME ENDPOINT
# ---------------------------------------------------
@router.websocket("/ws/discussions/{discussion_id}")
async def discussion_websocket(
    websocket: WebSocket,
    discussion_id: int,
    token: Optional[str] = Query(None),
):
    # ── IMPORTANT ──────────────────────────────────────────────────
    # In Starlette/FastAPI, calling websocket.close() BEFORE
    # websocket.accept() sends an HTTP 403 Forbidden instead of a
    # proper WebSocket close frame.  We MUST accept first, then
    # close with an application-level error code so the JS client
    # receives a clean onclose event with a reason it can display.
    # ───────────────────────────────────────────────────────────────

    if not token:
        await websocket.accept()
        await websocket.close(code=4001, reason="Missing auth token")
        return

    db = SessionLocal()
    user_id_val: Optional[int] = None
    project_id_val: Optional[int] = None
    team_id_val: Optional[int] = None
    user_role_val: str = "member"
    try:
        from supabase_client import supabase

        try:
            res = await asyncio.to_thread(supabase.auth.get_user, token)
        except Exception as auth_err:
            print(f"[WS Auth] Supabase get_user failed for discussion {discussion_id}: {auth_err}")
            await websocket.accept()
            await websocket.close(code=4001, reason="Token validation failed")
            return

        if not res or not res.user or not res.user.email:
            await websocket.accept()
            await websocket.close(code=4001, reason="Invalid token")
            return

        user = db.query(User).filter(User.email == res.user.email).first()
        if not user:
            await websocket.accept()
            await websocket.close(code=4001, reason="User not found")
            return

        discussion = db.query(TeamDiscussion).filter(TeamDiscussion.id == discussion_id).first()
        if not discussion:
            await websocket.accept()
            await websocket.close(code=4004, reason="Discussion not found")
            return

        # Check membership
        team = db.query(Team).filter(Team.team_id == discussion.team_id).first()
        if not team:
            await websocket.accept()
            await websocket.close(code=4004, reason="Team not found")
            return

        membership = (
            db.query(ProjectMember)
            .filter(ProjectMember.project_id == team.project_id, ProjectMember.user_id == user.user_id)
            .first()
        )
        if not membership:
            await websocket.accept()
            await websocket.close(code=4003, reason="Access denied")
            return

        user_id_val = user.user_id
        project_id_val = team.project_id
        team_id_val = discussion.team_id
        user_role_val = membership.role
    finally:
        # Release DB connection immediately after handshake auth instead of holding
        # a pool slot open for the lifetime of the WebSocket.
        db.close()

    try:
        await manager.connect(discussion_id, websocket)

        while True:
            data = await websocket.receive_json()
            action = data.get("action") if isinstance(data, dict) else None
            if action == "ping":
                await websocket.send_json({"event": "pong"})
                continue

            if action == "send_message":
                content = str(data.get("content", "")).strip()
                parent_id = data.get("parent_message_id")
                selected_doc_ids = data.get("selected_document_ids") or data.get("document_ids")
                if content:
                    msg_db = SessionLocal()
                    try:
                        await _handle_send_discussion_message(
                            db=msg_db,
                            discussion_id=discussion_id,
                            project_id=project_id_val,
                            team_id=team_id_val,
                            user_id=user_id_val,
                            user_role=user_role_val,
                            content=content,
                            parent_message_id=parent_id,
                            selected_document_ids=selected_doc_ids,
                        )
                    except HTTPException as error:
                        await websocket.send_json({
                            "event": "ai_quota_error",
                            "detail": error.detail,
                        })
                    finally:
                        msg_db.close()
    except WebSocketDisconnect:
        manager.disconnect(discussion_id, websocket)
    except Exception as e:
        print(f"[WebSocket Error] discussion_id={discussion_id}: {e}")
        manager.disconnect(discussion_id, websocket)


async def _trigger_cortex_discussion_agent_ws(
    discussion_id: int,
    project_id: int,
    team_id: int,
    user_id: int,
    user_role: str,
    query_text: str,
    parent_message_id: Optional[int] = None,
    selected_document_ids: Optional[list[int]] = None,
    usage_date=None,
):
    import asyncio
    from database import SessionLocal
    from routers.teams.chats.connection_manager import manager
    from routers.teams.chats.service import create_ai_message, list_messages
    from agentic.teams.discussion_agent.runner import run_discussion_agent

    db = SessionLocal()
    usage_input_tokens = 0
    usage_output_tokens = 0
    usage_succeeded = False
    try:
        await manager.broadcast(
            discussion_id,
            {
                "event": "cortex_thinking",
                "status": "Cortex is thinking...",
                "agent_name": "discussion_agent",
            },
        )

        def ws_event_callback(event_type: str, **data):
            if event_type == "reasoning":
                return

            agent = data.get("agent", "discussion_agent")
            if event_type == "agent_completed" and agent == "discussion_agent":
                return

            agent_display = (
                "Retrieval Agent" if agent == "retrieval_agent"
                else "Web Agent" if agent == "web_agent"
                else "Decision Agent" if agent == "decision_agent"
                else "Cortex"
            )

            status_text = f"{agent_display} is working..."
            if event_type == "agent_started":
                status_text = f"{agent_display}: Started task"
            elif event_type == "tool_started":
                tool = data.get("tool", "")
                if tool in ("project_search", "discussion_retrieval_agent"):
                    status_text = "Retrieval Agent: Searching team documents..."
                elif tool in ("web_search", "discussion_web_agent"):
                    status_text = "Web Agent: Searching web..."
                elif tool in ("discussion_decision_agent",):
                    status_text = "Decision Agent: Processing team decision..."
                else:
                    status_text = f"{agent_display}: Executing {tool}..."
            elif event_type == "agent_completed":
                status_text = f"{agent_display}: Finalizing response..."

            asyncio.create_task(
                manager.broadcast(
                    discussion_id,
                    {
                        "event": "cortex_thinking",
                        "status": status_text,
                        "agent_name": agent,
                    },
                )
            )

        result = await run_discussion_agent(
            question=query_text,
            project_id=project_id,
            team_id=team_id,
            discussion_id=discussion_id,
            user_id=user_id,
            user_role=user_role,
            db=db,
            selected_document_ids=selected_document_ids,
            event_callback=ws_event_callback,
            current_message_id=parent_message_id,
        )
        usage_input_tokens = int(result.get("input_tokens") or 0)
        usage_output_tokens = int(result.get("output_tokens") or 0)

        # Inject decision_proposal into ai_sources so it persists with the message
        ai_sources = result.get("sources") or {}
        decision_proposal = result.get("decision_proposal")
        if decision_proposal:
            ai_sources["decision_proposal"] = decision_proposal

        ai_msg = create_ai_message(
            db,
            discussion_id=discussion_id,
            content=result.get("answer", ""),
            parent_message_id=parent_message_id,
            ai_sources=ai_sources,
            ai_chunks=result.get("chunks"),
        )
        usage_succeeded = True

        await manager.broadcast(
            discussion_id,
            {
                "event": "new_message",
                "message": ai_msg,
            },
        )

        await manager.broadcast(
            discussion_id,
            {
                "event": "cortex_thinking",
                "status": None,
                "agent_name": None,
            },
        )
    except Exception as e:
        print(f"[Cortex WS Trigger Error] discussion_id={discussion_id}: {e}")
        await manager.broadcast(
            discussion_id,
            {
                "event": "cortex_thinking",
                "status": None,
                "agent_name": None,
            },
        )
    finally:
        try:
            if usage_date is not None:
                finish_ai_request(
                    db,
                    user_id,
                    project_id,
                    usage_date,
                    succeeded=usage_succeeded,
                    input_tokens=usage_input_tokens,
                    output_tokens=usage_output_tokens,
                )
        finally:
            db.close()
