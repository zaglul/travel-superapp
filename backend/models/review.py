import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, SmallInteger, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from models.base import TimestampMixin, UUIDPrimaryKey

if TYPE_CHECKING:
    from models.user import User
    from models.tour import TourPackage
    from models.hotel import Hotel


class Review(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "reviews"
    __table_args__ = {"schema": "travel"}

    user_id:     Mapped[uuid.UUID]        = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    # Polymorphic target — exactly one FK is set per row (enforced by DB CHECK)
    tour_id:     Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.tours.id",   ondelete="CASCADE"), index=True
    )
    hotel_id:    Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("travel.hotels.id",  ondelete="CASCADE"), index=True
    )
    rating:      Mapped[int]              = mapped_column(SmallInteger, nullable=False)  # 1–5
    title:       Mapped[str | None]      = mapped_column(String(150))
    comment:     Mapped[str | None]      = mapped_column(Text)
    is_verified: Mapped[bool]            = mapped_column(Boolean, nullable=False, default=False)

    # Relationships
    user:  Mapped["User"]             = relationship("User",        back_populates="reviews")
    tour:  Mapped["TourPackage | None"]   = relationship("TourPackage",  foreign_keys=[tour_id],  back_populates="reviews")
    hotel: Mapped["Hotel | None"]         = relationship("Hotel",        foreign_keys=[hotel_id], back_populates="reviews")

    def __repr__(self) -> str:
        target = f"tour={self.tour_id}" if self.tour_id else f"hotel={self.hotel_id}"
        return f"<Review user={self.user_id} {target} rating={self.rating}>"
