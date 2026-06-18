import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from core.dependencies import get_current_user
from database import get_db
from models.user import User
from schemas.booking import BookingCreate, BookingOut, BookingStatusUpdate
from services.booking import (
    cancel_booking, create_booking, get_booking, list_user_bookings, update_booking_status,
)

router = APIRouter(prefix="/bookings", tags=["Bookings"])


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create(
    data: BookingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingOut:
    return BookingOut.model_validate(create_booking(db, current_user, data))


@router.get("", response_model=dict)
def list_my_bookings(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    bookings, total = list_user_bookings(db, current_user, page, page_size)
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "results": [BookingOut.model_validate(b) for b in bookings],
    }


@router.get("/{booking_id}", response_model=BookingOut)
def get_detail(
    booking_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingOut:
    return BookingOut.model_validate(get_booking(db, booking_id, current_user))


@router.patch("/{booking_id}/status", response_model=BookingOut)
def update_status(
    booking_id: uuid.UUID,
    data: BookingStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingOut:
    return BookingOut.model_validate(update_booking_status(db, booking_id, current_user, data))


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel(
    booking_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingOut:
    return BookingOut.model_validate(cancel_booking(db, booking_id, current_user))
