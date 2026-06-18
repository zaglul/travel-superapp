import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.base import TimestampMixin, UUIDPrimaryKey

if TYPE_CHECKING:
    from models.booking import Booking


class Payment(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "payments"
    __table_args__ = {"schema": "travel"}

    booking_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("travel.bookings.id", ondelete="RESTRICT"),
        nullable=False, unique=True, index=True
    )

    # Core payment fields
    amount:     Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    currency:   Mapped[str]     = mapped_column(String(3), nullable=False, default="USD")
    method:     Mapped[str]     = mapped_column(
        Enum("card", "bank_transfer", "paypal", "stripe", "cash",
             name="payment_method", schema="travel"),
        nullable=False, default="card"
    )
    status:     Mapped[str]     = mapped_column(
        Enum("pending", "completed", "failed", "refunded", "partially_refunded",
             name="payment_status", schema="travel"),
        nullable=False, default="pending", index=True
    )

    # Stripe / PSP identifiers
    stripe_payment_intent_id: Mapped[str | None] = mapped_column(String(255), unique=True, index=True)
    stripe_client_secret:     Mapped[str | None] = mapped_column(String(500))
    stripe_charge_id:         Mapped[str | None] = mapped_column(String(255))

    # Refund tracking
    refunded_amount: Mapped[Decimal]      = mapped_column(Numeric(12, 2), default=0)
    refund_reason:   Mapped[str | None]  = mapped_column(Text)
    failure_reason:  Mapped[str | None]  = mapped_column(Text)
    paid_at:         Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    # Relationship
    booking: Mapped["Booking"] = relationship("Booking", back_populates="payment")

    def __repr__(self) -> str:
        return f"<Payment id={self.id} status={self.status} amount={self.amount} {self.currency}>"
