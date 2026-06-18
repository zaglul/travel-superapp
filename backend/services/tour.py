import uuid

from sqlalchemy.orm import Session, joinedload

from core.exceptions import NotFoundError
from models.tour import TourItineraryDay, TourPackage
from schemas.tour import TourPackageCreate, TourPackageUpdate


def create_tour(db: Session, data: TourPackageCreate) -> TourPackage:
    tour = TourPackage(**data.model_dump(exclude={"itinerary_days"}))
    for day_data in data.itinerary_days:
        tour.itinerary_days.append(TourItineraryDay(**day_data.model_dump()))
    db.add(tour)
    db.commit()
    db.refresh(tour)
    return tour


def get_tour(db: Session, tour_id: uuid.UUID) -> TourPackage:
    tour = (
        db.query(TourPackage)
        .options(joinedload(TourPackage.itinerary_days))
        .filter(TourPackage.id == tour_id, TourPackage.is_active.is_(True))
        .first()
    )
    if not tour:
        raise NotFoundError("Tour package", str(tour_id))
    return tour


def get_tour_by_slug(db: Session, slug: str) -> TourPackage:
    tour = (
        db.query(TourPackage)
        .options(joinedload(TourPackage.itinerary_days))
        .filter(TourPackage.slug == slug, TourPackage.is_active.is_(True))
        .first()
    )
    if not tour:
        raise NotFoundError("Tour package", slug)
    return tour


def list_tours(
    db: Session,
    destination: str | None = None,
    country: str | None = None,
    featured_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[TourPackage], int]:
    q = (
        db.query(TourPackage)
        .options(joinedload(TourPackage.itinerary_days))
        .filter(TourPackage.is_active.is_(True))
    )
    if destination:
        q = q.filter(TourPackage.destination.ilike(f"%{destination}%"))
    if country:
        q = q.filter(TourPackage.country.ilike(f"%{country}%"))
    if featured_only:
        q = q.filter(TourPackage.is_featured.is_(True))
    total = q.count()
    tours = q.order_by(TourPackage.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return tours, total


def update_tour(db: Session, tour_id: uuid.UUID, data: TourPackageUpdate) -> TourPackage:
    tour = db.get(TourPackage, tour_id)
    if not tour:
        raise NotFoundError("Tour package", str(tour_id))
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(tour, field, value)
    db.commit()
    db.refresh(tour)
    return tour


def delete_tour(db: Session, tour_id: uuid.UUID) -> None:
    tour = db.get(TourPackage, tour_id)
    if not tour:
        raise NotFoundError("Tour package", str(tour_id))
    tour.is_active = False
    db.commit()
