"""
dp_knapsack.py — Standard 0/1 Knapsack via Dynamic Programming
================================================================

This module implements the OPTIMAL 0/1 Knapsack solution using bottom-up DP.
It exists purely for academic comparison against the greedy heuristic used
in the main packing engine.

ALGORITHM:
──────────
Let n = number of items, W = total capacity (in grams to avoid float issues).

Define dp[i][w] = maximum achievable priority value using items 0..i-1
                  with capacity w.

Recurrence:
  dp[i][w] = max(
    dp[i-1][w],                               # skip item i
    dp[i-1][w - weight[i]] + value[i]          # include item i (if weight[i] <= w)
  )

Time:  O(n × W)  — pseudo-polynomial (W in grams can be large)
Space: O(n × W)  — can be optimized to O(W) but we keep the 2D table
                    for backtracking the selected items.

NOTE: This is intentionally NOT used in the main app. It's here for the
      Algorithm Explainer page to demonstrate the optimality gap vs greedy.

References:
  - CLRS Chapter 16.2 (0-1 Knapsack)
  - Kellerer, Pferschy, Pisinger — "Knapsack Problems" (2004)
"""

from typing import Optional


def dp_knapsack_01(
    items: list[dict],
    capacity_kg: float,
    trip_type: str = "general",
    weather_condition: str = "normal",
) -> dict:
    """
    Solve the 0/1 Knapsack problem exactly using Dynamic Programming.

    Args:
        items: List of item dicts with keys:
               {id, name, weight_kg, priority_score, is_essential, category}
        capacity_kg:     Total weight capacity in kg
        trip_type:       Trip type for priority multiplier adjustments
        weather_condition: Weather condition for priority boosts

    Returns:
        {
            "total_value":  float,   # sum of adjusted priorities of selected items
            "items_count":  int,
            "weight_used":  float,   # total weight in kg
            "selected_items": list[dict],
            "dp_table_size": str,    # e.g. "60 × 7000"
        }
    """
    # Import multiplier logic from the greedy module so comparison is fair
    from backend.algorithm.knapsack import _apply_multipliers

    if not items or capacity_kg <= 0:
        return {
            "total_value": 0.0,
            "items_count": 0,
            "weight_used": 0.0,
            "selected_items": [],
            "dp_table_size": "0 × 0",
        }

    # ── Prepare items with adjusted priorities (same as greedy) ───────────────
    processed = []
    for item in items:
        adjusted_priority, _ = _apply_multipliers(item, trip_type, weather_condition)
        if adjusted_priority <= 0 and not item.get("is_essential", False):
            continue  # Skip items zeroed out by multipliers
        processed.append({
            **item,
            "adjusted_priority": round(adjusted_priority, 4),
        })

    # ── Essential items: always included (deducted from capacity) ─────────────
    essentials = [i for i in processed if i.get("is_essential", False)]
    non_essentials = [i for i in processed if not i.get("is_essential", False)]

    essential_weight = sum(i["weight_kg"] for i in essentials)
    essential_value = sum(i["adjusted_priority"] for i in essentials)

    remaining_capacity = capacity_kg - essential_weight
    if remaining_capacity < 0:
        remaining_capacity = 0

    # ── Convert to integer grams for DP (avoid floating point issues) ────────
    SCALE = 100  # 2 decimal places → multiply by 100 (10g precision)
    W = int(remaining_capacity * SCALE)

    n = len(non_essentials)

    if n == 0 or W <= 0:
        return {
            "total_value": round(essential_value, 2),
            "items_count": len(essentials),
            "weight_used": round(essential_weight, 3),
            "selected_items": [
                {"name": i["name"], "weight_kg": i["weight_kg"],
                 "priority": i["adjusted_priority"]}
                for i in essentials
            ],
            "dp_table_size": f"{n} × {W}",
        }

    # ── Prepare weight/value arrays (integer weights in scaled grams) ────────
    weights = [int(i["weight_kg"] * SCALE) for i in non_essentials]
    values = [i["adjusted_priority"] for i in non_essentials]

    # ── Build DP table ────────────────────────────────────────────────────────
    # dp[i][w] = max value using first i items with capacity w
    # Use 1-indexed for items (0th row = no items)
    dp = [[0.0] * (W + 1) for _ in range(n + 1)]

    for i in range(1, n + 1):
        wi = weights[i - 1]
        vi = values[i - 1]
        for w in range(W + 1):
            # Don't take item i
            dp[i][w] = dp[i - 1][w]
            # Take item i (if it fits)
            if wi <= w and dp[i - 1][w - wi] + vi > dp[i][w]:
                dp[i][w] = dp[i - 1][w - wi] + vi

    # ── Backtrack to find selected items ──────────────────────────────────────
    selected_indices = []
    w = W
    for i in range(n, 0, -1):
        if dp[i][w] != dp[i - 1][w]:
            selected_indices.append(i - 1)
            w -= weights[i - 1]

    selected_indices.reverse()

    # ── Build result ──────────────────────────────────────────────────────────
    selected_items = [non_essentials[idx] for idx in selected_indices]
    total_value = essential_value + dp[n][W]
    total_weight = essential_weight + sum(
        non_essentials[idx]["weight_kg"] for idx in selected_indices
    )

    return {
        "total_value": round(total_value, 2),
        "items_count": len(essentials) + len(selected_indices),
        "weight_used": round(total_weight, 3),
        "selected_items": [
            {"name": i["name"], "weight_kg": i["weight_kg"],
             "priority": i.get("adjusted_priority", i["priority_score"])}
            for i in essentials
        ] + [
            {"name": non_essentials[idx]["name"],
             "weight_kg": non_essentials[idx]["weight_kg"],
             "priority": non_essentials[idx]["adjusted_priority"]}
            for idx in selected_indices
        ],
        "dp_table_size": f"{n} × {W}",
    }


def brute_force_estimate(n: int) -> dict:
    """
    Returns theoretical complexity metrics for brute force approach.
    Not actually run — just for the comparison table.
    """
    return {
        "total_combinations": 2 ** n,
        "feasible": n <= 20,
        "estimated_time_seconds": (2 ** n) / 1_000_000_000,  # ~1 billion ops/sec
    }


# ─── Standalone test ──────────────────────────────────────────────────────────
if __name__ == "__main__":
    sample_items = [
        {"id": 1, "name": "Passport", "category": "documents", "weight_kg": 0.05,
         "priority_score": 10, "is_essential": True},
        {"id": 2, "name": "T-shirt", "category": "clothing", "weight_kg": 0.2,
         "priority_score": 8, "is_essential": False},
        {"id": 3, "name": "Laptop", "category": "electronics", "weight_kg": 1.5,
         "priority_score": 8, "is_essential": False},
        {"id": 4, "name": "Socks", "category": "clothing", "weight_kg": 0.1,
         "priority_score": 9, "is_essential": False},
        {"id": 5, "name": "Jacket", "category": "clothing", "weight_kg": 0.8,
         "priority_score": 6, "is_essential": False},
    ]

    result = dp_knapsack_01(sample_items, capacity_kg=2.0)
    print(f"DP Result: value={result['total_value']}, items={result['items_count']}, "
          f"weight={result['weight_used']}kg")
    for item in result["selected_items"]:
        print(f"  - {item['name']} ({item['weight_kg']}kg, priority={item['priority']})")
