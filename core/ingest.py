"""Stage 1 & 2A: Scale Pyramid (5 cm - 2.0 m) and Dual Input Channel Routing (RGB 3B / WMS vs Multispectral 4+B)."""
from __future__ import annotations
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional


class ScaleBand(str, Enum):
    FAIXA_A_DRONE = "Faixa A (2-25 cm: Drone RTK/Ortofoto)"
    FAIXA_B_VHR = "Faixa B (25-80 cm: Satélite VHR)"
    FAIXA_C_HR_SR = "Faixa C (0.8-2.0 m: Satélite HR / Super-Resolução)"


class InputChannel(str, Enum):
    VISUAL_RGB = "visual_rgb_3bands"
    RADIOMETRIC_SPECTRAL = "radiometric_multispectral"


@dataclass
class SceneMetadata:
    scene_id: str
    timestamp: str  # ISO-8601 (YYYY-MM-DD)
    gsd_meters: float
    num_bands: int
    source_type: str  # "drone_rgb", "wms_xyz_stream", "geotiff_cog", "stac_item"
    is_super_resolution: bool = False
    crs: str = "EPSG:4326"
    sensor_name: str = "Unknown"
    extra: Dict[str, str] = field(default_factory=dict)

    @property
    def dt(self) -> datetime:
        return datetime.fromisoformat(self.timestamp)

    @property
    def channel(self) -> InputChannel:
        if self.num_bands >= 4 and self.source_type != "wms_xyz_stream":
            return InputChannel.RADIOMETRIC_SPECTRAL
        return InputChannel.VISUAL_RGB


def classify_scale_band(gsd_meters: float) -> Dict[str, object]:
    """Classify GSD (0.05 m to 2.0 m) into operational scale band, tile size, overlap, and MMU."""
    if not (0.02 <= gsd_meters <= 2.0):
        raise ValueError(
            f"GSD {gsd_meters} m fora da faixa suportada (0.02 m a 2.0 m)."
        )
    if gsd_meters <= 0.25:
        return {
            "band": ScaleBand.FAIXA_A_DRONE,
            "tile_px": 1024,
            "overlap_ratio": 0.20,
            "min_mappable_area_m2": 4.0,
        }
    if gsd_meters <= 0.80:
        return {
            "band": ScaleBand.FAIXA_B_VHR,
            "tile_px": 1024,
            "overlap_ratio": 0.18,
            "min_mappable_area_m2": 15.0,
        }
    return {
        "band": ScaleBand.FAIXA_C_HR_SR,
        "tile_px": 512,
        "overlap_ratio": 0.15,
        "min_mappable_area_m2": 60.0,
    }


def validate_scene_stack(scenes: List[SceneMetadata]) -> Dict[str, object]:
    """Validate temporal stack (2 to 30 periods), sort chronologically, and emit quality warnings."""
    if not (2 <= len(scenes) <= 30):
        raise ValueError(
            f"A série temporal deve conter entre 2 e 30 períodos (recebido: {len(scenes)})."
        )

    ordered = sorted(scenes, key=lambda s: s.dt)
    warnings: List[str] = []
    spectral_enabled = all(s.channel == InputChannel.RADIOMETRIC_SPECTRAL for s in ordered)

    if not spectral_enabled:
        warnings.append(
            "Modo Visual/Estrutural RGB (3 bandas / WMS): índices espectrais (NDVI/NDWI/NBR/BSI) desabilitados; detectores CV RGB ativos."
        )
    if any(s.is_super_resolution for s in ordered):
        warnings.append(
            "Flag SR ativa: uma ou mais cenas usam Super-Resolução; recomenda-se revisão humana (QA) para bordas finas."
        )

    gsds = [s.gsd_meters for s in ordered]
    scale_profile = classify_scale_band(max(gsds))

    return {
        "count": len(ordered),
        "start_date": ordered[0].timestamp,
        "end_date": ordered[-1].timestamp,
        "spectral_enabled": spectral_enabled,
        "scale_profile": scale_profile,
        "warnings": warnings,
        "ordered_scene_ids": [s.scene_id for s in ordered],
    }
