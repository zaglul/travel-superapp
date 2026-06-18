import uuid
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class HotelRoomCreate(BaseModel):
    room_type: str = Field(max_length=100)
    description: str | None = None
    capacity: int = Field(ge=1, le=20, default=2)
    price_per_night: Decimal = Field(gt=0)
    currency: str = Field(default="USD", max_length=3)
    total_rooms: int = Field(ge=1, default=1)
    available_rooms: int = Field(ge=0, default=1)


class HotelRoomOut(HotelRoomCreate):
    id: uuid.UUID
    hotel_id: uuid.UUID
    is_active: bool

    model_config = {"from_attributes": True}


class HotelCreate(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    description: str | None = None
    country: str = Field(max_length=100)
    city: str = Field(max_length=100)
    address: str | None = None
    star_rating: int = Field(ge=1, le=5, default=3)
    amenities: str | None = None
    image_url: str | None = None
    rooms: list[HotelRoomCreate] = []


class HotelUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=255)
    description: str | None = None
    star_rating: int | None = Field(default=None, ge=1, le=5)
    amenities: str | None = None
    image_url: str | None = None
    is_active: bool | None = None


class HotelOut(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None
    country: str
    city: str
    address: str | None
    star_rating: int
    amenities: str | None
    image_url: str | None
    is_active: bool
    rooms: list[HotelRoomOut] = []

    model_config = {"from_attributes": True}


class HotelSearchParams(BaseModel):
    city: str | None = None
    country: str | None = None
    check_in: date | None = None
    check_out: date | None = None
    guests: int = Field(default=1, ge=1)
    min_stars: int = Field(default=1, ge=1, le=5)
    max_price: Decimal | None = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)
