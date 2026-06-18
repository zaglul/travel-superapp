import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, SmallInteger, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.base import UUIDPrimaryKey

if TYPE_CHECKING:
    from models.user import User


class ChatbotLog(UUIDPrimaryKey, Base):
    """
    Flat audit log for every chatbot interaction.
    user_id and session_id are both nullable — guest sessions have neither.
    timestamp defaults to CURRENT_TIMESTAMP per spec.
    """
    __tablename__ = "chatbot_logs"
    __table_args__ = {"schema": "travel"}

    # Nullable: guest / anonymous usage allowed
    user_id:        Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.users.id", ondelete="SET NULL"), index=True
    )
    session_id:     Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.chat_sessions.id", ondelete="SET NULL"), index=True
    )
    message:        Mapped[str]              = mapped_column(Text, nullable=False)
    response:       Mapped[str]              = mapped_column(Text, nullable=False)

    # Operational metadata
    model_used:     Mapped[str | None]      = mapped_column(Text)
    latency_ms:     Mapped[int | None]      = mapped_column(Integer)
    tokens_used:    Mapped[int | None]      = mapped_column(Integer)
    rag_used:       Mapped[bool]            = mapped_column(Boolean, nullable=False, default=False)
    rag_doc_count:  Mapped[int]             = mapped_column(SmallInteger, default=0)
    error_message:  Mapped[str | None]      = mapped_column(Text)

    # "timestamp" column name matches SQL spec
    timestamp:      Mapped[datetime]        = mapped_column(
        "timestamp", DateTime(timezone=True), server_default=func.current_timestamp(), nullable=False
    )

    user: Mapped["User | None"] = relationship("User", back_populates="chatbot_logs")

    def __repr__(self) -> str:
        return f"<ChatbotLog id={self.id} user={self.user_id} ts={self.timestamp}>"
