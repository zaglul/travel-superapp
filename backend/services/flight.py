import uuid
from datetime import date

from sqlalchemy.orm import Session

from core.exceptions import NotFoundError
from models.flight import Flight
from schemas.flight import FlightCreate, FlightSearchParams, FlightUpdate


def create_flight(db: Session, data: FlightCreate) -> Flight:
    flight = Flight(**data.model_dump())
    db.add(flight)
    db.commit()
    db.refresh(flight)
    return flight


def get_flight(db: Session, flight_id: uuid.UUID) -> Flight:
    flight = db.get(Flight, flight_id)
    if not flight:
        raise NotFoundError("Flight", str(flight_id))
    return flight


def list_flights(db: Session, params: FlightSearchParams) -> tuple[list[Flight], int]:
    q = db.query(Flight).filter(Flight.available_seats >= params.min_seats)

    if params.origin:
        q = q.filter(
            (Flight.origin_code.ilike(params.origin)) | (Flight.origin_city.ilike(f"%{params.origin}%"))
        )
    if params.destination:
        q = q.filter(
            (Flight.destination_code.ilike(params.destination))
            | (Flight.destination_city.ilike(f"%{params.destination}%"))
        )
    if params.departure_date:
        dep = date.fromisoformat(params.departure_date)
        q = q.filter(Flight.departure_time.cast("date") == dep)
    if params.cabin_class:
        q = q.filter(Flight.cabin_class == params.cabin_class)
    if params.max_price:
        q = q.filter(Flight.price <= params.max_price)
    if params.max_stops is not None:
        q = q.filter(Flight.stops <= params.max_stops)

    q = q.order_by(Flight.departure_time.asc())
    total = q.count()
    flights = q.offset((params.page - 1) * params.page_size).limit(params.page_size).all()
    return flights, total


def update_flight(db: Session, flight_id: uuid.UUID, data: FlightUpdate) -> Flight:
    flight = db.get(Flight, flight_id)
    if not flight:
        raise NotFoundError("Flight", str(flight_id))
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(flight, field, value)
    db.commit()
    db.refresh(flight)
    return flight


def delete_flight(db: Session, flight_id: uuid.UUID) -> None:
    flight = db.get(Flight, flight_id)
    if not flight:
        raise NotFoundError("Flight", str(flight_id))
    db.delete(flight)
    db.commit()
