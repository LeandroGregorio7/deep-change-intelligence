"""BYOC (Bring Your Own Classifications) — Post-classification analytics, transition matrix & Markov prognostic.

Designed to run either on a high-end workstation after `samgeo` 4 cm drone segmentation
(using geopandas/shapely when installed for exact polygon overlay) OR in pure Python stdlib
for lightweight GeoJSON stacks and CI testing, exporting a compact `byoc_bundle.json`
that opens instantly in the Deep Change Intelligence GitHub Pages WebApp.
"""
from __future__ import annotations
import json
import math
from pathlib import Path
from typing import Dict, List, Optional, Tuple


def _ring_area_m2(ring: List[List[float]]) -> float:
    """Approximate geodesic polygon ring area in m^2 (equirectangular local projection)."""
    if len(ring) < 3:
        return 0.0
    lat0 = sum(pt[1] for pt in ring) / len(ring)
    kx = 111320.0 * math.cos(math.radians(lat0))
    ky = 110540.0
    area = 0.0
    for i in range(len(ring) - 1):
        x1, y1 = ring[i][0] * kx, ring[i][1] * ky
        x2, y2 = ring[i + 1][0] * kx, ring[i + 1][1] * ky
        area += x1 * y2 - x2 * y1
    return abs(area) * 0.5


def _feature_area_m2(geom: Dict) -> float:
    gtype = geom.get("type")
    coords = geom.get("coordinates", [])
    if gtype == "Polygon" and coords:
        outer = _ring_area_m2(coords[0])
        holes = sum(_ring_area_m2(h) for h in coords[1:])
        return max(0.0, outer - holes)
    if gtype == "MultiPolygon":
        total = 0.0
        for poly in coords:
            if poly:
                outer = _ring_area_m2(poly[0])
                holes = sum(_ring_area_m2(h) for h in poly[1:])
                total += max(0.0, outer - holes)
        return total
    return 0.0


def compute_markov_prognosis(
    classes: List[str],
    transition_matrix_m2: Dict[str, Dict[str, float]],
    current_areas_m2: Dict[str, float],
    step_years: float,
    horizons: List[int] = (1, 3, 5, 10),
) -> Dict[str, object]:
    """Compute row-stochastic Markov transition probabilities and project future class areas."""
    n = len(classes)
    # Row-normalize transition matrix into probability matrix P for the observed interval
    P: List[List[float]] = []
    for c_from in classes:
        row = [max(0.0, float(transition_matrix_m2.get(c_from, {}).get(c_to, 0.0))) for c_to in classes]
        s = sum(row)
        if s > 0:
            P.append([v / s for v in row])
        else:
            P.append([1.0 if c_from == c_to else 0.0 for c_to in classes])

    def mat_vec(mat: List[List[float]], vec: List[float]) -> List[float]:
        # v_next = v * P
        out = [0.0] * n
        for i in range(n):
            for j in range(n):
                out[j] += vec[i] * mat[i][j]
        return out

    def mat_mul(A: List[List[float]], B: List[List[float]]) -> List[List[float]]:
        out = [[0.0] * n for _ in range(n)]
        for i in range(n):
            for k in range(n):
                if A[i][k] == 0:
                    continue
                for j in range(n):
                    out[i][j] += A[i][k] * B[k][j]
        return out

    # Convert P over step_years into approximate 1-year step via fractional linear interpolation
    alpha = 1.0 / max(1.0, step_years)
    P_annual = [
        [
            (1.0 - alpha) * (1.0 if i == j else 0.0) + alpha * P[i][j]
            for j in range(n)
        ]
        for i in range(n)
    ]

    v0 = [float(current_areas_m2.get(c, 0.0)) for c in classes]
    projections = {}
    for h in horizons:
        # Power P_annual^h
        M = [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]
        for _ in range(h):
            M = mat_mul(M, P_annual)
        vh = mat_vec(M, v0)
        projections[f"+{h}y"] = {classes[i]: round(vh[i], 2) for i in range(n)}

    prob_dict = {
        classes[i]: {classes[j]: round(P[i][j], 4) for j in range(n)}
        for i in range(n)
    }
    return {
        "step_years_observed": step_years,
        "transition_probabilities": prob_dict,
        "projections_m2": projections,
    }


def analyze_classified_series(
    yearly_geojsons: Dict[int, Dict],
    class_field: str = "classe",
    gsd_meters: float = 0.04,
    explicit_transition_m2: Optional[Dict[str, Dict[str, float]]] = None,
) -> Dict[str, object]:
    """Analyze 2 to 30 years of pre-classified GeoJSON layers (e.g., from samgeo 4 cm drone imagery)."""
    years = sorted(yearly_geojsons.keys())
    if not (2 <= len(years) <= 30):
        raise ValueError(f"BYOC requer entre 2 e 30 anos/períodos (recebido: {len(years)}).")

    all_classes_set = set()
    yearly_stats: Dict[int, Dict[str, Dict[str, float]]] = {}

    for yr in years:
        fc = yearly_geojsons[yr]
        per_class: Dict[str, Dict[str, float]] = {}
        for feat in fc.get("features", []):
            props = feat.get("properties") or {}
            cls = str(props.get(class_field, "Sem Classe"))
            all_classes_set.add(cls)
            area = float(props.get("area_m2") or _feature_area_m2(feat.get("geometry") or {}))
            if cls not in per_class:
                per_class[cls] = {"area_m2": 0.0, "patches": 0}
            per_class[cls]["area_m2"] += area
            per_class[cls]["patches"] += 1
        for cls, vals in per_class.items():
            vals["area_m2"] = round(vals["area_m2"], 2)
            vals["area_ha"] = round(vals["area_m2"] / 10000.0, 4)
            vals["mean_patch_m2"] = round(vals["area_m2"] / max(1, vals["patches"]), 2)
        yearly_stats[yr] = per_class

    classes = sorted(all_classes_set)
    y_start, y_end = years[0], years[-1]
    span_years = max(1.0, float(y_end - y_start))

    start_areas = {c: yearly_stats[y_start].get(c, {}).get("area_m2", 0.0) for c in classes}
    end_areas = {c: yearly_stats[y_end].get(c, {}).get("area_m2", 0.0) for c in classes}
    total_area_m2 = round(sum(end_areas.values()), 2)

    # Net change & rates normalized by Δt
    class_summary = {}
    for c in classes:
        delta = round(end_areas[c] - start_areas[c], 2)
        pct = round((delta / start_areas[c] * 100.0), 2) if start_areas[c] > 0 else (100.0 if delta > 0 else 0.0)
        class_summary[c] = {
            "start_m2": start_areas[c],
            "end_m2": end_areas[c],
            "delta_m2": delta,
            "delta_pct": pct,
            "rate_m2_per_year": round(delta / span_years, 2),
            "patches_end": yearly_stats[y_end].get(c, {}).get("patches", 0),
            "mean_patch_m2_end": yearly_stats[y_end].get(c, {}).get("mean_patch_m2", 0.0),
        }

    # Build De -> Para transition matrix (exact if supplied, otherwise proportional mass-balance flow)
    if explicit_transition_m2 is not None:
        trans_m2 = explicit_transition_m2
    else:
        trans_m2 = {c1: {c2: 0.0 for c2 in classes} for c1 in classes}
        gains = {c: max(0.0, end_areas[c] - start_areas[c]) for c in classes}
        total_gain = sum(gains.values())
        for c_from in classes:
            retained = min(start_areas[c_from], end_areas[c_from])
            trans_m2[c_from][c_from] = round(retained, 2)
            loss = max(0.0, start_areas[c_from] - end_areas[c_from])
            if loss > 0 and total_gain > 0:
                for c_to in classes:
                    if gains[c_to] > 0:
                        trans_m2[c_from][c_to] = round(loss * (gains[c_to] / total_gain), 2)

    markov = compute_markov_prognosis(
        classes=classes,
        transition_matrix_m2=trans_m2,
        current_areas_m2=end_areas,
        step_years=span_years,
    )

    return {
        "schema": "deepchange_byoc_bundle_v1",
        "gsd_meters": gsd_meters,
        "years": years,
        "classes": classes,
        "total_area_m2": total_area_m2,
        "total_area_ha": round(total_area_m2 / 10000.0, 4),
        "yearly_stats": yearly_stats,
        "class_summary": class_summary,
        "transition_matrix_m2": trans_m2,
        "markov_prognosis": markov,
    }


def export_byoc_bundle(bundle: Dict[str, object], output_path: str | Path) -> Path:
    p = Path(output_path)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(bundle, indent=2, ensure_ascii=False), encoding="utf-8")
    return p
