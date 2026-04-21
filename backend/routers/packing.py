from collections import defaultdict
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from backend import models, schemas
from backend.algorithm.knapsack import get_algorithm_complexity
from backend.algorithm.knapsack_optimized import run_packing_algorithm_with_optimization
from backend.database import get_db
from backend.weather import get_weather_for_destination

router = APIRouter()


# ─── Helper: fetch trip or 404 ────────────────────────────────────────────────
def _get_trip_or_404(trip_id: int, db: Session) -> models.Trip:
    trip = db.query(models.Trip).filter(models.Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trip with id={trip_id} not found",
        )
    return trip


# ─── Helper: serialize all items from DB to algorithm-ready dicts ─────────────
def _items_to_dicts(items: List[models.Item]) -> list[dict]:
    return [
        {
            "id":             item.id,
            "name":           item.name,
            "category":       item.category.value if hasattr(item.category, "value") else item.category,
            "weight_kg":      item.weight_kg,
            "priority_score": item.priority_score,
            "is_essential":   item.is_essential,
        }
        for item in items
    ]


# ─── Helper: wipe previous packing results for a trip ─────────────────────────
def _clear_packing_list(trip_id: int, db: Session) -> None:
    db.query(models.PackingListItem).filter(
        models.PackingListItem.trip_id == trip_id
    ).delete(synchronize_session=False)
    db.flush()


# ─── Helper: persist algorithm result into PackingListItem rows ───────────────
def _save_packing_result(
    trip_id: int,
    cabin_items: list[dict],
    checked_items: list[dict],
    excluded_items: list[dict],
    db: Session,
) -> None:
    rows: list[models.PackingListItem] = []

    for item in cabin_items:
        if item["item_id"] is None:
            continue
        rows.append(models.PackingListItem(
            trip_id=trip_id,
            item_id=item["item_id"],
            bag_type=models.BagType.cabin,
            included=True,
            value_weight_ratio=item["ratio"],
        ))

    for item in checked_items:
        if item["item_id"] is None:
            continue
        rows.append(models.PackingListItem(
            trip_id=trip_id,
            item_id=item["item_id"],
            bag_type=models.BagType.checked,
            included=True,
            value_weight_ratio=item["ratio"],
        ))

    for item in excluded_items:
        if item["item_id"] is None:
            continue
        rows.append(models.PackingListItem(
            trip_id=trip_id,
            item_id=item["item_id"],
            bag_type=models.BagType.cabin,   # default bag_type for excluded rows
            included=False,
            value_weight_ratio=item["ratio"],
        ))

    db.add_all(rows)
    db.commit()


# ─────────────────────────────────────────────────────────────────────────────
# POST /pack/{trip_id}
# ─────────────────────────────────────────────────────────────────────────────
@router.post(
    "/{trip_id}",
    response_model=schemas.PackResultOut,
    status_code=status.HTTP_200_OK,
)
def run_packing(
    trip_id: int,
    body: schemas.PackRequest = None,
    db: Session = Depends(get_db),
):
    """
    Core endpoint: runs the Modified Greedy Knapsack algorithm for a trip.

    Steps:
      1. Fetch trip from DB → validate existence + extract weight limits / trip_type
      2. Fetch ALL items from Item table
      3. Call run_packing_algorithm() with optional weather_condition from body
      4. Clear any previous PackingListItem rows for this trip
      5. Persist new packing result rows
      6. Return full algorithm result + metadata
    """
    # Step 1 — Fetch trip
    trip = _get_trip_or_404(trip_id, db)

    # Step 2 — Fetch all items
    all_items = db.query(models.Item).all()
    if not all_items:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No items in database. Run seed_data.py first.",
        )

    # Step 3 — Run algorithm
    weather = "normal"  # Default fallback
    
    if body and body.weather_condition and body.weather_condition != "normal":
        weather = body.weather_condition
    else:
        # Try to auto-fetch weather using trip dest and travel_date
        try:
            weather_data = get_weather_for_destination(trip.destination, str(trip.travel_date))
            if not weather_data.get("error"):
                weather = weather_data.get("weather_condition", "normal")
        except Exception:
            # Weather is enhancement, not dependency. If any error (network, openweather limit), fallback to normal
            pass

    trip_type = trip.trip_type.value if hasattr(trip.trip_type, "value") else trip.trip_type

    result = run_packing_algorithm_with_optimization(
        items=_items_to_dicts(all_items),
        cabin_limit=trip.weight_limit_cabin,
        checked_limit=trip.weight_limit_checked,
        trip_type=trip_type,
        weather_condition=weather,
        duration_days=trip.duration_days,
    )

    # Step 4 — Clear previous results
    _clear_packing_list(trip_id, db)

    # Step 5 — Persist new results
    _save_packing_result(
        trip_id=trip_id,
        cabin_items=result["cabin_bag"],
        checked_items=result["checked_bag"],
        excluded_items=result["excluded_items"],
        db=db,
    )

    # Step 6 — Return enriched response
    return schemas.PackResultOut(
        trip_id=trip_id,
        cabin_bag=[schemas.PackedItemOut(**i) for i in result["cabin_bag"]],
        checked_bag=[schemas.PackedItemOut(**i) for i in result["checked_bag"]],
        excluded_items=[schemas.PackedItemOut(**i) for i in result["excluded_items"]],
        total_cabin_weight=result["total_cabin_weight"],
        total_checked_weight=result["total_checked_weight"],
        weight_utilization_cabin=result["weight_utilization_cabin"],
        weight_utilization_checked=result["weight_utilization_checked"],
        algorithm_steps=result["algorithm_steps"],
        algorithm_info=result.get("algorithm_info", get_algorithm_complexity()),
    )


# ─────────────────────────────────────────────────────────────────────────────
# GET /pack/{trip_id}/result
# ─────────────────────────────────────────────────────────────────────────────
@router.get(
    "/{trip_id}/result",
    response_model=schemas.PackResultOut,
)
def get_packing_result(trip_id: int, db: Session = Depends(get_db)):
    """
    Return the saved packing list for a trip, split into cabin / checked / excluded.
    Joins with the Item table to provide full item details.
    Raises 404 if the trip doesn't exist, and 422 if no packing run has been done yet.
    """
    trip = _get_trip_or_404(trip_id, db)

    rows: list[models.PackingListItem] = (
        db.query(models.PackingListItem)
        .options(joinedload(models.PackingListItem.item))
        .filter(models.PackingListItem.trip_id == trip_id)
        .all()
    )

    if not rows:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No packing list found for this trip. Run POST /pack/{trip_id} first.",
        )

    def _row_to_packed_item(row: models.PackingListItem) -> schemas.PackedItemOut:
        item = row.item
        return schemas.PackedItemOut(
            item_id=item.id,
            name=item.name,
            weight_kg=item.weight_kg,
            adjusted_priority=float(item.priority_score),  # stored priority (post-run)
            ratio=row.value_weight_ratio,
            reason="Loaded from saved packing list",
            is_essential=item.is_essential,
            category=item.category.value if hasattr(item.category, "value") else item.category,
        )

    cabin_bag   = [_row_to_packed_item(r) for r in rows if r.included and r.bag_type == models.BagType.cabin]
    checked_bag = [_row_to_packed_item(r) for r in rows if r.included and r.bag_type == models.BagType.checked]
    excluded    = [_row_to_packed_item(r) for r in rows if not r.included]

    total_cabin   = sum(i.weight_kg for i in cabin_bag)
    total_checked = sum(i.weight_kg for i in checked_bag)

    util_cabin   = round(min(total_cabin   / trip.weight_limit_cabin   * 100, 100.0), 2) if trip.weight_limit_cabin   > 0 else 0.0
    util_checked = round(min(total_checked / trip.weight_limit_checked * 100, 100.0), 2) if trip.weight_limit_checked > 0 else 0.0

    return schemas.PackResultOut(
        trip_id=trip_id,
        cabin_bag=cabin_bag,
        checked_bag=checked_bag,
        excluded_items=excluded,
        total_cabin_weight=round(total_cabin, 3),
        total_checked_weight=round(total_checked, 3),
        weight_utilization_cabin=util_cabin,
        weight_utilization_checked=util_checked,
        algorithm_steps=["Loaded from database — re-run POST /pack/{trip_id} to refresh."],
        algorithm_info=get_algorithm_complexity(),
    )


# ─────────────────────────────────────────────────────────────────────────────
# PATCH /pack/{trip_id}/item/{item_id}
# ─────────────────────────────────────────────────────────────────────────────
@router.patch(
    "/{trip_id}/item/{item_id}",
    response_model=schemas.PackingListItem,
)
def override_packing_item(
    trip_id: int,
    item_id: int,
    body: schemas.PackingItemOverrideRequest,
    db: Session = Depends(get_db),
):
    """
    Manually toggle an item's included/excluded status.

    Weight validation:
      - If overriding to included=True, checks that the bag doesn't exceed its weight limit.
      - If validation fails, returns HTTP 422 with descriptive message.
    """
    trip = _get_trip_or_404(trip_id, db)

    # Find the packing list row
    pli = (
        db.query(models.PackingListItem)
        .options(joinedload(models.PackingListItem.item))
        .filter(
            models.PackingListItem.trip_id == trip_id,
            models.PackingListItem.item_id == item_id,
        )
        .first()
    )
    if not pli:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Packing list entry for item_id={item_id} in trip_id={trip_id} not found.",
        )

    # Determine the effective bag_type (use body override or keep existing)
    target_bag = body.bag_type if body.bag_type else pli.bag_type

    # Weight constraint check only when adding an item
    if body.included:
        limit = (
            trip.weight_limit_cabin
            if target_bag == models.BagType.cabin
            else trip.weight_limit_checked
        )
        label = target_bag.value if hasattr(target_bag, "value") else target_bag

        # Sum current weight of all included items in the target bag (excluding this item)
        current_weight = (
            db.query(models.Item.weight_kg)
            .join(
                models.PackingListItem,
                models.Item.id == models.PackingListItem.item_id,
            )
            .filter(
                models.PackingListItem.trip_id == trip_id,
                models.PackingListItem.bag_type == target_bag,
                models.PackingListItem.included == True,          # noqa: E712
                models.PackingListItem.item_id != item_id,        # exclude self
            )
            .all()
        )
        used = sum(row[0] for row in current_weight)

        if used + pli.item.weight_kg > limit:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"Adding '{pli.item.name}' ({pli.item.weight_kg}kg) to {label} bag "
                    f"would exceed the {limit}kg limit "
                    f"(currently used: {round(used, 3)}kg)."
                ),
            )

    # Apply override
    pli.included = body.included
    pli.bag_type = target_bag
    db.commit()
    db.refresh(pli)
    return pli


# ─────────────────────────────────────────────────────────────────────────────
# GET /pack/{trip_id}/summary
# ─────────────────────────────────────────────────────────────────────────────
@router.get(
    "/{trip_id}/summary",
    response_model=schemas.PackingSummaryOut,
)
def get_packing_summary(trip_id: int, db: Session = Depends(get_db)):
    """
    Return a high-level packing summary for the trip dashboard view.
    Includes weight utilization, category breakdown, and essential-item status.
    """
    trip = _get_trip_or_404(trip_id, db)

    rows: list[models.PackingListItem] = (
        db.query(models.PackingListItem)
        .options(joinedload(models.PackingListItem.item))
        .filter(models.PackingListItem.trip_id == trip_id)
        .all()
    )

    if not rows:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No packing list for this trip. Run POST /pack/{trip_id} first.",
        )

    included_rows = [r for r in rows if r.included]
    excluded_rows = [r for r in rows if not r.included]

    # Weight used per bag
    cabin_weight   = sum(r.item.weight_kg for r in included_rows if r.bag_type == models.BagType.cabin)
    checked_weight = sum(r.item.weight_kg for r in included_rows if r.bag_type == models.BagType.checked)

    # Category breakdown across all included items
    categories_breakdown: dict[str, int] = defaultdict(int)
    for row in included_rows:
        cat = row.item.category.value if hasattr(row.item.category, "value") else row.item.category
        categories_breakdown[cat] += 1

    # Essential items status (across all rows — essential items should always be tracked)
    essential_rows = [r for r in rows if r.item.is_essential]
    essential_status = [
        schemas.EssentialItemStatus(name=r.item.name, included=r.included)
        for r in essential_rows
    ]

    return schemas.PackingSummaryOut(
        trip_name=trip.name,
        total_items_included=len(included_rows),
        total_items_excluded=len(excluded_rows),
        cabin_weight_used=round(cabin_weight, 3),
        cabin_weight_limit=trip.weight_limit_cabin,
        checked_weight_used=round(checked_weight, 3),
        checked_weight_limit=trip.weight_limit_checked,
        categories_breakdown=dict(categories_breakdown),
        essential_items_status=essential_status,
        algorithm_info=get_algorithm_complexity(),
    )
