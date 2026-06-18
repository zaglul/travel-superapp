import uuid
from decimal import Decimal

from sqlalchemy import and_
from sqlalchemy.orm import Session, joinedload

from core.exceptions import NotFoundError
from models.hotel import Hotel, HotelRoom
from schemas.hotel import HotelCreate, HotelSearchParams, HotelUpdate


def create_hotel(db: Session, data: HotelCreate) -> Hotel:
    hotel = Hotel(**data.model_dump(exclude={"rooms"}))
    for room_data in data.rooms:
        hotel.rooms.append(HotelRoom(**room_data.model_dump()))
    db.add(hotel)
    db.commit()
    db.refresh(hotel)
    return hotel


def get_hotel(db: Session, hotel_id: uuid.UUID) -> Hotel:
    hotel = (
        db.query(Hotel)
        .options(joinedload(Hotel.rooms))
        .filter(Hotel.id == hotel_id, Hotel.is_active.is_(True))
        .first()
    )
    if not hotel:
        raise NotFoundError("Hotel", str(hotel_id))
    return hotel


def list_hotels(db: Session, params: HotelSearchParams) -> tuple[list[Hotel], int]:
    q = db.query(Hotel).options(joinedload(Hotel.rooms)).filter(Hotel.is_active.is_(True))

    if params.city:
        q = q.filter(Hotel.city.ilike(f"%{params.city}%"))
    if params.country:
        q = q.filter(Hotel.country.ilike(f"%{params.country}%"))
    if params.min_stars:
        q = q.filter(Hotel.star_rating >= params.min_stars)
    if params.max_price:
        # Filter hotels that have at least one room within the price limit
        q = q.filter(Hotel.rooms.any(HotelRoom.price_per_night <= params.max_price))

    total = q.count()
    hotels = q.offset((params.page - 1) * params.page_size).limit(params.page_size).all()
    return hotels, total


def update_hotel(db: Session, hotel_id: uuid.UUID, data: HotelUpdate) -> Hotel:
    hotel = db.get(Hotel, hotel_id)
    if not hotel:
        raise NotFoundError("Hotel", str(hotel_id))
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(hotel, field, value)
    db.commit()
    db.refresh(hotel)
    return hotel


def delete_hotel(db: Session, hotel_id: uuid.UUID) -> None:
    hotel = db.get(Hotel, hotel_id)
    if not hotel:
        raise NotFoundError("Hotel", str(hotel_id))
    hotel.is_active = False
    db.commit()
