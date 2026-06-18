import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class PaymentIntentOut(BaseModel):
    payment_id: uuid.UUID
    client_secret: str
    amount: Decimal
    currency: str
    status: str


class PaymentOut(BaseModel):
    id: uuid.UUID
    booking_id: uuid.UUID
    status: str
    amount: Decimal
    currency: str
    stripe_payment_intent_id: str | None
    refunded_amount: Decimal | None
    refund_reason: str | None
    failure_reason: str | None
    paid_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class RefundRequest(BaseModel):
    amount: Decimal | None = Field(default=None, gt=0)   # None = full refund
    reason: str = Field(max_length=500)
