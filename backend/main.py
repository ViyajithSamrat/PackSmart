"""
main.py — FastAPI Application Entry Point
==========================================
All routers are registered under the /api/v1 prefix for clean versioning.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend import models
from backend.database import engine
from backend.routers import items, packing, trips, weather

# ─── Create all DB tables on startup ─────────────────────────────────────────
models.Base.metadata.create_all(bind=engine)

# ─── FastAPI app ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="Smart Travel Packing Assistant API",
    description=(
        "REST API for managing trips, items, and AI-assisted packing lists "
        "powered by a Modified Greedy Knapsack algorithm."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ─── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers — all under /api/v1 ─────────────────────────────────────────────
app.include_router(
    trips.router,
    prefix="/api/v1/trips",
    tags=["Trips"],
)
app.include_router(
    items.router,
    prefix="/api/v1/items",
    tags=["Items"],
)

app.include_router(
    packing.router,
    prefix="/api/v1/pack",
    tags=["Packing"],
)

from backend.routers import export
app.include_router(
    export.router,
    prefix="/api/v1/export",
    tags=["Export"],
)

app.include_router(
    weather.router,
    prefix="/api/v1/weather",
    tags=["Weather"],
)

from backend.routers import algorithm
app.include_router(
    algorithm.router,
    prefix="/api/v1/algorithm",
    tags=["Algorithm Explainer"],
)


# ─── Health check ─────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
def root():
    return {
        "status": "ok",
        "message": "Smart Travel Packing Assistant API is running.",
        "docs": "/docs",
        "version": "1.0.0",
    }


from sqlalchemy import text
from backend.database import SessionLocal

@app.get("/api/v1/health", tags=["Health"])
def health():
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
        db_status = "connected"
    except Exception as e:
        db_status = f"error: {str(e)}"

    return {"status": "ok", "version": "1.0.0", "db": db_status}
