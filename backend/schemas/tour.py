import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class TourItineraryDayCreate(BaseModel):
    day_number: int = Field(ge=1)
    title: str = Field(max_length=255)
    description: str | None = None
    accommodation: str | None = None
    meals_included: str | None = None


class TourItineraryDayOut(TourItineraryDayCreate):
    id: uuid.UUID
    tour_id: uuid.UUID

    model_config = {"from_attributes": True}


class TourPackageCreate(BaseModel):
    title: str = Field(min_length=3, max_length=255)
    slug: str = Field(min_length=3, max_length=300)
    description: str | None = None
    destination: str = Field(max_length=255)
    country: str = Field(max_length=100)
    duration_days: int = Field(ge=1)
    max_group_size: int = Field(ge=1, default=15)
    available_slots: int = Field(ge=0, default=15)
    price_per_person: Decimal = Field(gt=0)
    currency: str = Field(default="USD", max_length=3)
    difficulty: str = Field(default="easy", max_length=20)
    includes: str | None = None
    excludes: str | None = None
    image_url: str | None = None
    is_featured: bool = False
    start_date: datetime | None = None
    end_date: datetime | None = None
    itinerary_days: list[TourItineraryDayCreate] = []


class TourPackageUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=255)
    description: str | None = None
    price_per_person: Decimal | None = Field(default=None, gt=0)
    available_slots: int | None = Field(default=None, ge=0)
    is_active: bool | None = None
    is_featured: bool | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None


class TourPackageOut(BaseModel):
    id: uuid.UUID
    title: str
    slug: str
    description: str | None
    destination: str
    country: str
    duration_days: int
    max_group_size: int
    available_slots: int
    price_per_person: Decimal
    currency: str
    difficulty: str
    includes: str | None
    excludes: str | None
    image_url: str | None
    is_active: bool
    is_featured: bool
    start_date: datetime | None
    end_date: datetime | None
    itinerary_days: list[TourItineraryDayOut] = []

    model_config = {"from_attributes": True}
