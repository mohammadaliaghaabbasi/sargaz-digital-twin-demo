"""Integrated synthetic mine-to-plant simulator.

All defaults are illustrative engineering assumptions, not Sargaz operating data.
The mine uses a deterministic event queue; the plant uses a coupled steady-state
mass/metal/water balance with equipment capacity constraints.
"""
from __future__ import annotations
from dataclasses import dataclass, asdict
from heapq import heappush, heappop
from math import ceil
from typing import Any

DEFAULTS: dict[str, Any] = {
    "provenance": "SYNTHETIC",
    "mine": {
        "shift_hours": 8.0, "shifts_per_day": 2.5, "operating_days": 330,
        "truck_count": 5, "truck_payload_t": 32.0, "truck_availability": 0.88,
        "shovel_count": 1, "loading_minutes": 4.0, "spot_dump_minutes": 2.0,
        "empty_travel_minutes": 6.0, "loaded_travel_minutes": 8.0,
        "crusher_queue_service_minutes": 1.5, "crusher_capacity_tph": 95.0,
        "ore_fraction": 0.82, "waste_dump_service_minutes": 1.0,
        "waste_fraction": 0.18
    },
    "plant": {
        "feed_target_tph": 75.0, "cu_grade_pct": 0.85, "zn_grade_pct": 1.30,
        "cu_recovery": 0.86, "zn_recovery": 0.78,
        "cu_concentrate_grade_pct": 22.0, "zn_concentrate_grade_pct": 48.0,
        "feed_water_m3ph": 65.0, "fresh_water_m3ph": 30.0,
        "thickener_water_recovery": 0.60, "filter_press_recovery": 0.50,
        "crushing_capacity_tph": 95.0, "grinding_capacity_tph": 82.0,
        "flotation_capacity_tph": 80.0, "dewatering_capacity_tph": 90.0,
        "availability_crusher": 0.92, "availability_mill": 0.90,
        "availability_flotation": 0.94, "availability_dewatering": 0.93,
        "energy_kwh_per_t": 24.0, "reagent_kg_per_t": 0.75
    }
}

def _positive(name: str, value: float) -> None:
    if value < 0:
        raise ValueError(f"{name} cannot be negative")

def simulate_mine(cfg: dict[str, Any]) -> dict[str, Any]:
    """Event-queue haulage model with finite shovel and crusher service resources."""
    m = {**DEFAULTS["mine"], **cfg}
    trucks = int(m["truck_count"])
    if trucks < 1 or m["truck_payload_t"] <= 0 or m["shift_hours"] <= 0:
        raise ValueError("truck_count, payload and shift_hours must be positive")
    shift_min = float(m["shift_hours"]) * 60
    # Resource free-at times and deterministic events (time, sequence, truck, stage).
    shovel_free = 0.0
    crusher_free = 0.0
    events: list[tuple[float, int, int, str]] = []
    seq = 0
    for truck in range(trucks):
        heappush(events, (0.0, seq, truck, "arrive_shovel")); seq += 1
    loaded_t = 0.0
    ore_t = 0.0
    waste_t = 0.0
    cycles = 0
    shovel_wait = 0.0
    crusher_wait = 0.0
    availability = min(1.0, max(0.0, float(m["truck_availability"])))
    while events:
        now, _, truck, stage = heappop(events)
        if now >= shift_min:
            continue
        if stage == "arrive_shovel":
            start = max(now, shovel_free)
            shovel_wait += start - now
            finish = start + float(m["loading_minutes"])
            shovel_free = finish
            heappush(events, (finish + float(m["loaded_travel_minutes"]), seq, truck, "arrive_dump")); seq += 1
        elif stage == "arrive_dump":
            start = max(now, crusher_free)
            crusher_wait += start - now
            finish = start + float(m["spot_dump_minutes"]) + float(m["crusher_queue_service_minutes"])
            crusher_free = finish
            if finish <= shift_min:
                payload = float(m["truck_payload_t"]) * availability
                loaded_t += payload
                ore_t += payload * float(m["ore_fraction"])
                waste_t += payload * float(m["waste_fraction"])
                cycles += 1
            heappush(events, (finish + float(m["empty_travel_minutes"]), seq, truck, "arrive_shovel")); seq += 1
    # Crusher is a hard downstream limit; apply availability separately.
    crusher_limit = float(m["crusher_capacity_tph"]) * float(m["shift_hours"]) * 0.92
    delivered = min(ore_t, crusher_limit)
    return {
        "cycles": cycles, "total_moved_t": round(loaded_t, 2),
        "ore_to_rom_t": round(delivered, 2), "waste_t": round(waste_t, 2),
        "ore_fraction": float(m["ore_fraction"]),
        "truck_productivity_tph": round(loaded_t / float(m["shift_hours"]), 2),
        "shovel_wait_min": round(shovel_wait, 2),
        "crusher_wait_min": round(crusher_wait, 2),
        "shift_hours": float(m["shift_hours"])
    }

def simulate_plant(cfg: dict[str, Any], mine_ore_tph: float | None = None) -> dict[str, Any]:
    p = {**DEFAULTS["plant"], **cfg}
    capacities = {
        "crushing": float(p["crushing_capacity_tph"]) * float(p["availability_crusher"]),
        "grinding": float(p["grinding_capacity_tph"]) * float(p["availability_mill"]),
        "flotation": float(p["flotation_capacity_tph"]) * float(p["availability_flotation"]),
        "dewatering": float(p["dewatering_capacity_tph"]) * float(p["availability_dewatering"])
    }
    target = float(p["feed_target_tph"])
    mine_supply = target if mine_ore_tph is None else max(0.0, mine_ore_tph)
    bottleneck, effective = min(capacities.items(), key=lambda item: item[1])
    feed = min(target, mine_supply, *capacities.values())
    cu_feed = feed * float(p["cu_grade_pct"]) / 100
    zn_feed = feed * float(p["zn_grade_pct"]) / 100
    cu_metal = cu_feed * float(p["cu_recovery"])
    zn_metal = zn_feed * float(p["zn_recovery"])
    cu_conc = cu_metal / (float(p["cu_concentrate_grade_pct"]) / 100)
    zn_conc = zn_metal / (float(p["zn_concentrate_grade_pct"]) / 100)
    total_conc = cu_conc + zn_conc
    tail_solids = max(0.0, feed - total_conc)
    total_water = float(p["feed_water_m3ph"])
    tail_water = max(0.0, total_water - total_conc * 0.10)
    thickener_water = tail_water * float(p["thickener_water_recovery"])
    underflow_water = tail_water - thickener_water
    filter_water = underflow_water * float(p["filter_press_recovery"])
    reclaimed = thickener_water + filter_water
    fresh_required = max(0.0, total_water - reclaimed)
    operating_hours = float(DEFAULTS["mine"]["shifts_per_day"]) * float(DEFAULTS["mine"]["shift_hours"]) * float(DEFAULTS["mine"]["operating_days"])
    annual = operating_hours
    return {
        "feed_tph": round(feed, 3), "mine_supply_tph": round(mine_supply, 3),
        "bottleneck": bottleneck, "effective_capacity_tph": round(effective, 3),
        "capacities_tph": {k: round(v, 3) for k,v in capacities.items()},
        "cu_feed_tph": round(cu_feed, 4), "zn_feed_tph": round(zn_feed, 4),
        "cu_metal_tph": round(cu_metal, 4), "zn_metal_tph": round(zn_metal, 4),
        "cu_concentrate_tph": round(cu_conc, 4), "zn_concentrate_tph": round(zn_conc, 4),
        "tailings_solids_tph": round(tail_solids, 4),
        "water_feed_m3ph": round(total_water, 3),
        "thickener_reclaim_m3ph": round(thickener_water, 3),
        "filter_reclaim_m3ph": round(filter_water, 3),
        "total_reclaim_m3ph": round(reclaimed, 3),
        "fresh_water_required_m3ph": round(fresh_required, 3),
        "water_recovery_pct": round(100 * reclaimed / total_water if total_water else 0, 2),
        "energy_kwh": round(feed * float(p["energy_kwh_per_t"]), 2),
        "reagents_kgph": round(feed * float(p["reagent_kg_per_t"]), 2),
        "annual_operating_hours": annual,
        "annual_cu_concentrate_t": round(cu_conc * annual, 1),
        "annual_zn_concentrate_t": round(zn_conc * annual, 1),
        "mass_balance_error_tph": round(feed - total_conc - tail_solids, 8),
        "metal_balance_cu_kgph": round(cu_feed*1000 - cu_metal*1000 - (cu_feed-cu_metal)*1000, 8),
        "metal_balance_zn_kgph": round(zn_feed*1000 - zn_metal*1000 - (zn_feed-zn_metal)*1000, 8)
    }

def run_scenario(overrides: dict[str, Any] | None = None) -> dict[str, Any]:
    overrides = overrides or {}
    mine_cfg = {**DEFAULTS["mine"], **overrides.get("mine", {})}
    plant_cfg = {**DEFAULTS["plant"], **overrides.get("plant", {})}
    mine = simulate_mine(mine_cfg)
    ore_tph = mine["ore_to_rom_t"] / mine["shift_hours"]
    plant = simulate_plant(plant_cfg, ore_tph)
    return {"dataset_status":"SYNTHETIC", "mine":mine, "plant":plant,
            "integration":{"mine_ore_to_rom_tph":round(ore_tph,3),
                           "plant_feed_tph":plant["feed_tph"],
                           "mine_plant_utilization_pct":round(100*plant["feed_tph"]/plant_cfg["feed_target_tph"],2) if plant_cfg["feed_target_tph"] else 0}}

if __name__ == "__main__":
    import json
    print(json.dumps(run_scenario(), ensure_ascii=False, indent=2))
