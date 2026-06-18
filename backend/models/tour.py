import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Date, Enum, ForeignKey, Numeric, SmallInteger, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.base import TimestampMixin, UUIDPrimaryKey

if TYPE_CHECKING:
    from models.booking import Booking
    from models.review import Review
    from models.user import User


class TourPackage(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "tours"
    __table_args__ = {"schema": "travel"}

    # Identity
    title:              Mapped[str]           = mapped_column(String(255), nullable=False)
    slug:               Mapped[str]           = mapped_column(String(320), nullable=False, unique=True, index=True)

    # Content
    description:        Mapped[str | None]   = mapped_column(Text)
    highlights:         Mapped[str | None]   = mapped_column(Text)
    includes:           Mapped[str | None]   = mapped_column(Text)
    excludes:           Mapped[str | None]   = mapped_column(Text)
    image_url:          Mapped[str | None]   = mapped_column(String(500))
    gallery:            Mapped[dict]         = mapped_column(JSONB, default=list)

    # Geography — JSONB array: [{"name":"Paris","country":"France","nights":3}]
    destinations:       Mapped[dict]         = mapped_column(JSONB, nullable=False, default=list)
    primary_country:    Mapped[str | None]   = mapped_column(String(100), index=True)

    # Scheduling & capacity
    duration_days:      Mapped[int]          = mapped_column(SmallInteger, nullable=False)
    max_group_size:     Mapped[int]          = mapped_column(SmallInteger, nullable=False, default=15)
    available_slots:    Mapped[int]          = mapped_column(SmallInteger, nullable=False, default=15)
    difficulty:         Mapped[str]          = mapped_column(
        Enum("easy", "moderate", "challenging", name="tour_difficulty", schema="travel"),
        nullable=False, default="easy"
    )
    start_date:         Mapped[date | None]  = mapped_column(Date)
    end_date:           Mapped[date | None]  = mapped_column(Date)

    # Pricing
    price:              Mapped[Decimal]      = mapped_column(Numeric(12, 2), nullable=False)
    currency:           Mapped[str]          = mapped_column(String(3), nullable=False, default="USD")
    discount_pct:       Mapped[Decimal]      = mapped_column(Numeric(5, 2), default=0)

    # Status
    is_active:          Mapped[bool]         = mapped_column(Boolean, nullable=False, default=True)
    is_featured:        Mapped[bool]         = mapped_column(Boolean, nullable=False, default=False)

    # Ownership
    created_by:         Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.users.id", ondelete="SET NULL"), index=True
    )

    # Relationships
    creator:            Mapped["User | None"]           = relationship("User",               foreign_keys=[created_by])
    bookings:           Mapped[list["Booking"]]         = relationship("Booking",            back_populates="tour",        lazy="select")
    reviews:            Mapped[list["Review"]]          = relationship("Review",             back_populates="tour",        lazy="select")
    itinerary_days:     Mapped[list["TourItineraryDay"]] = relationship(
        "TourItineraryDay", back_populates="tour", cascade="all, delete-orphan",
        order_by="TourItineraryDay.day_number"
    )

    @property
    def effective_price(self) -> Decimal:
        return self.price * (1 - (self.discount_pct or 0) / 100)

    def __repr__(self) -> str:
        return f"<Tour id={self.id} slug={self.slug} price={self.price}>"


class TourItineraryDay(UUIDPrimaryKey, Base):
    __tablename__ = "tour_itinerary_days"
    __table_args__ = {"schema": "travel"}

    tour_id:            Mapped[uuid.UUID]    = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.tours.id", ondelete="CASCADE"), nullable=False, index=True
    )
    day_number:         Mapped[int]          = mapped_column(SmallInteger, nullable=False)
    title:              Mapped[str]          = mapped_column(String(255), nullable=False)
    description:        Mapped[str | None]  = mapped_column(Text)
    accommodation:      Mapped[str | None]  = mapped_column(String(255))
    meals_included:     Mapped[str | None]  = mapped_column(String(20))
    activities:         Mapped[dict]        = mapped_column(JSONB, default=list)

    tour: Mapped["TourPackage"] = relationship("TourPackage", back_populates="itinerary_days")
