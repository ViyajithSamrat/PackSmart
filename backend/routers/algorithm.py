"""
algorithm.py — Algorithm Explainer API Router
===============================================
Provides endpoints for the academic/DAA showcase section:
  - GET /algorithm-info        → algorithm overview + complexity
  - GET /compare/{trip_id}     → greedy vs DP optimal comparison
"""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend import models
from backend.database import get_db
from backend.algorithm.knapsack import (
    get_algorithm_complexity,
    run_packing_algorithm,
    _apply_multipliers,
)
from backend.algorithm.dp_knapsack import dp_knapsack_01, brute_force_estimate


router = APIRouter()


# ─── Helper: serialize items from DB to algorithm-ready dicts ─────────────────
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


# ─────────────────────────────────────────────────────────────────────────────
# GET /algorithm-info
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/algorithm-info")
def get_algorithm_info():
    """
    Returns the full algorithm overview, complexity metrics, and
    comparison data for the Algorithm Explainer page.
    """
    complexity = get_algorithm_complexity()

    return {
        "algorithm": {
            "name": "Greedy Knapsack Heuristic",
            "description": (
                "A modified greedy heuristic for the 0/1 Knapsack problem, "
                "optimized for travel packing scenarios."
            ),
            "steps": [
                {
                    "step": 1,
                    "title": "Essential Items First",
                    "description": (
                        "Pack all essential items (passport, toothbrush, etc.) "
                        "regardless of their value/weight ratio. These are deducted "
                        "from the cabin bag budget first."
                    ),
                },
                {
                    "step": 2,
                    "title": "Apply Context Multipliers",
                    "description": (
                        "Adjust each item's priority score based on trip type "
                        "(beach, trek, business, winter) and weather conditions "
                        "(rainy, cold, hot, normal). This contextualizes the greedy choice."
                    ),
                },
                {
                    "step": 3,
                    "title": "Sort by Priority/Weight Ratio",
                    "description": (
                        "Compute ratio = adjusted_priority / weight_kg for each item. "
                        "Sort all non-essential items in descending order of this ratio. "
                        "This is the greedy selection key — O(n log n) sort dominates."
                    ),
                },
                {
                    "step": 4,
                    "title": "Greedy Fill — Cabin then Checked",
                    "description": (
                        "Iterate through sorted items: if the item fits in the cabin bag, "
                        "include it. Otherwise, try the checked bag. Items that don't fit "
                        "in either bag are excluded with a reason."
                    ),
                },
            ],
        },
        "complexity": {
            "time": complexity["time"],
            "space": complexity["space"],
            "type": complexity["type"],
            "note": complexity["note"],
            "metrics": [
                {"metric": "Time Complexity",  "value": "O(n log n)", "detail": "Dominated by sort step"},
                {"metric": "Space Complexity", "value": "O(n)",       "detail": "Linear auxiliary storage"},
                {"metric": "Optimality",       "value": "Approximate","detail": "Not always optimal for 0/1 variant"},
                {"metric": "Best Case",        "value": "Optimal",    "detail": "Items with highest ratio fit perfectly within capacity"},
                {"metric": "Worst Case",       "value": "Sub-optimal","detail": "Large high-ratio items block many small valuable items"},
            ],
        },
        "comparison_table": [
            {
                "feature": "Time Complexity",
                "greedy":     "O(n log n)",
                "dp":         "O(n × W)",
                "brute_force": "O(2ⁿ)",
            },
            {
                "feature": "Space Complexity",
                "greedy":     "O(n)",
                "dp":         "O(n × W)",
                "brute_force": "O(n)",
            },
            {
                "feature": "Optimal Solution?",
                "greedy":     "No (approximate)",
                "dp":         "Yes",
                "brute_force": "Yes",
            },
            {
                "feature": "Practical for n=60?",
                "greedy":     "✅ Yes",
                "dp":         "✅ Yes",
                "brute_force": "❌ No",
            },
            {
                "feature": "Used in PackSmart",
                "greedy":     "✅",
                "dp":         "❌",
                "brute_force": "❌",
            },
            {
                "feature": "Why chosen / not",
                "greedy":     "Speed + explainability",
                "dp":         "High memory for large W",
                "brute_force": "Exponential time",
            },
        ],
    }


# ─────────────────────────────────────────────────────────────────────────────
# GET /compare/{trip_id}
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/compare/{trip_id}")
def compare_algorithms(trip_id: int, db: Session = Depends(get_db)):
    """
    Run BOTH the Greedy Heuristic and DP Optimal 0/1 Knapsack on the same
    trip parameters, then return a side-by-side comparison.

    This powers the "Greedy vs Optimal" comparison chart on the Algorithm page.
    """
    # ── Fetch trip ────────────────────────────────────────────────────────────
    trip = db.query(models.Trip).filter(models.Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trip with id={trip_id} not found",
        )

    # ── Fetch all items ──────────────────────────────────────────────────────
    all_items = db.query(models.Item).all()
    if not all_items:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No items found in database",
        )

    items_dicts = _items_to_dicts(all_items)

    trip_type = trip.trip_type.value if hasattr(trip.trip_type, "value") else trip.trip_type
    weather_condition = "normal"  # Use normal for fair comparison

    total_capacity = trip.weight_limit_cabin + trip.weight_limit_checked

    # ── Run Greedy ────────────────────────────────────────────────────────────
    greedy_result = run_packing_algorithm(
        items=items_dicts,
        cabin_limit=trip.weight_limit_cabin,
        checked_limit=trip.weight_limit_checked,
        trip_type=trip_type,
        weather_condition=weather_condition,
        duration_days=trip.duration_days,
    )

    greedy_total_value = sum(
        i["adjusted_priority"] for i in greedy_result["cabin_bag"]
    ) + sum(
        i["adjusted_priority"] for i in greedy_result["checked_bag"]
    )
    greedy_total_items = len(greedy_result["cabin_bag"]) + len(greedy_result["checked_bag"])
    greedy_total_weight = greedy_result["total_cabin_weight"] + greedy_result["total_checked_weight"]

    # ── Run DP Optimal ────────────────────────────────────────────────────────
    dp_result = dp_knapsack_01(
        items=items_dicts,
        capacity_kg=total_capacity,
        trip_type=trip_type,
        weather_condition=weather_condition,
    )

    # ── Compute optimality gap ────────────────────────────────────────────────
    dp_value = dp_result["total_value"]
    greedy_value = round(greedy_total_value, 2)

    optimality_gap = 0.0
    greedy_percentage = 100.0
    if dp_value > 0:
        greedy_percentage = round((greedy_value / dp_value) * 100, 2)
        optimality_gap = round(100.0 - greedy_percentage, 2)

    # ── Brute force estimate ──────────────────────────────────────────────────
    n = len(items_dicts)
    bf_estimate = brute_force_estimate(n)

    return {
        "trip_id": trip_id,
        "trip_name": trip.name,
        "total_capacity_kg": total_capacity,
        "total_items_available": n,
        "greedy_result": {
            "total_value":  greedy_value,
            "items_count":  greedy_total_items,
            "weight_used":  round(greedy_total_weight, 3),
        },
        "dp_result": {
            "total_value":  dp_result["total_value"],
            "items_count":  dp_result["items_count"],
            "weight_used":  dp_result["weight_used"],
            "dp_table_size": dp_result["dp_table_size"],
        },
        "optimality_gap": optimality_gap,
        "greedy_percentage": greedy_percentage,
        "brute_force_estimate": {
            "total_combinations": bf_estimate["total_combinations"],
            "feasible": bf_estimate["feasible"],
            "estimated_time_seconds": round(bf_estimate["estimated_time_seconds"], 4),
        },
    }
