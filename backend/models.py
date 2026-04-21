import enum
from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Float, Enum, Date
from sqlalchemy.orm import relationship

from backend.database import Base

class TripType(str, enum.Enum):
    beach = "beach"
    trek = "trek"
    business = "business"
    winter = "winter"
    general = "general"

class ItemCategory(str, enum.Enum):
    clothing = "clothing"
    toiletry = "toiletry"
    electronics = "electronics"
    documents = "documents"
    misc = "misc"

class BagType(str, enum.Enum):
    cabin = "cabin"
    checked = "checked"

class Trip(Base):
    __tablename__ = "trips"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    destination = Column(String)
    trip_type = Column(Enum(TripType))
    duration_days = Column(Integer)
    travel_date = Column(Date)
    airline = Column(String)
    weight_limit_cabin = Column(Float)
    weight_limit_checked = Column(Float)

    packing_list = relationship("PackingListItem", back_populates="trip")

class Item(Base):
    __tablename__ = "items"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    category = Column(Enum(ItemCategory))
    weight_kg = Column(Float)
    priority_score = Column(Integer)
    is_essential = Column(Boolean, default=False)

    packing_list = relationship("PackingListItem", back_populates="item")

class PackingListItem(Base):
    __tablename__ = "packing_list_items"

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id"))
    item_id = Column(Integer, ForeignKey("items.id"))
    bag_type = Column(Enum(BagType))
    included = Column(Boolean, default=False)
    value_weight_ratio = Column(Float)

    trip = relationship("Trip", back_populates="packing_list")
    item = relationship("Item", back_populates="packing_list")
