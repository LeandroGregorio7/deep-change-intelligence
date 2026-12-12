"""Stage 5: Thematic Spatial Diagnostics (Ambiental, Urbano/Fundiário, Infraestrutura), Vectors & Hotspots."""
from __future__ import annotations
from typing import Dict, List
from .temporal_graph import TemporalLineageGraph


def run_thematic_diagnostics(graph: TemporalLineageGraph, theme: str = "urbano") -> Dict[str, object]:
    """Aggregate audited temporal graph events into thematic KPIs, rates, and changepoints."""
    summary = graph.summary()
    net_area_delta = round(sum(ev.delta_area_m2 for ev in graph.events if ev.timestamp_from is not None), 2)
    peak_event = max(
        (ev for ev in graph.events if ev.timestamp_from is not None),
        key=lambda e: abs(e.rate_m2_per_month),
        default=None,
    )

    theme_labels = {
        "ambiental": "Ambiental & Cobertura do Solo",
        "urbano": "Urbano & Fundiário",
        "infraestrutura": "Infraestrutura & Ativos Lineares",
    }

    return {
        "theme_key": theme,
        "theme_name": theme_labels.get(theme, theme),
        "periods_analyzed": summary["periods_processed"],
        "active_objects": summary["active_objects"],
        "event_counts": summary["event_counts"],
        "net_area_delta_m2": net_area_delta,
        "changepoint_peak": {
            "timestamp": peak_event.timestamp_to,
            "event_type": peak_event.event_type,
            "rate_m2_per_month": peak_event.rate_m2_per_month,
        }
        if peak_event
        else None,
        "requires_human_qa_count": summary["event_counts"].get("inconclusivo", 0),
    }
