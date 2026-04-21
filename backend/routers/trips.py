from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Dict, List

from backend import models, schemas
from backend.database import get_db

router = APIRouter()

# ─────────────────────────────────────────────────────────────────────────────
# Airline weight presets
# Keys are lowercase airline identifiers used as a convenience lookup.
# Frontend can fetch these and auto-fill cabin/checked limits on trip creation.
# ─────────────────────────────────────────────────────────────────────────────
AIRLINE_PRESETS: Dict[str, Dict[str, float]] = {
    "indigo":    {"cabin": 7.0,  "checked": 15.0},
    "spicejet":  {"cabin": 7.0,  "checked": 20.0},
    "air_india": {"cabin": 8.0,  "checked": 25.0},
    "emirates":  {"cabin": 7.0,  "checked": 30.0},
    "vistara":   {"cabin": 7.0,  "checked": 20.0},
    "custom":    {"cabin": 0.0,  "checked": 0.0},
}


# ─── GET /airlines ────────────────────────────────────────────────────────────
@router.get("/airlines", response_model=Dict[str, Dict[str, float]])
def get_airlines():
    """
    Return all airline baggage weight presets.
    Frontend uses this to auto-populate weight limits when creating a trip.
    """
    return AIRLINE_PRESETS


# ─── POST /trips ──────────────────────────────────────────────────────────────
@router.post(
    "",
    response_model=schemas.Trip,
    status_code=status.HTTP_201_CREATED,
)
def create_trip(trip: schemas.TripCreate, db: Session = Depends(get_db)):
    """
    Create a new trip.
    Validates all fields via Pydantic — trip_type must be a valid enum value.
    If the airline matches an AIRLINE_PRESETS key and both weight limits are 0,
    auto-fills the limits from the preset.
    """
    data = trip.model_dump()

    # Auto-fill weight limits from airline preset if not explicitly set
    airline_key = data["airline"].lower().replace(" ", "_")
    if airline_key in AIRLINE_PRESETS:
        preset = AIRLINE_PRESETS[airline_key]
        if data["weight_limit_cabin"] == 0.0:
            data["weight_limit_cabin"] = preset["cabin"]
        if data["weight_limit_checked"] == 0.0:
            data["weight_limit_checked"] = preset["checked"]

    db_trip = models.Trip(**data)
    db.add(db_trip)
    db.commit()
    db.refresh(db_trip)
    return db_trip


# ─── GET /trips ───────────────────────────────────────────────────────────────
@router.get("", response_model=List[schemas.TripSummary])
def list_trips(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    """
    List all trips as lightweight summaries (id, name, destination, travel_date).
    Ordered by travel_date ascending so upcoming trips appear first.
    """
    trips = (
        db.query(models.Trip)
        .order_by(models.Trip.travel_date.asc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return trips


# ─── GET /trips/{trip_id} ─────────────────────────────────────────────────────
@router.get("/{trip_id}", response_model=schemas.Trip)
def get_trip(trip_id: int, db: Session = Depends(get_db)):
    """Return full trip details for a given trip ID."""
    db_trip = db.query(models.Trip).filter(models.Trip.id == trip_id).first()
    if not db_trip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trip with id={trip_id} not found",
        )
    return db_trip


# ─── PUT /trips/{trip_id} ─────────────────────────────────────────────────────
@router.put("/{trip_id}", response_model=schemas.Trip)
def update_trip(
    trip_id: int,
    trip_update: schemas.TripUpdate,
    db: Session = Depends(get_db),
):
    """
    Partially or fully update a trip.
    Only fields explicitly provided in the request body are updated
    (exclude_unset=True ensures missing fields are not overwritten).
    """
    db_trip = db.query(models.Trip).filter(models.Trip.id == trip_id).first()
    if not db_trip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trip with id={trip_id} not found",
        )

    for field, value in trip_update.model_dump(exclude_unset=True).items():
        setattr(db_trip, field, value)

    db.commit()
    db.refresh(db_trip)
    return db_trip


# ─── DELETE /trips/{trip_id} ──────────────────────────────────────────────────
@router.delete("/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trip(trip_id: int, db: Session = Depends(get_db)):
    """
    Delete a trip and cascade-delete all associated PackingListItems.
    SQLAlchemy relationship + FK ensures referential integrity; we also
    explicitly delete packing list rows first to avoid FK constraint errors
    in SQLite (which doesn't enforce FK by default but good practice).
    """
    db_trip = db.query(models.Trip).filter(models.Trip.id == trip_id).first()
    if not db_trip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trip with id={trip_id} not found",
        )

    # Explicitly cascade-delete associated packing list items
    db.query(models.PackingListItem).filter(
        models.PackingListItem.trip_id == trip_id
    ).delete(synchronize_session=False)

    db.delete(db_trip)
    db.commit()
    # 204 No Content — no response body
