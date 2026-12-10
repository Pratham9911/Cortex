from sqlalchemy import (
    Column,
    Computed,
    Integer,
    BigInteger,
    Numeric,
    String,
    Text,
    DateTime,
    ForeignKey,
    Boolean,
    UniqueConstraint,
    CheckConstraint,
    Index,
    Date,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, TSVECTOR, UUID
from sqlalchemy.sql import func
from pgvector.sqlalchemy import Vector
from database import Base


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=True)
    avatar_url = Column(String, nullable=True)
    auth_user_id = Column(UUID(as_uuid=True), nullable=True)
    is_deleted = Column(Boolean, nullable=False, default=False, server_default="false")
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    plan_id = Column(UUID(as_uuid=True), ForeignKey("user_packs.id", ondelete="SET NULL"), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Project(Base):
    __tablename__ = "projects"

    project_id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    created_by = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    plan_id = Column(UUID(as_uuid=True), ForeignKey("project_packs.id", ondelete="SET NULL"), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class ProjectMember(Base):
    __tablename__ = "project_members"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.project_id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    role = Column(String, nullable=False)   # admin | member
    joined_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("project_id", "user_id", name="uq_project_user"),
    )


class AiUsageDaily(Base):
    __tablename__ = "ai_usage_daily"

    id = Column(BigInteger, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    project_id = Column(
        Integer,
        ForeignKey("projects.project_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    usage_date = Column(Date, nullable=False)
    request_count = Column(Integer, nullable=False, default=0, server_default="0")
    successful_requests = Column(Integer, nullable=False, default=0, server_default="0")
    failed_requests = Column(Integer, nullable=False, default=0, server_default="0")
    input_tokens = Column(BigInteger, nullable=False, default=0, server_default="0")
    output_tokens = Column(BigInteger, nullable=False, default=0, server_default="0")
    input_cost = Column(Numeric(20, 10), nullable=False, default=0, server_default="0")
    output_cost = Column(Numeric(20, 10), nullable=False, default=0, server_default="0")
    total_cost = Column(
        Numeric(20, 10),
        Computed("input_cost + output_cost", persisted=True),
        nullable=False,
    )
    total_tokens = Column(
        BigInteger,
        Computed("input_tokens + output_tokens", persisted=True),
        nullable=False,
    )
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    __table_args__ = (
        UniqueConstraint("user_id", "project_id", "usage_date", name="uq_ai_usage_user_project_date"),
        CheckConstraint("request_count >= 0", name="ck_ai_usage_requests_nonnegative"),
        CheckConstraint("successful_requests >= 0", name="ck_ai_usage_success_nonnegative"),
        CheckConstraint("failed_requests >= 0", name="ck_ai_usage_failed_nonnegative"),
        CheckConstraint("input_tokens >= 0", name="ck_ai_usage_input_nonnegative"),
        CheckConstraint("output_tokens >= 0", name="ck_ai_usage_output_nonnegative"),
        CheckConstraint("input_cost >= 0", name="ck_ai_usage_input_cost_nonnegative"),
        CheckConstraint("output_cost >= 0", name="ck_ai_usage_output_cost_nonnegative"),
    )


class Chat(Base):
    __tablename__ = "chats"

    chat_id = Column(Integer, primary_key=True, index=True)

    project_id = Column(
        Integer,
        ForeignKey("projects.project_id"),
        nullable=False,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False,
        index=True
    )

    title = Column(String, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )


class Message(Base):
    __tablename__ = "messages"

    message_id = Column(Integer, primary_key=True, index=True)

    chat_id = Column(
        Integer,
        ForeignKey("chats.chat_id"),
        nullable=False,
        index=True
    )

    role = Column(String, nullable=False)

    content = Column(String, nullable=False)

    sources = Column(JSONB, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class ChatHistory(Base):
    __tablename__ = "chat_histories"

    history_id = Column(Integer, primary_key=True, index=True)

    chat_id = Column(
        Integer,
        ForeignKey("chats.chat_id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True
    )

    summary = Column(String, nullable=False)

    last_summarized_message_id = Column(Integer, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )



class Document(Base):
    __tablename__ = "documents"

    document_id = Column(Integer, primary_key=True, index=True)

    project_id = Column(Integer, ForeignKey("projects.project_id"), nullable=False)

    title = Column(String, nullable=False)
    description = Column(String)

    owner_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)

    tags = Column(ARRAY(String))

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    download_access_level = Column(
    String,
    default="member"
)

    search_access_level = Column(
    String,
    default="member"
)
    allowed_team_ids = Column(
    ARRAY(Integer),
    nullable=True
)
    folder_id = Column(
    Integer,
    ForeignKey("folders.folder_id"),
    nullable=True
)
    last_modified = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    modified_by = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=True
    )
    __table_args__ = (
        UniqueConstraint("project_id", "title", name="uq_project_document_title"),
    )


class DocumentVersion(Base):
    __tablename__ = "document_versions"

    version_id = Column(Integer, primary_key=True, index=True)

    document_id = Column(Integer, ForeignKey("documents.document_id"), nullable=False)

    version_number = Column(Integer, nullable=False)

    storage_path = Column(String, nullable=False)

    file_name = Column(String, nullable=False)
    mime_type = Column(String, nullable=False)
    file_size = Column(Integer, nullable=False)

    is_active = Column(Boolean, default=True)

    uploaded_by = Column(Integer, ForeignKey("users.user_id"), nullable=False)

    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String, nullable=False, default="pending")  # pending | processing | completed | failed

    activated_by = Column(
    Integer,
    ForeignKey("users.user_id"),
    nullable=True
    )

    activated_at = Column(
        DateTime(timezone=True),
        nullable=True
    )
   
    is_deleted = Column(
        Boolean,
        default=False
    )
    
    deleted_at = Column(
        DateTime(timezone=True),
        nullable=True
    )
    
    deleted_by = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=True
    )
    __table_args__ = (
        UniqueConstraint("document_id", "version_number", name="uq_document_version"),
    )


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    chunk_id = Column(Integer, primary_key=True, index=True)

    version_id = Column(
        Integer,
        ForeignKey("document_versions.version_id"),
        nullable=False
    )
    project_id = Column(
    Integer,
    ForeignKey("projects.project_id"),
    nullable=False
    )
    chunk_index = Column(Integer, nullable=False)

    content = Column(String, nullable=False)
    page_number = Column(Integer, nullable=True)
    embedding = Column(Vector(1024))
    

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class Folder(Base):
    __tablename__ = "folders"

    folder_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    project_id = Column(
        Integer,
        ForeignKey("projects.project_id"),
        nullable=False
    )

    name = Column(
        String,
        nullable=False
    )

    created_by = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    last_modified = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    modified_by = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=True
    )

    allowed_team_ids = Column(
        ARRAY(Integer),
        nullable=True
    )

    __table_args__ = (
        UniqueConstraint(
            "project_id",
            "name",
            name="uq_project_folder_name"
        ),
    )
class ProjectAuditLog(Base):
    __tablename__ = "project_audit_logs"

    log_id = Column(Integer, primary_key=True, index=True)

    project_id = Column(
        Integer,
        ForeignKey("projects.project_id"),
        nullable=False
    )

    user_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False
    )

    action = Column(String, nullable=False)

    detail = Column(String, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class AuditLog(Base):
    __tablename__ = "audit_logs"

    log_id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)

    project_id = Column(
        Integer,
        ForeignKey("projects.project_id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    event_type = Column(String(50), nullable=False, index=True)

    actor_type = Column(String(20), nullable=False, server_default="user")
    actor_user_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    resource_type = Column(String(50), nullable=False, index=True)
    resource_id = Column(String(100), nullable=False, index=True)

    action = Column(String(20), nullable=False, index=True)

    before = Column(JSONB, nullable=True)
    after = Column(JSONB, nullable=True)

    status = Column(String(20), nullable=False, server_default="success", index=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True
    )

    metadata_ = Column("metadata", JSONB, nullable=True)

    description = Column(String(500), nullable=False)

class Team(Base):
    __tablename__ = "teams"

    team_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    project_id = Column(
        Integer,
        ForeignKey("projects.project_id"),
        nullable=False
    )

    name = Column(
        String,
        nullable=False
    )

    description = Column(
        String,
        nullable=False
    )

    tags = Column(
        ARRAY(String),
        nullable=True
    )

    created_by = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "project_id",
            "name",
            name="uq_project_team_name"
        ),
    )

class TeamMember(Base):
    __tablename__ = "team_members"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    team_id = Column(
        Integer,
        ForeignKey("teams.team_id"),
        nullable=False
    )

    user_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False
    )

    added_by = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False
    )

    added_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "team_id",
            "user_id",
            name="uq_team_member"
        ),
    )


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(Integer, ForeignKey("teams.team_id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(50), nullable=False)
    description = Column(String(150), nullable=False, default="")
    status = Column(String(20), nullable=False, default="TODO", index=True)
    due_date = Column(Date, nullable=False, index=True)
    priority = Column(String(20), nullable=False, default="MEDIUM", index=True)
    tags = Column(ARRAY(String(24)), nullable=False, default=list)
    created_by = Column(Integer, ForeignKey("users.user_id"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    __table_args__ = (
        CheckConstraint("status IN ('TODO', 'IN_PROGRESS', 'DONE')", name="ck_tasks_status"),
        CheckConstraint("priority IN ('LOW', 'MEDIUM', 'HIGH')", name="ck_tasks_priority"),
        CheckConstraint("char_length(title) BETWEEN 1 AND 50", name="ck_tasks_title_length"),
        CheckConstraint("char_length(description) <= 150", name="ck_tasks_description_length"),
        CheckConstraint("cardinality(tags) <= 3", name="ck_tasks_tag_count"),
        Index("ix_tasks_team_status_due_date", "team_id", "status", "due_date"),
    )


class TaskAssignee(Base):
    __tablename__ = "task_assignees"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)

    __table_args__ = (
        UniqueConstraint("task_id", "user_id", name="uq_task_assignee"),
    )


class Subtask(Base):
    __tablename__ = "subtasks"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(80), nullable=False)
    is_completed = Column(Boolean, nullable=False, default=False)
    position = Column(Integer, nullable=False)

    __table_args__ = (
        UniqueConstraint("task_id", "position", name="uq_subtask_position"),
        CheckConstraint("position >= 1", name="ck_subtask_position"),
        CheckConstraint("char_length(title) BETWEEN 1 AND 80", name="ck_subtask_title_length"),
    )


class TeamDiscussion(Base):
    __tablename__ = "team_discussions"

    id = Column(Integer, primary_key=True, index=True)

    team_id = Column(
        Integer,
        ForeignKey("teams.team_id"),
        nullable=False,
        index=True
    )

    name = Column(String, nullable=False)

    description = Column(String, nullable=True)

    is_pinned = Column(Boolean, default=False, nullable=False)

    created_by = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "team_id",
            "name",
            name="uq_team_discussion_name"
        ),
    )


class InboxMessage(Base):
    __tablename__ = "inbox_messages"

    message_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    receiver_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False
    )

    sender_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=True
    )

    type = Column(
        String,
        nullable=False
    )
    # invite
    # notice
    # system

    title = Column(
        String,
        nullable=False
    )

    message = Column(
        String,
        nullable=False
    )

    related_project_id = Column(
        Integer,
        ForeignKey("projects.project_id"),
        nullable=True
    )

    status = Column(
        String,
        default="unread"
    )
    # unread
    # read
    # accepted
    # rejected

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.project_id", ondelete="CASCADE"), nullable=False, index=True)
    team_id = Column(Integer, ForeignKey("teams.team_id", ondelete="CASCADE"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    type = Column(String(50), nullable=False, default="TASK_ASSIGNED")
    title = Column(String(150), nullable=False)
    message = Column(String(250), nullable=False)
    reference_type = Column(String(50), nullable=False)
    reference_id = Column(Integer, nullable=False, index=True)
    actor_id = Column(Integer, ForeignKey("users.user_id", ondelete="SET NULL"), nullable=True)
    is_read = Column(Boolean, nullable=False, default=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    read_at = Column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        CheckConstraint("type = 'TASK_ASSIGNED'", name="ck_notification_type"),
        CheckConstraint("reference_type = 'TASK'", name="ck_notification_reference_type"),
        Index("ix_notifications_user_project_read_created", "user_id", "project_id", "is_read", "created_at"),
    )


class UserIntegration(Base):
    __tablename__ = "user_integrations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    provider = Column(String, nullable=False, index=True)          # e.g. 'google', 'microsoft', 'slack'
    integration_type = Column(String, nullable=False, index=True)  # e.g. 'gmail', 'calendar', 'drive'
    provider_account_id = Column(String, nullable=True)           # e.g. Google sub / user ID
    account_email = Column(String, nullable=True)                 # e.g. user@gmail.com
    access_token = Column(String, nullable=False)                 # encrypted
    refresh_token = Column(String, nullable=True)                 # encrypted
    token_expires_at = Column(DateTime(timezone=True), nullable=True)
    scopes = Column(ARRAY(String), nullable=True)
    metadata_ = Column("metadata", JSONB, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    __table_args__ = (
        UniqueConstraint("user_id", "provider", "integration_type", name="uq_user_provider_integration"),
    )


class DiscussionMessage(Base):
    __tablename__ = "discussion_messages"

    id = Column(Integer, primary_key=True, index=True)
    discussion_id = Column(
        Integer,
        ForeignKey("team_discussions.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    sender_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=True,
        index=True
    )
    content = Column(Text, nullable=False)
    parent_message_id = Column(
        Integer,
        ForeignKey("discussion_messages.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    is_deleted = Column(Boolean, default=False, nullable=False)
    is_ai_message = Column(Boolean, default=False, nullable=False, server_default="false")
    ai_sources = Column(JSONB, nullable=True)
    ai_chunks = Column(JSONB, nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )


class DiscussionSTM(Base):
    __tablename__ = "discussion_stm"

    id = Column(Integer, primary_key=True, index=True)
    discussion_id = Column(
        Integer,
        ForeignKey("team_discussions.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True
    )
    summary = Column(Text, nullable=True)
    last_summarized_message_id = Column(Integer, nullable=True)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )


class DiscussionMessageReaction(Base):
    __tablename__ = "discussion_message_reactions"

    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(
        Integer,
        ForeignKey("discussion_messages.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    user_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False,
        index=True
    )
    emoji = Column(String(10), nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "message_id",
            "user_id",
            "emoji",
            name="uq_msg_user_emoji"
        ),
    )


class Decision(Base):
    __tablename__ = "decisions"

    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(
        Integer,
        ForeignKey("teams.team_id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    created_by = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False
    )
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
    embedding = Column(Vector(1024), nullable=True)
    search_vector = Column(TSVECTOR, nullable=True)
    status = Column(String, default="approved", nullable=False, server_default="approved")
    approved_by = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=True
    )
    approved_at = Column(
        DateTime(timezone=True),
        nullable=True
    )


class DecisionParticipant(Base):
    __tablename__ = "decision_participants"

    id = Column(Integer, primary_key=True, index=True)
    decision_id = Column(
        Integer,
        ForeignKey("decisions.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    user_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False,
        index=True
    )
    role = Column(String, nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "decision_id",
            "user_id",
            name="uq_decision_participant"
        ),
    )


class UserFeedback(Base):
    __tablename__ = "user_feedback"

    feedback_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    name = Column(String, nullable=False)
    email = Column(String, nullable=False, index=True)
    category = Column(String, nullable=False, default="general", server_default="general")
    feedback = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
