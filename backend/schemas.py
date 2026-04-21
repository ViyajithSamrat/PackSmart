from typing import Any, Dict, List, Optional
from datetime import date
from pydantic import BaseModel, Field, field_validator
from backend.models import TripType, ItemCategory, BagType


# ─────────────────────────────────────────────────────────────────────────────
# Item Schemas
# ─────────────────────────────────────────────────────────────────────────────

class ItemBase(BaseModel):
    name: str
    category: ItemCategory
    weight_kg: float = Field(..., gt=0, description="Weight must be positive")
    priority_score: int = Field(..., ge=1, le=10, description="Priority 1-10")
    is_essential: bool

class ItemCreate(ItemBase):
    pass

class ItemUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[ItemCategory] = None
    weight_kg: Optional[float] = Field(None, gt=0)
    priority_score: Optional[int] = Field(None, ge=1, le=10)
    is_essential: Optional[bool] = None

class Item(ItemBase):
    id: int

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────────────────────────────────────
# Trip Schemas
# ─────────────────────────────────────────────────────────────────────────────

class TripBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    destination: str = Field(..., min_length=1)
    trip_type: TripType
    duration_days: int = Field(..., ge=1, le=365)
    travel_date: date
    airline: str
    weight_limit_cabin: float = Field(..., ge=0)
    weight_limit_checked: float = Field(..., ge=0)

class TripCreate(TripBase):
    pass

class TripUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    destination: Optional[str] = None
    trip_type: Optional[TripType] = None
    duration_days: Optional[int] = Field(None, ge=1, le=365)
    travel_date: Optional[date] = None
    airline: Optional[str] = None
    weight_limit_cabin: Optional[float] = Field(None, ge=0)
    weight_limit_checked: Optional[float] = Field(None, ge=0)

class Trip(TripBase):
    id: int

    class Config:
        from_attributes = True

class TripSummary(BaseModel):
    """Lightweight trip summary for list endpoints."""
    id: int
    name: str
    destination: str
    travel_date: date
    trip_type: TripType
    duration_days: int
    airline: str
    weight_limit_cabin: float
    weight_limit_checked: float

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────────────────────────────────────
# PackingListItem Schemas
# ─────────────────────────────────────────────────────────────────────────────

class PackingListItemBase(BaseModel):
    trip_id: int
    item_id: int
    bag_type: BagType
    included: bool
    value_weight_ratio: float

class PackingListItemCreate(PackingListItemBase):
    pass

class PackingListItem(PackingListItemBase):
    id: int
    item: Item

    class Config:
        from_attributes = True

class PackingItemOverrideRequest(BaseModel):
    """Body for PATCH toggle override endpoint."""
    included: bool
    bag_type: Optional[BagType] = None


# ─────────────────────────────────────────────────────────────────────────────
# Packing Algorithm Request / Response Schemas
# ─────────────────────────────────────────────────────────────────────────────

class PackRequest(BaseModel):
    weather_condition: Optional[str] = Field(
        "normal",
        pattern="^(rainy|cold|hot|normal)$",
        description="One of: rainy, cold, hot, normal"
    )

class PackedItemOut(BaseModel):
    """Single item in the algorithm result output."""
    item_id: Optional[int]
    name: str
    weight_kg: float
    adjusted_priority: float
    ratio: float
    reason: str
    is_essential: bool
    category: str

class PackResultOut(BaseModel):
    """Full packing algorithm result returned from POST /pack/{trip_id}."""
    trip_id: int
    cabin_bag: List[PackedItemOut]
    checked_bag: List[PackedItemOut]
    excluded_items: List[PackedItemOut]
    total_cabin_weight: float
    total_checked_weight: float
    weight_utilization_cabin: float
    weight_utilization_checked: float
    algorithm_steps: List[str]
    algorithm_info: Dict[str, Any]

class EssentialItemStatus(BaseModel):
    name: str
    included: bool

class PackingSummaryOut(BaseModel):
    """High-level packing summary for the summary endpoint."""
    trip_name: str
    total_items_included: int
    total_items_excluded: int
    cabin_weight_used: float
    cabin_weight_limit: float
    checked_weight_used: float
    checked_weight_limit: float
    categories_breakdown: Dict[str, int]
    essential_items_status: List[EssentialItemStatus]
    algorithm_info: Dict[str, Any]
