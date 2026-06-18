import uuid
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, Numeric, SmallInteger, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.base import TimestampMixin, UUIDPrimaryKey

if TYPE_CHECKING:
    from models.user import User
    from models.tour import TourPackage
    from models.hotel import HotelRoom
    from models.flight import Flight
    from models.payment import Payment


class Booking(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "bookings"
    __table_args__ = {"schema": "travel"}

    reference:      Mapped[str]           = mapped_column(String(20), nullable=False, unique=True, index=True)
    user_id:        Mapped[uuid.UUID]     = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    tour_id:        Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.tours.id", ondelete="SET NULL"), index=True
    )
    status:         Mapped[str]           = mapped_column(
        Enum("pending", "confirmed", "cancelled", "completed", "refunded",
             name="booking_status", schema="travel"),
        nullable=False, default="pending", index=True
    )
    total_price:    Mapped[Decimal]       = mapped_column(Numeric(12, 2), nullable=False)
    currency:       Mapped[str]           = mapped_column(String(3), nullable=False, default="USD")
    notes:          Mapped[str | None]   = mapped_column(Text)
    fx_rate_to_usd: Mapped[Decimal]      = mapped_column(Numeric(16, 6), default=1.0)

    # Relationships
    user:    Mapped["User"]           = relationship("User",         back_populates="bookings")
    tour:    Mapped["TourPackage | None"] = relationship("TourPackage",  back_populates="bookings")
    items:   Mapped[list["BookingItem"]]  = relationship("BookingItem",  back_populates="booking", cascade="all, delete-orphan")
    payment: Mapped["Payment | None"]     = relationship("Payment",      back_populates="booking",  uselist=False)

    def __repr__(self) -> str:
        return f"<Booking ref={self.reference} status={self.status} total={self.total_price}>"


class BookingItem(UUIDPrimaryKey, Base):
    __tablename__ = "booking_items"
    __table_args__ = {"schema": "travel"}

    booking_id:     Mapped[uuid.UUID]     = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.bookings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    item_type:      Mapped[str]           = mapped_column(
        Enum("flight", "hotel", "tour", "transfer", "activity",
             name="booking_item_type", schema="travel"),
        nullable=False
    )
    tour_id:        Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.tours.id",      ondelete="SET NULL")
    )
    hotel_room_id:  Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.hotel_rooms.id", ondelete="SET NULL")
    )
    flight_id:      Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.flights.id",    ondelete="SET NULL")
    )
    item_title:     Mapped[str]           = mapped_column(String(255), nullable=False)
    quantity:       Mapped[int]           = mapped_column(SmallInteger, nullable=False, default=1)
    unit_price:     Mapped[Decimal]       = mapped_column(Numeric(12, 2), nullable=False)
    subtotal:       Mapped[Decimal]       = mapped_column(Numeric(12, 2), nullable=False)
    meta:           Mapped[dict]          = mapped_column(JSONB, default=dict)

    booking:    Mapped["Booking"]          = relationship("Booking",    back_populates="items")
    tour:       Mapped["TourPackage | None"]   = relationship("TourPackage",  foreign_keys=[tour_id])
    hotel_room: Mapped["HotelRoom | None"]     = relationship("HotelRoom",    foreign_keys=[hotel_room_id])
    flight:     Mapped["Flight | None"]        = relationship("Flight",       foreign_keys=[flight_id])
