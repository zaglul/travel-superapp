import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class BookingItemCreate(BaseModel):
    item_type: str = Field(pattern="^(flight|hotel|tour)$")
    item_id: uuid.UUID
    item_title: str = Field(max_length=255)
    quantity: int = Field(ge=1, default=1)
    unit_price: Decimal = Field(gt=0)
    meta: str | None = None   # JSON string with extra details


class BookingItemOut(BookingItemCreate):
    id: uuid.UUID
    booking_id: uuid.UUID
    subtotal: Decimal

    model_config = {"from_attributes": True}


class BookingCreate(BaseModel):
    items: list[BookingItemCreate] = Field(min_length=1)
    notes: str | None = None
    currency: str = Field(default="USD", max_length=3)


class BookingOut(BaseModel):
    id: uuid.UUID
    reference: str
    status: str
    total_amount: Decimal
    currency: str
    notes: str | None
    created_at: datetime
    updated_at: datetime
    items: list[BookingItemOut] = []

    model_config = {"from_attributes": True}


class BookingStatusUpdate(BaseModel):
    status: str = Field(pattern="^(confirmed|cancelled|completed|refunded)$")
