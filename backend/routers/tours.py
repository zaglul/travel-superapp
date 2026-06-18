import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from core.dependencies import get_current_superuser
from database import get_db
from models.user import User
from schemas.tour import TourPackageCreate, TourPackageOut, TourPackageUpdate
from services.tour import (
    create_tour, delete_tour, get_tour, get_tour_by_slug, list_tours, update_tour,
)

router = APIRouter(prefix="/tours", tags=["Tours"])


@router.get("", response_model=dict)
def search_tours(
    destination: str | None = Query(None),
    country: str | None = Query(None),
    featured: bool = Query(False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> dict:
    tours, total = list_tours(db, destination=destination, country=country, featured_only=featured, page=page, page_size=page_size)
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "results": [TourPackageOut.model_validate(t) for t in tours],
    }


@router.get("/slug/{slug}", response_model=TourPackageOut)
def get_by_slug(slug: str, db: Session = Depends(get_db)) -> TourPackageOut:
    return TourPackageOut.model_validate(get_tour_by_slug(db, slug))


@router.get("/{tour_id}", response_model=TourPackageOut)
def get_tour_detail(tour_id: uuid.UUID, db: Session = Depends(get_db)) -> TourPackageOut:
    return TourPackageOut.model_validate(get_tour(db, tour_id))


@router.post("", response_model=TourPackageOut, status_code=status.HTTP_201_CREATED)
def create(
    data: TourPackageCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_superuser),
) -> TourPackageOut:
    return TourPackageOut.model_validate(create_tour(db, data))


@router.patch("/{tour_id}", response_model=TourPackageOut)
def update(
    tour_id: uuid.UUID,
    data: TourPackageUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_superuser),
) -> TourPackageOut:
    return TourPackageOut.model_validate(update_tour(db, tour_id, data))


@router.delete("/{tour_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(
    tour_id: uuid.UUID,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_superuser),
) -> None:
    delete_tour(db, tour_id)
