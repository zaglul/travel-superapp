import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from core.dependencies import get_current_superuser
from database import get_db
from models.user import User
from schemas.flight import FlightCreate, FlightOut, FlightSearchParams, FlightUpdate
from services.flight import create_flight, delete_flight, get_flight, list_flights, update_flight

router = APIRouter(prefix="/flights", tags=["Flights"])


@router.get("", response_model=dict)
def search_flights(
    origin: str | None = Query(None),
    destination: str | None = Query(None),
    departure_date: str | None = Query(None, description="YYYY-MM-DD"),
    cabin_class: str | None = Query(None, pattern="^(economy|business|first)$"),
    min_seats: int = Query(default=1, ge=1),
    max_price: float | None = Query(None),
    max_stops: int | None = Query(None, ge=0),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> dict:
    params = FlightSearchParams(
        origin=origin, destination=destination, departure_date=departure_date,
        cabin_class=cabin_class, min_seats=min_seats, max_price=max_price,
        max_stops=max_stops, page=page, page_size=page_size,
    )
    flights, total = list_flights(db, params)
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "results": [FlightOut.model_validate(f) for f in flights],
    }


@router.get("/{flight_id}", response_model=FlightOut)
def get_flight_detail(flight_id: uuid.UUID, db: Session = Depends(get_db)) -> FlightOut:
    return FlightOut.model_validate(get_flight(db, flight_id))


@router.post("", response_model=FlightOut, status_code=status.HTTP_201_CREATED)
def create(
    data: FlightCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_superuser),
) -> FlightOut:
    return FlightOut.model_validate(create_flight(db, data))


@router.patch("/{flight_id}", response_model=FlightOut)
def update(
    flight_id: uuid.UUID,
    data: FlightUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_superuser),
) -> FlightOut:
    return FlightOut.model_validate(update_flight(db, flight_id, data))


@router.delete("/{flight_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(
    flight_id: uuid.UUID,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_superuser),
) -> None:
    delete_flight(db, flight_id)
