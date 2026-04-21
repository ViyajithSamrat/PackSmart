import sys
import os

# Adds the project root to sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.database import SessionLocal, engine
from backend.models import Base, Item, ItemCategory

def seed():
    # Make sure tables exist
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    items_data = [
        # Clothing
        {"name": "T-shirt", "category": ItemCategory.clothing, "weight_kg": 0.2, "priority_score": 8, "is_essential": False},
        {"name": "Jeans", "category": ItemCategory.clothing, "weight_kg": 0.6, "priority_score": 7, "is_essential": False},
        {"name": "Formal shirt", "category": ItemCategory.clothing, "weight_kg": 0.3, "priority_score": 6, "is_essential": False},
        {"name": "Underwear", "category": ItemCategory.clothing, "weight_kg": 0.05, "priority_score": 10, "is_essential": False},
        {"name": "Socks", "category": ItemCategory.clothing, "weight_kg": 0.1, "priority_score": 9, "is_essential": False},
        {"name": "Jacket", "category": ItemCategory.clothing, "weight_kg": 0.8, "priority_score": 6, "is_essential": False},
        {"name": "Swimwear", "category": ItemCategory.clothing, "weight_kg": 0.2, "priority_score": 5, "is_essential": False},
        {"name": "Thermal inner", "category": ItemCategory.clothing, "weight_kg": 0.3, "priority_score": 7, "is_essential": False},
        {"name": "Rain jacket", "category": ItemCategory.clothing, "weight_kg": 0.5, "priority_score": 6, "is_essential": False},
        {"name": "Shorts", "category": ItemCategory.clothing, "weight_kg": 0.25, "priority_score": 6, "is_essential": False},
        {"name": "Formal trousers", "category": ItemCategory.clothing, "weight_kg": 0.5, "priority_score": 6, "is_essential": False},
        {"name": "Pajamas", "category": ItemCategory.clothing, "weight_kg": 0.3, "priority_score": 5, "is_essential": False},
        {"name": "Belt", "category": ItemCategory.clothing, "weight_kg": 0.2, "priority_score": 4, "is_essential": False},
        {"name": "Scarf", "category": ItemCategory.clothing, "weight_kg": 0.15, "priority_score": 4, "is_essential": False},
        {"name": "Sunglasses", "category": ItemCategory.clothing, "weight_kg": 0.1, "priority_score": 5, "is_essential": False},
        {"name": "Sweater", "category": ItemCategory.clothing, "weight_kg": 0.4, "priority_score": 6, "is_essential": False},
        {"name": "Trousers", "category": ItemCategory.clothing, "weight_kg": 0.5, "priority_score": 6, "is_essential": False},

        # Toiletry
        {"name": "Toothbrush", "category": ItemCategory.toiletry, "weight_kg": 0.05, "priority_score": 10, "is_essential": True},
        {"name": "Toothpaste", "category": ItemCategory.toiletry, "weight_kg": 0.1, "priority_score": 10, "is_essential": True},
        {"name": "Shampoo", "category": ItemCategory.toiletry, "weight_kg": 0.2, "priority_score": 8, "is_essential": False},
        {"name": "Soap", "category": ItemCategory.toiletry, "weight_kg": 0.1, "priority_score": 9, "is_essential": False},
        {"name": "Deodorant", "category": ItemCategory.toiletry, "weight_kg": 0.1, "priority_score": 9, "is_essential": False},
        {"name": "Razor", "category": ItemCategory.toiletry, "weight_kg": 0.05, "priority_score": 7, "is_essential": False},
        {"name": "Moisturizer", "category": ItemCategory.toiletry, "weight_kg": 0.15, "priority_score": 6, "is_essential": False},
        {"name": "Sunscreen", "category": ItemCategory.toiletry, "weight_kg": 0.2, "priority_score": 7, "is_essential": False},
        {"name": "Comb", "category": ItemCategory.toiletry, "weight_kg": 0.05, "priority_score": 7, "is_essential": False},
        {"name": "Nail cutter", "category": ItemCategory.toiletry, "weight_kg": 0.05, "priority_score": 5, "is_essential": False},
        {"name": "Perfume", "category": ItemCategory.toiletry, "weight_kg": 0.15, "priority_score": 5, "is_essential": False},
        {"name": "Face wash", "category": ItemCategory.toiletry, "weight_kg": 0.1, "priority_score": 7, "is_essential": False},
        {"name": "Hand sanitizer", "category": ItemCategory.toiletry, "weight_kg": 0.1, "priority_score": 8, "is_essential": True},
        {"name": "Deodorant spray", "category": ItemCategory.toiletry, "weight_kg": 0.1, "priority_score": 8, "is_essential": False},
        {"name": "Hair gel", "category": ItemCategory.toiletry, "weight_kg": 0.15, "priority_score": 5, "is_essential": False},

        # Electronics
        {"name": "Phone charger", "category": ItemCategory.electronics, "weight_kg": 0.2, "priority_score": 10, "is_essential": True},
        {"name": "Power bank", "category": ItemCategory.electronics, "weight_kg": 0.3, "priority_score": 9, "is_essential": False},
        {"name": "Laptop", "category": ItemCategory.electronics, "weight_kg": 1.5, "priority_score": 8, "is_essential": False},
        {"name": "Laptop charger", "category": ItemCategory.electronics, "weight_kg": 0.4, "priority_score": 8, "is_essential": False},
        {"name": "Earphones", "category": ItemCategory.electronics, "weight_kg": 0.1, "priority_score": 7, "is_essential": False},
        {"name": "Camera", "category": ItemCategory.electronics, "weight_kg": 0.5, "priority_score": 5, "is_essential": False},
        {"name": "Universal adapter", "category": ItemCategory.electronics, "weight_kg": 0.2, "priority_score": 7, "is_essential": False},
        {"name": "Smartwatch", "category": ItemCategory.electronics, "weight_kg": 0.1, "priority_score": 5, "is_essential": False},
        {"name": "Tablet", "category": ItemCategory.electronics, "weight_kg": 0.6, "priority_score": 7, "is_essential": False},
        {"name": "Kindle", "category": ItemCategory.electronics, "weight_kg": 0.2, "priority_score": 6, "is_essential": False},

        # Documents
        {"name": "Passport", "category": ItemCategory.documents, "weight_kg": 0.05, "priority_score": 10, "is_essential": True},
        {"name": "ID card", "category": ItemCategory.documents, "weight_kg": 0.01, "priority_score": 10, "is_essential": True},
        {"name": "Boarding pass", "category": ItemCategory.documents, "weight_kg": 0.01, "priority_score": 10, "is_essential": True},
        {"name": "Hotel booking printout", "category": ItemCategory.documents, "weight_kg": 0.02, "priority_score": 8, "is_essential": True},
        {"name": "Travel insurance", "category": ItemCategory.documents, "weight_kg": 0.01, "priority_score": 9, "is_essential": True},
        {"name": "Visa documents", "category": ItemCategory.documents, "weight_kg": 0.02, "priority_score": 10, "is_essential": True},
        {"name": "Vaccination certificate", "category": ItemCategory.documents, "weight_kg": 0.01, "priority_score": 10, "is_essential": True},
        {"name": "International driving permit", "category": ItemCategory.documents, "weight_kg": 0.01, "priority_score": 6, "is_essential": True},

        # Misc
        {"name": "Water bottle", "category": ItemCategory.misc, "weight_kg": 0.3, "priority_score": 7, "is_essential": False},
        {"name": "Umbrella", "category": ItemCategory.misc, "weight_kg": 0.4, "priority_score": 6, "is_essential": False},
        {"name": "Snacks", "category": ItemCategory.misc, "weight_kg": 0.5, "priority_score": 5, "is_essential": False},
        {"name": "Book", "category": ItemCategory.misc, "weight_kg": 0.3, "priority_score": 3, "is_essential": False},
        {"name": "Travel pillow", "category": ItemCategory.misc, "weight_kg": 0.3, "priority_score": 5, "is_essential": False},
        {"name": "Lock", "category": ItemCategory.misc, "weight_kg": 0.1, "priority_score": 6, "is_essential": False},
        {"name": "First aid kit", "category": ItemCategory.misc, "weight_kg": 0.3, "priority_score": 8, "is_essential": False},
        {"name": "Medicine", "category": ItemCategory.misc, "weight_kg": 0.2, "priority_score": 9, "is_essential": True},
        {"name": "Flashlight", "category": ItemCategory.misc, "weight_kg": 0.15, "priority_score": 6, "is_essential": False},
        {"name": "Playing cards", "category": ItemCategory.misc, "weight_kg": 0.1, "priority_score": 3, "is_essential": False},
    ]

    count = 0
    for data in items_data:
        exists = db.query(Item).filter(Item.name == data["name"]).first()
        if not exists:
            db.add(Item(**data))
            count += 1
            
    db.commit()
    print(f"Seed complete. Added {count} items.")
    db.close()

if __name__ == "__main__":
    seed()
