import random
import string
import uuid
from decimal import Decimal

from sqlalchemy.orm import Session, joinedload

from core.exceptions import BadRequestError, ForbiddenError, NotFoundError
from models.booking import Booking, BookingItem
from models.user import User
from schemas.booking import BookingCreate, BookingStatusUpdate


def _generate_reference() -> str:
    return "TRV-" + "".join(random.choices(string.ascii_uppercase + string.digits, k=8))


def create_booking(db: Session, user: User, data: BookingCreate) -> Booking:
    total = sum(item.unit_price * item.quantity for item in data.items)

    booking = Booking(
        reference=_generate_reference(),
        user_id=user.id,
        total_amount=total,
        currency=data.currency,
        notes=data.notes,
        status="pending",
    )

    for item_data in data.items:
        booking.items.append(
            BookingItem(
                item_type=item_data.item_type,
                item_id=item_data.item_id,
                item_title=item_data.item_title,
                quantity=item_data.quantity,
                unit_price=item_data.unit_price,
                subtotal=item_data.unit_price * item_data.quantity,
                meta=item_data.meta,
            )
        )

    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


def get_booking(db: Session, booking_id: uuid.UUID, user: User) -> Booking:
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.items))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not booking:
        raise NotFoundError("Booking", str(booking_id))
    if booking.user_id != user.id and not user.is_superuser:
        raise ForbiddenError("You do not have access to this booking.")
    return booking


def list_user_bookings(db: Session, user: User, page: int = 1, page_size: int = 20) -> tuple[list[Booking], int]:
    q = (
        db.query(Booking)
        .options(joinedload(Booking.items))
        .filter(Booking.user_id == user.id)
        .order_by(Booking.created_at.desc())
    )
    total = q.count()
    bookings = q.offset((page - 1) * page_size).limit(page_size).all()
    return bookings, total


def update_booking_status(db: Session, booking_id: uuid.UUID, user: User, data: BookingStatusUpdate) -> Booking:
    booking = get_booking(db, booking_id, user)

    allowed_transitions: dict[str, list[str]] = {
        "pending":   ["confirmed", "cancelled"],
        "confirmed": ["completed", "cancelled"],
        "completed": ["refunded"],
        "cancelled": [],
        "refunded":  [],
    }
    if data.status not in allowed_transitions.get(booking.status, []):
        raise BadRequestError(
            f"Cannot transition booking from '{booking.status}' to '{data.status}'."
        )

    booking.status = data.status
    db.commit()
    db.refresh(booking)
    return booking


def cancel_booking(db: Session, booking_id: uuid.UUID, user: User) -> Booking:
    booking = get_booking(db, booking_id, user)
    if booking.status not in ("pending", "confirmed"):
        raise BadRequestError("Only pending or confirmed bookings can be cancelled.")
    booking.status = "cancelled"
    db.commit()
    db.refresh(booking)
    return booking
