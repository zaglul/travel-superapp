import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Enum, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.base import TimestampMixin, UUIDPrimaryKey

if TYPE_CHECKING:
    from models.booking import Booking
    from models.review import Review
    from models.chatbot_log import ChatbotLog


class User(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "users"
    __table_args__ = {"schema": "travel"}

    # Identity
    name:               Mapped[str]           = mapped_column(String(255), nullable=False)
    email:              Mapped[str]           = mapped_column(String(255), nullable=False, unique=True, index=True)
    hashed_password:    Mapped[str]           = mapped_column(Text, nullable=False)
    phone:              Mapped[str | None]    = mapped_column(String(30))

    # Access control
    role:               Mapped[str]           = mapped_column(
        Enum("user", "agent", "admin", name="user_role", schema="travel"),
        nullable=False, default="user"
    )
    is_active:          Mapped[bool]          = mapped_column(Boolean, nullable=False, default=True)
    is_verified:        Mapped[bool]          = mapped_column(Boolean, nullable=False, default=False)

    # Profile
    avatar_url:         Mapped[str | None]   = mapped_column(String(500))
    bio:                Mapped[str | None]   = mapped_column(Text)
    preferred_currency: Mapped[str]          = mapped_column(String(3), nullable=False, default="USD")
    preferred_language: Mapped[str]          = mapped_column(String(10), nullable=False, default="en")
    last_login_at:      Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    # Relationships
    bookings:       Mapped[list["Booking"]]    = relationship("Booking",    back_populates="user",    lazy="select")
    reviews:        Mapped[list["Review"]]     = relationship("Review",     back_populates="user",    lazy="select")
    chatbot_logs:   Mapped[list["ChatbotLog"]] = relationship("ChatbotLog", back_populates="user",    lazy="select")

    def __repr__(self) -> str:
        return f"<User id={self.id} email={self.email} role={self.role}>"
