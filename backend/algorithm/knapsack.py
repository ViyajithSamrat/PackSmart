"""
knapsack.py — Modified Greedy Heuristic for 0/1 Knapsack (Travel Packing)
==========================================================================

ALGORITHM NOTE (DAA Subject Context):
--------------------------------------
The classic 0/1 Knapsack problem is NP-Hard. It cannot be solved optimally
using a greedy approach because items cannot be fractionally split.

We use a well-known GREEDY HEURISTIC:
  → Sort items by (priority_score / weight_kg) ratio in descending order
  → Greedily include items until the weight capacity is exhausted

APPROXIMATION TRADE-OFF:
  → Best-case: Greedy matches DP optimal (when high-ratio items fit perfectly)
  → Worst-case: Can deviate significantly from optimal (e.g., one heavy
    high-value item may be skipped in favor of many low-weight low-value items)
  → Time complexity: O(n log n) due to sorting — far better than DP's O(n·W)
    especially when W (weight limit in grams) is large

This trade-off is acceptable for travel packing where:
  (a) Approximate solutions are practically sufficient
  (b) Speed matters more than mathematical optimality
  (c) Human overrides are always available post-recommendation

References:
  - Cortes et al., Introduction to Algorithms (CLRS) — Chapter 16 (Greedy)
  - Dyer & Frieze (1989), Probabilistic analysis of greedy knapsack heuristic
"""

# ─── Trip-type multipliers ────────────────────────────────────────────────────
# Each trip type adjusts effective priority of certain item names.
# Multiplier of 0.0 effectively excludes the item from consideration.
TRIP_TYPE_MULTIPLIERS: dict[str, dict[str, float]] = {
    "beach": {
        "swimwear":  2.0,
        "sunscreen": 2.0,
        "umbrella":  0.5,
        "thermal inner": 0.0,
    },
    "trek": {
        "first aid kit":  2.0,
        "water bottle":   2.0,
        "thermal inner":  2.0,
        "formal shirt":   0.0,
        "formal trousers": 0.0,
    },
    "business": {
        "formal shirt":    2.0,
        "laptop":          2.0,
        "formal trousers": 2.0,
        "swimwear":        0.0,
    },
    "winter": {
        "thermal inner": 2.5,
        "jacket":        2.5,
        "scarf":         2.0,
        "sunscreen":     0.5,
    },
    "general": {},  # No multiplier changes — use base priority
}

# ─── Weather condition boosts ─────────────────────────────────────────────────
WEATHER_BOOSTS: dict[str, dict[str, float]] = {
    "rainy": {
        "umbrella":    2.0,
        "rain jacket": 2.0,
    },
    "cold": {
        "thermal inner": 2.0,
        "jacket":        2.0,
    },
    "hot": {
        "sunscreen":    2.0,
        "water bottle": 1.5,
    },
    "normal": {},  # No weather-based adjustments
}


def get_algorithm_complexity() -> dict:
    """
    Returns the time/space complexity profile of this algorithm.
    Used by the explainability UI and academic documentation.
    """
    return {
        "time":  "O(n log n)",
        "space": "O(n)",
        "type":  "Greedy Heuristic for 0/1 Knapsack",
        "note":  (
            "Optimal 0/1 Knapsack via Dynamic Programming runs in O(n·W) "
            "pseudo-polynomial time, which is impractical when W (capacity in grams) "
            "is large. This greedy approach sorts by priority/weight ratio in O(n log n) "
            "and greedily fills the bag. While not always optimal, it produces high-quality "
            "solutions in practice and is sufficient for travel packing recommendations."
        ),
    }


def _apply_multipliers(
    item: dict,
    trip_type: str,
    weather_condition: str,
) -> tuple[float, list[str]]:
    """
    Compute the adjusted priority score for an item by applying:
      1. Trip-type multipliers
      2. Weather-condition boosts

    Returns:
      (adjusted_priority: float, reasons: list[str])
      where reasons documents every multiplier applied (for explainability).
    """
    base_priority = float(item["priority_score"])
    adjusted      = base_priority
    reasons: list[str] = []

    item_name_lower = item["name"].lower()

    # ── Apply trip-type multiplier ────────────────────────────────────────────
    trip_multipliers = TRIP_TYPE_MULTIPLIERS.get(trip_type, {})
    for keyword, multiplier in trip_multipliers.items():
        if keyword in item_name_lower:
            adjusted *= multiplier
            if multiplier == 0.0:
                reasons.append(f"Excluded: not suitable for {trip_type} trip")
            else:
                reasons.append(
                    f"Trip-type boost ({trip_type}): ×{multiplier} for '{keyword}'"
                )
            break  # One trip-type rule per item (most specific match wins)

    # ── Apply weather boost on top of trip-adjusted priority ─────────────────
    weather_boosts = WEATHER_BOOSTS.get(weather_condition, {})
    for keyword, multiplier in weather_boosts.items():
        if keyword in item_name_lower:
            adjusted *= multiplier
            reasons.append(
                f"Weather boost ({weather_condition}): ×{multiplier} for '{keyword}'"
            )
            break  # One weather rule per item

    if not reasons:
        reasons.append("No multiplier applied — base priority used")

    return adjusted, reasons


def _build_extended_items(
    items: list[dict],
    duration_days: int,
) -> list[dict]:
    """
    Duration Scaling:
    If the trip is longer than 7 days, add duplicate clothing items for:
      - Socks (×2 extra)
      - Underwear (×2 extra)

    This reflects that longer trips require more wearable cycles.
    Duplicates are labelled e.g. "Socks (extra)" so the UI can show them.
    """
    extra: list[dict] = []

    if duration_days > 7:
        duplication_targets = {"socks", "underwear"}
        for item in items:
            if item["name"].lower() in duplication_targets:
                # Add two extra copies of this item
                for copy_idx in range(1, 3):
                    duplicate = dict(item)
                    duplicate = dict(item)
                    duplicate["name"] = f"{item['name']} (extra {copy_idx})"
                    # Slightly lower priority for extras — they're nice-to-have
                    duplicate["priority_score"] = max(1, item["priority_score"] - 1)
                    duplicate["is_essential"] = False  # Extras are not essential
                    extra.append(duplicate)

    return items + extra


def _greedy_fill(
    candidates: list[dict],
    weight_limit: float,
    bag_label: str,
    algorithm_steps: list[str],
) -> tuple[list[dict], float, list[dict]]:
    """
    Core Greedy Fill — the heart of the knapsack heuristic.

    Iterates through pre-sorted candidates and greedily includes each item
    if it fits within the remaining weight budget.

    Args:
      candidates:       Sorted list of item dicts (each with adjusted_priority, ratio)
      weight_limit:     Maximum allowed total weight for this bag
      bag_label:        "cabin" or "checked" (for step traces)
      algorithm_steps:  Mutable list to append trace messages to

    Returns:
      (packed: list[dict], total_weight: float, leftover: list[dict])
    """
    packed: list[dict]   = []
    leftover: list[dict] = []
    remaining_capacity   = weight_limit

    algorithm_steps.append(
        f"[{bag_label.upper()} BAG] Capacity: {weight_limit}kg | "
        f"Candidates: {len(candidates)} items"
    )

    for item in candidates:
        weight = item["weight_kg"]

        if weight <= remaining_capacity:
            # ── INCLUDE: item fits ────────────────────────────────────────────
            packed.append(item)
            remaining_capacity -= weight
            algorithm_steps.append(
                f"  ✓ PACKED '{item['name']}' | "
                f"weight={weight}kg | ratio={item['ratio']:.3f} | "
                f"remaining={remaining_capacity:.3f}kg"
            )
        else:
            # ── SKIP: item exceeds remaining capacity ─────────────────────────
            leftover.append(item)
            algorithm_steps.append(
                f"  ✗ SKIPPED '{item['name']}' | "
                f"weight={weight}kg > remaining={remaining_capacity:.3f}kg"
            )

    total_weight = weight_limit - remaining_capacity
    algorithm_steps.append(
        f"[{bag_label.upper()} BAG] Done — packed {len(packed)} items, "
        f"total weight: {total_weight:.3f}kg / {weight_limit}kg"
    )

    return packed, total_weight, leftover


def run_packing_algorithm(
    items: list[dict],           # Each dict: {id, name, weight_kg, priority_score, category, is_essential}
    cabin_limit: float,
    checked_limit: float,
    trip_type: str,
    weather_condition: str = "normal",
    duration_days: int = 7,
) -> dict:
    """
    Main entry point for the Modified Greedy Knapsack algorithm.

    ALGORITHM STEPS (high-level):
    ──────────────────────────────
    Step 0 — Duration scaling: add duplicates for long trips
    Step 1 — Adjust priorities: apply trip-type & weather multipliers
    Step 2 — Compute value/weight ratios for greedy sorting
    Step 3 — First pass: always pack essential items (ignore ratio)
    Step 4 — Sort remaining non-essential items by ratio (descending)
    Step 5 — Fill cabin bag greedily from sorted candidates
    Step 6 — Fill checked bag greedily from cabin's leftover items
    Step 7 — Collect excluded items (don't fit in either bag)
    Step 8 — Assemble and return the full result dict

    Returns a structured dict suitable for the API response and UI rendering.
    """
    algorithm_steps: list[str] = []

    # ── Step 0: Duration scaling ──────────────────────────────────────────────
    algorithm_steps.append(
        f"[STEP 0] Duration = {duration_days} days | "
        + ("Adding extra clothing items for long trip." if duration_days > 7
           else "No duration scaling needed (≤ 7 days).")
    )
    all_items = _build_extended_items(items, duration_days)

    # ── Step 1 & 2: Adjust priorities and compute ratios ─────────────────────
    algorithm_steps.append(
        f"[STEP 1-2] Applying trip-type='{trip_type}' and "
        f"weather='{weather_condition}' multipliers + computing ratio"
    )

    enriched: list[dict] = []
    for item in all_items:
        # Compute adjusted priority using trip-type and weather multipliers
        adjusted_priority, reasons = _apply_multipliers(item, trip_type, weather_condition)

        # Guard: items with 0 priority are excluded before even entering the bag
        if adjusted_priority == 0.0 and not item.get("is_essential", False):
            algorithm_steps.append(
                f"  ⊘ PRE-EXCLUDED '{item['name']}' — multiplier reduced priority to 0"
            )
            continue

        # Ratio = adjusted_priority / weight_kg — the greedy selection key
        # Guard against division by zero for weightless items (documents etc.)
        ratio = adjusted_priority / item["weight_kg"] if item["weight_kg"] > 0 else float("inf")

        enriched.append({
            **item,
            "adjusted_priority": round(adjusted_priority, 4),
            "ratio":             round(ratio, 4),
            "reason":            "; ".join(reasons),
        })

    # ── Step 3: First pass — mandatory essential items ────────────────────────
    algorithm_steps.append(
        "[STEP 3] First pass: packing all ESSENTIAL items (is_essential=True) "
        "regardless of ratio — deducting from cabin budget first."
    )

    essentials:     list[dict] = [i for i in enriched if i.get("is_essential")]
    non_essentials: list[dict] = [i for i in enriched if not i.get("is_essential")]

    cabin_essentials:   list[dict] = []
    checked_essentials: list[dict] = []
    overflow_essentials: list[dict] = []

    cabin_essential_weight   = 0.0
    checked_essential_weight = 0.0

    for item in essentials:
        w = item["weight_kg"]
        # Try cabin first, then checked, then just note overflow
        if cabin_essential_weight + w <= cabin_limit:
            cabin_essentials.append(item)
            cabin_essential_weight += w
            algorithm_steps.append(
                f"  ★ ESSENTIAL → CABIN: '{item['name']}' ({w}kg)"
            )
        elif checked_essential_weight + w <= checked_limit:
            checked_essentials.append(item)
            checked_essential_weight += w
            algorithm_steps.append(
                f"  ★ ESSENTIAL → CHECKED: '{item['name']}' ({w}kg)"
            )
        else:
            # Essential item doesn't fit anywhere — flag it but still include
            overflow_essentials.append(item)
            algorithm_steps.append(
                f"  ⚠ ESSENTIAL OVERFLOW (includes anyway): '{item['name']}' ({w}kg)"
            )

    # ── Step 4: Sort non-essentials by ratio descending ───────────────────────
    algorithm_steps.append(
        "[STEP 4] Sorting non-essential items by (adjusted_priority / weight_kg) "
        "ratio in DESCENDING order — greedy selection key."
    )
    non_essentials_sorted = sorted(non_essentials, key=lambda x: x["ratio"], reverse=True)

    # Log the top 5 items after sorting for explainability
    for rank, item in enumerate(non_essentials_sorted[:5], start=1):
        algorithm_steps.append(
            f"  Rank #{rank}: '{item['name']}' | "
            f"adjusted_priority={item['adjusted_priority']} | "
            f"weight={item['weight_kg']}kg | ratio={item['ratio']:.3f}"
        )
    if len(non_essentials_sorted) > 5:
        algorithm_steps.append(f"  ... and {len(non_essentials_sorted) - 5} more items")

    # ── Step 5: Fill cabin bag with non-essentials (greedy) ───────────────────
    algorithm_steps.append("[STEP 5] Greedy fill — CABIN BAG (non-essentials)")

    cabin_remaining = cabin_limit - cabin_essential_weight
    cabin_non_ess_packed, cabin_non_ess_weight, after_cabin_leftover = _greedy_fill(
        candidates=non_essentials_sorted,
        weight_limit=cabin_remaining,
        bag_label="cabin (non-essentials)",
        algorithm_steps=algorithm_steps,
    )

    # ── Step 6: Fill checked bag with leftovers (greedy) ─────────────────────
    algorithm_steps.append("[STEP 6] Greedy fill — CHECKED BAG (cabin leftovers)")

    checked_remaining = checked_limit - checked_essential_weight
    checked_packed, checked_non_ess_weight, excluded = _greedy_fill(
        candidates=after_cabin_leftover,
        weight_limit=checked_remaining,
        bag_label="checked (overflow)",
        algorithm_steps=algorithm_steps,
    )

    # ── Step 7: Collect excluded items ────────────────────────────────────────
    algorithm_steps.append(
        f"[STEP 7] Excluded items (didn't fit in either bag): {len(excluded)}"
    )

    # ── Step 8: Assemble final result ─────────────────────────────────────────
    algorithm_steps.append("[STEP 8] Assembling final result.")

    # Combine essentials + greedy-packed non-essentials for each bag
    cabin_bag   = cabin_essentials   + cabin_non_ess_packed
    checked_bag = checked_essentials + checked_packed

    total_cabin_weight   = cabin_essential_weight   + cabin_non_ess_weight
    total_checked_weight = checked_essential_weight + checked_non_ess_weight

    # Compute weight utilization as percentage (capped at 100% for overflow edge case)
    util_cabin   = min((total_cabin_weight   / cabin_limit)   * 100, 100.0) if cabin_limit   > 0 else 0.0
    util_checked = min((total_checked_weight / checked_limit) * 100, 100.0) if checked_limit > 0 else 0.0

    return {
        "cabin_bag":   _format_bag_output(cabin_bag),
        "checked_bag": _format_bag_output(checked_bag),
        "excluded_items": _format_bag_output(excluded + overflow_essentials),
        "total_cabin_weight":   round(total_cabin_weight,   3),
        "total_checked_weight": round(total_checked_weight, 3),
        "algorithm_steps":           algorithm_steps,
        "weight_utilization_cabin":   round(util_cabin,   2),
        "weight_utilization_checked": round(util_checked, 2),
    }


def _format_bag_output(items: list[dict]) -> list[dict]:
    """
    Strips internal algorithm keys and returns a clean, API-safe list of item dicts.
    Each dict contains only the fields needed by the frontend/API response.
    """
    result = []
    for item in items:
        result.append({
            "item_id":          item.get("id"),
            "name":             item["name"],
            "weight_kg":        item["weight_kg"],
            "adjusted_priority": item.get("adjusted_priority", item["priority_score"]),
            "ratio":            item.get("ratio", 0.0),
            "reason":           item.get("reason", ""),
            "is_essential":     item.get("is_essential", False),
            "category":         item.get("category", "misc"),
        })
    return result


# ─── Standalone test (__main__) ───────────────────────────────────────────────
if __name__ == "__main__":
    import json

    # ── Sample items mimicking DB rows ────────────────────────────────────────
    sample_items = [
        {"id": 1,  "name": "Passport",       "category": "documents",  "weight_kg": 0.05, "priority_score": 10, "is_essential": True},
        {"id": 2,  "name": "Boarding pass",  "category": "documents",  "weight_kg": 0.01, "priority_score": 10, "is_essential": True},
        {"id": 3,  "name": "Travel insurance","category": "documents", "weight_kg": 0.01, "priority_score": 9,  "is_essential": True},
        {"id": 4,  "name": "Toothbrush",     "category": "toiletry",   "weight_kg": 0.05, "priority_score": 10, "is_essential": True},
        {"id": 5,  "name": "Toothpaste",     "category": "toiletry",   "weight_kg": 0.1,  "priority_score": 10, "is_essential": True},
        {"id": 6,  "name": "Hand sanitizer", "category": "toiletry",   "weight_kg": 0.1,  "priority_score": 8,  "is_essential": True},
        {"id": 7,  "name": "Phone charger",  "category": "electronics","weight_kg": 0.2,  "priority_score": 10, "is_essential": True},
        {"id": 8,  "name": "Medicine",       "category": "misc",       "weight_kg": 0.2,  "priority_score": 9,  "is_essential": True},
        {"id": 9,  "name": "Laptop",         "category": "electronics","weight_kg": 1.5,  "priority_score": 8,  "is_essential": False},
        {"id": 10, "name": "Laptop charger", "category": "electronics","weight_kg": 0.4,  "priority_score": 8,  "is_essential": False},
        {"id": 11, "name": "Power bank",     "category": "electronics","weight_kg": 0.3,  "priority_score": 9,  "is_essential": False},
        {"id": 12, "name": "Formal shirt",   "category": "clothing",   "weight_kg": 0.3,  "priority_score": 6,  "is_essential": False},
        {"id": 13, "name": "Formal trousers","category": "clothing",   "weight_kg": 0.5,  "priority_score": 6,  "is_essential": False},
        {"id": 14, "name": "T-shirt",        "category": "clothing",   "weight_kg": 0.2,  "priority_score": 8,  "is_essential": False},
        {"id": 15, "name": "Underwear",      "category": "clothing",   "weight_kg": 0.05, "priority_score": 10, "is_essential": False},
        {"id": 16, "name": "Socks",          "category": "clothing",   "weight_kg": 0.1,  "priority_score": 9,  "is_essential": False},
        {"id": 17, "name": "Jacket",         "category": "clothing",   "weight_kg": 0.8,  "priority_score": 6,  "is_essential": False},
        {"id": 18, "name": "Thermal inner",  "category": "clothing",   "weight_kg": 0.3,  "priority_score": 7,  "is_essential": False},
        {"id": 19, "name": "Swimwear",       "category": "clothing",   "weight_kg": 0.2,  "priority_score": 5,  "is_essential": False},
        {"id": 20, "name": "Sunscreen",      "category": "toiletry",   "weight_kg": 0.2,  "priority_score": 7,  "is_essential": False},
        {"id": 21, "name": "Water bottle",   "category": "misc",       "weight_kg": 0.3,  "priority_score": 7,  "is_essential": False},
        {"id": 22, "name": "Umbrella",       "category": "misc",       "weight_kg": 0.4,  "priority_score": 6,  "is_essential": False},
        {"id": 23, "name": "First aid kit",  "category": "misc",       "weight_kg": 0.3,  "priority_score": 8,  "is_essential": False},
        {"id": 24, "name": "Rain jacket",    "category": "clothing",   "weight_kg": 0.5,  "priority_score": 6,  "is_essential": False},
        {"id": 25, "name": "Scarf",          "category": "clothing",   "weight_kg": 0.15, "priority_score": 4,  "is_essential": False},
        {"id": 26, "name": "Camera",         "category": "electronics","weight_kg": 0.5,  "priority_score": 5,  "is_essential": False},
        {"id": 27, "name": "Earphones",      "category": "electronics","weight_kg": 0.1,  "priority_score": 7,  "is_essential": False},
        {"id": 28, "name": "Snacks",         "category": "misc",       "weight_kg": 0.5,  "priority_score": 5,  "is_essential": False},
    ]

    # ── Test 1: Business trip, cold weather ───────────────────────────────────
    print("=" * 70)
    print("TEST 1: Business Trip | Cold Weather | 10 days")
    print("=" * 70)
    result = run_packing_algorithm(
        items=sample_items,
        cabin_limit=7.0,
        checked_limit=20.0,
        trip_type="business",
        weather_condition="cold",
        duration_days=10,
    )
    print(f"\nCabin bag  ({result['total_cabin_weight']}kg / 7kg — {result['weight_utilization_cabin']}% used):")
    for item in result["cabin_bag"]:
        flag = "★" if item["is_essential"] else " "
        print(f"  {flag} [{item['category']:11s}] {item['name']:25s} {item['weight_kg']}kg | ratio={item['ratio']:.3f} | {item['reason']}")

    print(f"\nChecked bag ({result['total_checked_weight']}kg / 20kg — {result['weight_utilization_checked']}% used):")
    for item in result["checked_bag"]:
        flag = "★" if item["is_essential"] else " "
        print(f"  {flag} [{item['category']:11s}] {item['name']:25s} {item['weight_kg']}kg")

    print(f"\nExcluded ({len(result['excluded_items'])} items):")
    for item in result["excluded_items"]:
        print(f"    ✗ {item['name']} — {item['reason']}")

    # ── Test 2: Beach trip, hot weather ───────────────────────────────────────
    print("\n" + "=" * 70)
    print("TEST 2: Beach Trip | Hot Weather | 5 days")
    print("=" * 70)
    result2 = run_packing_algorithm(
        items=sample_items,
        cabin_limit=7.0,
        checked_limit=15.0,
        trip_type="beach",
        weather_condition="hot",
        duration_days=5,
    )
    print(f"\nCabin bag  ({result2['total_cabin_weight']}kg / 7kg — {result2['weight_utilization_cabin']}% used):")
    for item in result2["cabin_bag"]:
        print(f"  [{item['category']:11s}] {item['name']:25s} ratio={item['ratio']:.3f}")

    # ── Test 3: Algorithm steps trace ─────────────────────────────────────────
    print("\n" + "=" * 70)
    print("TEST 3: Algorithm Steps Trace (Trek trip, Rainy weather)")
    print("=" * 70)
    result3 = run_packing_algorithm(
        items=sample_items[:15],  # Subset for brevity
        cabin_limit=5.0,
        checked_limit=10.0,
        trip_type="trek",
        weather_condition="rainy",
        duration_days=7,
    )
    for step in result3["algorithm_steps"]:
        print(step)

    # ── Complexity info ───────────────────────────────────────────────────────
    print("\n" + "=" * 70)
    print("ALGORITHM COMPLEXITY:")
    print("=" * 70)
    complexity = get_algorithm_complexity()
    for key, val in complexity.items():
        print(f"  {key.upper():8s}: {val}")
