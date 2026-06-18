import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from core.dependencies import get_current_superuser, get_current_user
from database import get_db
from models.user import User
from schemas.hotel import HotelCreate, HotelOut, HotelSearchParams, HotelUpdate
from services.hotel import create_hotel, delete_hotel, get_hotel, list_hotels, update_hotel

router = APIRouter(prefix="/hotels", tags=["Hotels"])


@router.get("", response_model=dict)
def search_hotels(
    city: str | None = Query(None),
    country: str | None = Query(None),
    min_stars: int = Query(default=1, ge=1, le=5),
    max_price: float | None = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> dict:
    params = HotelSearchParams(
        city=city, country=country, min_stars=min_stars,
        max_price=max_price, page=page, page_size=page_size,
    )
    hotels, total = list_hotels(db, params)
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "results": [HotelOut.model_validate(h) for h in hotels],
    }


@router.get("/{hotel_id}", response_model=HotelOut)
def get_hotel_detail(hotel_id: uuid.UUID, db: Session = Depends(get_db)) -> HotelOut:
    return HotelOut.model_validate(get_hotel(db, hotel_id))


@router.post("", response_model=HotelOut, status_code=status.HTTP_201_CREATED)
def create(
    data: HotelCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_superuser),
) -> HotelOut:
    return HotelOut.model_validate(create_hotel(db, data))


@router.patch("/{hotel_id}", response_model=HotelOut)
def update(
    hotel_id: uuid.UUID,
    data: HotelUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_superuser),
) -> HotelOut:
    return HotelOut.model_validate(update_hotel(db, hotel_id, data))


@router.delete("/{hotel_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(
    hotel_id: uuid.UUID,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_superuser),
) -> None:
    delete_hotel(db, hotel_id)
