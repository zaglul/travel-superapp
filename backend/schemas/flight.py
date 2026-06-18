import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class FlightCreate(BaseModel):
    flight_number: str = Field(max_length=20)
    airline: str = Field(max_length=100)
    origin_code: str = Field(max_length=10)
    origin_city: str = Field(max_length=100)
    destination_code: str = Field(max_length=10)
    destination_city: str = Field(max_length=100)
    departure_time: datetime
    arrival_time: datetime
    duration_minutes: int = Field(ge=1)
    cabin_class: str = Field(default="economy", max_length=20)
    total_seats: int = Field(ge=1)
    available_seats: int = Field(ge=0)
    price: Decimal = Field(gt=0)
    currency: str = Field(default="USD", max_length=3)
    stops: int = Field(ge=0, default=0)
    layover_info: str | None = None


class FlightUpdate(BaseModel):
    price: Decimal | None = Field(default=None, gt=0)
    available_seats: int | None = Field(default=None, ge=0)
    departure_time: datetime | None = None
    arrival_time: datetime | None = None


class FlightOut(FlightCreate):
    id: uuid.UUID

    model_config = {"from_attributes": True}


class FlightSearchParams(BaseModel):
    origin: str | None = None               # IATA code or city
    destination: str | None = None
    departure_date: str | None = None       # YYYY-MM-DD
    cabin_class: str | None = None          # economy | business | first
    min_seats: int = Field(default=1, ge=1)
    max_price: Decimal | None = None
    max_stops: int | None = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)
