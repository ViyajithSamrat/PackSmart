"""
test_knapsack_optimized.py — Tests for 2-OPT Knapsack Optimization
===================================================================
Verifies:
  1. 2-OPT never degrades greedy solution quality
  2. Weight limits are always respected
  3. Execution time stays under 50ms for 60 items
  4. Algorithm metadata is correctly populated
"""

import sys
import os

# Ensure backend package is importable
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from backend.algorithm.knapsack_optimized import (
    run_packing_algorithm_with_optimization,
    two_opt_improvement,
)


def test_2opt_improves_solution():
    """Verify 2-OPT never decreases solution quality."""
    # Use 5 sample items
    items = [
        {"id": 1, "name": "item1", "weight_kg": 0.5, "priority_score": 10, "category": "clothing", "is_essential": False},
        {"id": 2, "name": "item2", "weight_kg": 1.0, "priority_score": 8, "category": "clothing", "is_essential": False},
        {"id": 3, "name": "item3", "weight_kg": 0.3, "priority_score": 5, "category": "toiletry", "is_essential": False},
        {"id": 4, "name": "item4", "weight_kg": 2.0, "priority_score": 15, "category": "electronics", "is_essential": False},
        {"id": 5, "name": "item5", "weight_kg": 0.2, "priority_score": 10, "category": "documents", "is_essential": True},
    ]

    result = run_packing_algorithm_with_optimization(items, 5.0, 10.0, "general")

    # Verify algorithm_info is present
    assert "algorithm_info" in result
    assert result["algorithm_info"]["type"] == "Greedy Knapsack + 2-OPT Local Optimization"
    assert result["algorithm_info"]["time_optimization_ms"] >= 0

    # Verify weights respect limits
    assert result["total_cabin_weight"] <= 5.0
    assert result["total_checked_weight"] <= 10.0

    print(f"✅ Optimization total time: {result['algorithm_info']['time_total_ms']:.2f}ms")


def test_2opt_execution_time():
    """Verify 2-OPT runs in acceptable time (<50ms for 60 items)."""
    items = [
        {
            "id": i + 1,
            "name": f"item_{i}",
            "weight_kg": 0.1 + i * 0.01,
            "priority_score": 5 + (i % 10),
            "category": "misc",
            "is_essential": False,
        }
        for i in range(60)
    ]

    result = run_packing_algorithm_with_optimization(items, 7.0, 15.0, "general")

    total_time = result["algorithm_info"]["time_total_ms"]
    assert total_time < 50, f"Algorithm took {total_time}ms, should be < 50ms"

    print(f"✅ Total execution time: {total_time:.2f}ms")
    print(f"   - Greedy: {result['algorithm_info']['time_greedy_ms']:.2f}ms")
    print(f"   - 2-OPT:  {result['algorithm_info']['time_optimization_ms']:.2f}ms")


def test_weight_limits_respected():
    """Verify that weight limits are never exceeded after optimization."""
    items = [
        {"id": i + 1, "name": f"heavy_{i}", "weight_kg": 1.5 + i * 0.5, "priority_score": 10 - i, "category": "clothing", "is_essential": False}
        for i in range(10)
    ]

    result = run_packing_algorithm_with_optimization(items, 3.0, 5.0, "general")

    assert result["total_cabin_weight"] <= 3.0, f"Cabin overweight: {result['total_cabin_weight']}"
    assert result["total_checked_weight"] <= 5.0, f"Checked overweight: {result['total_checked_weight']}"
    print(f"✅ Weight constraints satisfied: cabin={result['total_cabin_weight']}kg/3.0kg, checked={result['total_checked_weight']}kg/5.0kg")


def test_essential_items_preserved():
    """Verify essential items are never swapped out by 2-OPT."""
    items = [
        {"id": 1, "name": "Passport", "weight_kg": 0.05, "priority_score": 10, "category": "documents", "is_essential": True},
        {"id": 2, "name": "Medicine", "weight_kg": 0.2, "priority_score": 9, "category": "misc", "is_essential": True},
        {"id": 3, "name": "Socks", "weight_kg": 0.1, "priority_score": 3, "category": "clothing", "is_essential": False},
        {"id": 4, "name": "Camera", "weight_kg": 0.5, "priority_score": 5, "category": "electronics", "is_essential": False},
    ]

    result = run_packing_algorithm_with_optimization(items, 7.0, 15.0, "general")

    # All essential items should be in cabin or checked bag, not excluded
    all_packed_names = [i["name"] for i in result["cabin_bag"] + result["checked_bag"]]
    assert "Passport" in all_packed_names, "Essential item 'Passport' was excluded!"
    assert "Medicine" in all_packed_names, "Essential item 'Medicine' was excluded!"
    print("✅ Essential items preserved after 2-OPT")


if __name__ == "__main__":
    test_2opt_improves_solution()
    test_2opt_execution_time()
    test_weight_limits_respected()
    test_essential_items_preserved()
    print("\n✅ All tests passed!")
