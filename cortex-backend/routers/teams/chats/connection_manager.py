import asyncio
from typing import Dict, Set
from fastapi import WebSocket


class DiscussionConnectionManager:
    def __init__(self):
        # Maps discussion_id -> Set[WebSocket]
        self.active_connections: Dict[int, Set[WebSocket]] = {}
        # Maps discussion_id -> Set[asyncio.Queue] for SSE real-time fallback
        self.sse_subscribers: Dict[int, Set[asyncio.Queue]] = {}

    async def connect(self, discussion_id: int, websocket: WebSocket):
        await websocket.accept()
        if discussion_id not in self.active_connections:
            self.active_connections[discussion_id] = set()
        self.active_connections[discussion_id].add(websocket)

    def disconnect(self, discussion_id: int, websocket: WebSocket):
        if discussion_id in self.active_connections:
            self.active_connections[discussion_id].discard(websocket)
            if not self.active_connections[discussion_id]:
                del self.active_connections[discussion_id]

    def subscribe_sse(self, discussion_id: int) -> asyncio.Queue:
        queue: asyncio.Queue = asyncio.Queue(maxsize=100)
        if discussion_id not in self.sse_subscribers:
            self.sse_subscribers[discussion_id] = set()
        self.sse_subscribers[discussion_id].add(queue)
        return queue

    def unsubscribe_sse(self, discussion_id: int, queue: asyncio.Queue):
        subscribers = self.sse_subscribers.get(discussion_id)
        if not subscribers:
            return
        subscribers.discard(queue)
        if not subscribers:
            del self.sse_subscribers[discussion_id]

    async def broadcast(self, discussion_id: int, message: dict):
        if discussion_id in self.active_connections:
            dead_sockets = set()
            for connection in list(self.active_connections[discussion_id]):
                try:
                    await connection.send_json(message)
                except Exception:
                    dead_sockets.add(connection)

            for dead in dead_sockets:
                self.disconnect(discussion_id, dead)

        subscribers = self.sse_subscribers.get(discussion_id)
        if subscribers:
            for queue in list(subscribers):
                if queue.full():
                    try:
                        queue.get_nowait()
                    except asyncio.QueueEmpty:
                        pass
                try:
                    queue.put_nowait(message)
                except asyncio.QueueFull:
                    pass


manager = DiscussionConnectionManager()
