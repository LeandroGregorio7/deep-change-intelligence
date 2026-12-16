"""Stage 4: Incremental O(1) Temporal Lineage Graph (2 to 30 periods) with split/merge, Inconclusivo, and Δt rates."""
from __future__ import annotations
from dataclasses import dataclass, field
from datetime import datetime
import math
from typing import Dict, List, Optional, Tuple


@dataclass
class DetectionObject:
    det_id: str
    timestamp: str  # YYYY-MM-DD
    label: str
    centroid_xy: Tuple[float, float]  # UTM meters (x, y)
    area_m2: float
    bbox: Tuple[float, float, float, float]  # (minx, miny, maxx, maxy)
    score: float = 0.90
    embedding: Optional[List[float]] = None
    occluded_or_uncertain: bool = False


@dataclass
class LineageEvent:
    event_type: str  # "permanencia", "expansao", "retracao", "surgimento", "extincao", "split", "merge", "inconclusivo"
    timestamp_from: Optional[str]
    timestamp_to: str
    parent_ids: List[str]
    child_ids: List[str]
    delta_area_m2: float
    delta_days: float
    rate_m2_per_month: float
    confidence: float


def _bbox_iou(a: Tuple[float, float, float, float], b: Tuple[float, float, float, float]) -> float:
    ix1, iy1 = max(a[0], b[0]), max(a[1], b[1])
    ix2, iy2 = min(a[2], b[2]), min(a[3], b[3])
    inter = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
    if inter <= 0.0:
        return 0.0
    area_a = max(0.0, a[2] - a[0]) * max(0.0, a[3] - a[1])
    area_b = max(0.0, b[2] - b[0]) * max(0.0, b[3] - b[1])
    denom = area_a + area_b - inter
    return inter / denom if denom > 0 else 0.0


def _cosine_sim(v1: Optional[List[float]], v2: Optional[List[float]]) -> float:
    if not v1 or not v2 or len(v1) != len(v2):
        return 0.5
    dot = sum(x * y for x, y in zip(v1, v2))
    n1 = math.sqrt(sum(x * x for x in v1))
    n2 = math.sqrt(sum(y * y for y in v2))
    return dot / (n1 * n2) if n1 > 0 and n2 > 0 else 0.5


class TemporalLineageGraph:
    """Incremental O(1)-per-timestamp object lineage tracker supporting 2 to 30 periods."""

    def __init__(self, gsd_meters: float = 0.5, tau_geom_m: float = 2.0, min_iou: float = 0.15):
        self.gsd_meters = gsd_meters
        self.tau_geom_m = tau_geom_m
        self.min_iou = min_iou
        self.timestamps: List[str] = []
        self.active_nodes: Dict[str, DetectionObject] = {}
        self.events: List[LineageEvent] = []
        self._id_counter = 0

    def _next_persistent_id(self) -> str:
        self._id_counter += 1
        return f"OBJ-{self._id_counter:04d}"

    def ingest_timestamp(self, timestamp: str, detections: List[DetectionObject]) -> List[LineageEvent]:
        """Process a single new timestamp incrementally against active nodes from t_k."""
        if len(self.timestamps) >= 30:
            raise ValueError("Limite máximo de 30 períodos por série temporal atingido.")

        new_events: List[LineageEvent] = []
        if not self.timestamps:
            # Anchor period t_1
            for det in detections:
                pid = self._next_persistent_id()
                self.active_nodes[pid] = det
                ev = LineageEvent(
                    event_type="inconclusivo" if det.occluded_or_uncertain else "surgimento",
                    timestamp_from=None,
                    timestamp_to=timestamp,
                    parent_ids=[],
                    child_ids=[pid],
                    delta_area_m2=round(det.area_m2, 2),
                    delta_days=0.0,
                    rate_m2_per_month=0.0,
                    confidence=det.score,
                )
                new_events.append(ev)
            self.timestamps.append(timestamp)
            self.events.extend(new_events)
            return new_events

        prev_ts = self.timestamps[-1]
        delta_days = max(1.0, (datetime.fromisoformat(timestamp) - datetime.fromisoformat(prev_ts)).days)
        months = delta_days / 30.0

        # Match candidates between active_nodes (prev) and detections (curr)
        prev_to_curr: Dict[str, List[int]] = {pid: [] for pid in self.active_nodes}
        curr_to_prev: Dict[int, List[str]] = {i: [] for i in range(len(detections))}

        for pid, prev_obj in self.active_nodes.items():
            for idx, curr_obj in enumerate(detections):
                iou = _bbox_iou(prev_obj.bbox, curr_obj.bbox)
                dist = math.hypot(
                    prev_obj.centroid_xy[0] - curr_obj.centroid_xy[0],
                    prev_obj.centroid_xy[1] - curr_obj.centroid_xy[1],
                )
                emb = _cosine_sim(prev_obj.embedding, curr_obj.embedding)
                composite = 0.55 * iou + 0.25 * max(0.0, 1.0 - dist / max(10.0, self.tau_geom_m * 10.0)) + 0.20 * emb
                if iou >= self.min_iou or (dist <= self.tau_geom_m * 2.5 and composite >= 0.45):
                    prev_to_curr[pid].append(idx)
                    curr_to_prev[idx].append(pid)

        next_active: Dict[str, DetectionObject] = {}
        handled_curr = set()
        handled_prev = set()

        # 1. Detect MERGE (N -> 1)
        for idx, parents in curr_to_prev.items():
            if len(parents) > 1:
                curr_obj = detections[idx]
                new_pid = self._next_persistent_id()
                next_active[new_pid] = curr_obj
                prev_area = sum(self.active_nodes[p].area_m2 for p in parents)
                d_area = round(curr_obj.area_m2 - prev_area, 2)
                new_events.append(
                    LineageEvent(
                        event_type="inconclusivo" if curr_obj.occluded_or_uncertain else "merge",
                        timestamp_from=prev_ts,
                        timestamp_to=timestamp,
                        parent_ids=parents,
                        child_ids=[new_pid],
                        delta_area_m2=d_area,
                        delta_days=delta_days,
                        rate_m2_per_month=round(d_area / months, 2),
                        confidence=curr_obj.score,
                    )
                )
                handled_curr.add(idx)
                handled_prev.update(parents)

        # 2. Detect SPLIT (1 -> N)
        for pid, children in prev_to_curr.items():
            if pid in handled_prev:
                continue
            valid_children = [c for c in children if c not in handled_curr]
            if len(valid_children) > 1:
                child_pids = []
                total_area = 0.0
                for c in valid_children:
                    cpid = self._next_persistent_id()
                    next_active[cpid] = detections[c]
                    child_pids.append(cpid)
                    total_area += detections[c].area_m2
                    handled_curr.add(c)
                d_area = round(total_area - self.active_nodes[pid].area_m2, 2)
                new_events.append(
                    LineageEvent(
                        event_type="split",
                        timestamp_from=prev_ts,
                        timestamp_to=timestamp,
                        parent_ids=[pid],
                        child_ids=child_pids,
                        delta_area_m2=d_area,
                        delta_days=delta_days,
                        rate_m2_per_month=round(d_area / months, 2),
                        confidence=min(detections[c].score for c in valid_children),
                    )
                )
                handled_prev.add(pid)

        # 3. Detect 1 -> 1 (permanencia / expansao / retracao / inconclusivo)
        for pid, children in prev_to_curr.items():
            if pid in handled_prev:
                continue
            valid_children = [c for c in children if c not in handled_curr]
            if len(valid_children) == 1:
                c = valid_children[0]
                curr_obj = detections[c]
                prev_obj = self.active_nodes[pid]
                d_area = round(curr_obj.area_m2 - prev_obj.area_m2, 2)
                area_thresh = max(self.tau_geom_m * 2.0, prev_obj.area_m2 * 0.08)
                if curr_obj.occluded_or_uncertain or prev_obj.occluded_or_uncertain:
                    ev_type = "inconclusivo"
                elif d_area > area_thresh:
                    ev_type = "expansao"
                elif d_area < -area_thresh:
                    ev_type = "retracao"
                else:
                    ev_type = "permanencia"
                next_active[pid] = curr_obj
                new_events.append(
                    LineageEvent(
                        event_type=ev_type,
                        timestamp_from=prev_ts,
                        timestamp_to=timestamp,
                        parent_ids=[pid],
                        child_ids=[pid],
                        delta_area_m2=d_area,
                        delta_days=delta_days,
                        rate_m2_per_month=round(d_area / months, 2),
                        confidence=curr_obj.score,
                    )
                )
                handled_curr.add(c)
                handled_prev.add(pid)

        # 4. Detect 1 -> 0 (extincao)
        for pid, prev_obj in self.active_nodes.items():
            if pid not in handled_prev:
                d_area = round(-prev_obj.area_m2, 2)
                new_events.append(
                    LineageEvent(
                        event_type="extincao",
                        timestamp_from=prev_ts,
                        timestamp_to=timestamp,
                        parent_ids=[pid],
                        child_ids=[],
                        delta_area_m2=d_area,
                        delta_days=delta_days,
                        rate_m2_per_month=round(d_area / months, 2),
                        confidence=prev_obj.score,
                    )
                )

        # 5. Detect 0 -> 1 (surgimento)
        for idx, curr_obj in enumerate(detections):
            if idx not in handled_curr:
                new_pid = self._next_persistent_id()
                next_active[new_pid] = curr_obj
                d_area = round(curr_obj.area_m2, 2)
                new_events.append(
                    LineageEvent(
                        event_type="inconclusivo" if curr_obj.occluded_or_uncertain else "surgimento",
                        timestamp_from=prev_ts,
                        timestamp_to=timestamp,
                        parent_ids=[],
                        child_ids=[new_pid],
                        delta_area_m2=d_area,
                        delta_days=delta_days,
                        rate_m2_per_month=round(d_area / months, 2),
                        confidence=curr_obj.score,
                    )
                )

        self.active_nodes = next_active
        self.timestamps.append(timestamp)
        self.events.extend(new_events)
        return new_events

    def summary(self) -> Dict[str, object]:
        counts: Dict[str, int] = {}
        for ev in self.events:
            counts[ev.event_type] = counts.get(ev.event_type, 0) + 1
        return {
            "periods_processed": len(self.timestamps),
            "active_objects": len(self.active_nodes),
            "total_events": len(self.events),
            "event_counts": counts,
        }
