import uuid
from datetime import time
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, Integer, Numeric, SmallInteger, String, Text, Time
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.base import TimestampMixin, UUIDPrimaryKey

if TYPE_CHECKING:
    from models.review import Review


class Hotel(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "hotels"
    __table_args__ = {"schema": "travel"}

    name:               Mapped[str]           = mapped_column(String(255), nullable=False)
    description:        Mapped[str | None]   = mapped_column(Text)
    country:            Mapped[str]           = mapped_column(String(100), nullable=False, index=True)
    city:               Mapped[str]           = mapped_column(String(100), nullable=False, index=True)
    address:            Mapped[str | None]   = mapped_column(String(500))
    postal_code:        Mapped[str | None]   = mapped_column(String(20))
    latitude:           Mapped[Decimal | None] = mapped_column(Numeric(10, 7))
    longitude:          Mapped[Decimal | None] = mapped_column(Numeric(10, 7))

    # Classification
    star_rating:        Mapped[int]           = mapped_column(SmallInteger, nullable=False, default=3)
    rating:             Mapped[Decimal | None] = mapped_column(Numeric(2, 1))   # 1.0 – 5.0
    review_count:       Mapped[int]           = mapped_column(Integer, nullable=False, default=0)

    # Pricing
    price_per_night:    Mapped[Decimal]       = mapped_column(Numeric(12, 2), nullable=False)
    currency:           Mapped[str]           = mapped_column(String(3), nullable=False, default="USD")

    # Amenities / Media
    amenities:          Mapped[dict]          = mapped_column(JSONB, default=list)
    image_url:          Mapped[str | None]   = mapped_column(String(500))
    gallery:            Mapped[dict]          = mapped_column(JSONB, default=list)
    check_in_time:      Mapped[time | None]  = mapped_column(Time)
    check_out_time:     Mapped[time | None]  = mapped_column(Time)

    is_active:          Mapped[bool]          = mapped_column(Boolean, nullable=False, default=True)

    # Relationships
    rooms:   Mapped[list["HotelRoom"]] = relationship("HotelRoom", back_populates="hotel", cascade="all, delete-orphan")
    reviews: Mapped[list["Review"]]    = relationship("Review",    back_populates="hotel")

    def __repr__(self) -> str:
        return f"<Hotel id={self.id} name={self.name} city={self.city}>"


class HotelRoom(UUIDPrimaryKey, Base):
    __tablename__ = "hotel_rooms"
    __table_args__ = {"schema": "travel"}

    hotel_id:       Mapped[uuid.UUID]    = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.hotels.id", ondelete="CASCADE"), nullable=False, index=True
    )
    room_type:      Mapped[str]          = mapped_column(String(100), nullable=False)
    description:    Mapped[str | None]  = mapped_column(Text)
    capacity:       Mapped[int]          = mapped_column(SmallInteger, nullable=False, default=2)
    price_per_night: Mapped[Decimal]     = mapped_column(Numeric(12, 2), nullable=False)
    currency:       Mapped[str]          = mapped_column(String(3), nullable=False, default="USD")
    total_rooms:    Mapped[int]          = mapped_column(SmallInteger, nullable=False, default=1)
    available_rooms: Mapped[int]         = mapped_column(SmallInteger, nullable=False, default=1)
    bed_type:       Mapped[str | None]  = mapped_column(String(50))
    is_active:      Mapped[bool]         = mapped_column(Boolean, nullable=False, default=True)

    hotel: Mapped["Hotel"] = relationship("Hotel", back_populates="rooms")
