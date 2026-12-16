"""Stage 2B: Sub-pixel Co-registration RMSE evaluation and Cloud/Shadow/NoData QA gating."""
from __future__ import annotations
from dataclasses import dataclass
from typing import Dict


@dataclass
class CoregistrationResult:
    scene_id: str
    anchor_id: str
    rmse_px: float
    gsd_meters: float
    cloud_shadow_ratio: float
    nodata_ratio: float

    @property
    def rmse_meters(self) -> float:
        return round(self.rmse_px * self.gsd_meters, 3)

    @property
    def quality_status(self) -> str:
        if self.rmse_px > 2.5 or self.cloud_shadow_ratio > 0.35 or self.nodata_ratio > 0.25:
            return "inconclusivo_requer_qa"
        if self.rmse_px > 1.2 or self.cloud_shadow_ratio > 0.15:
            return "atencao_revisar_qa"
        return "aprovado_automatico"


def evaluate_coregistration(
    scene_id: str,
    anchor_id: str,
    rmse_px: float,
    gsd_meters: float,
    cloud_shadow_ratio: float = 0.0,
    nodata_ratio: float = 0.0,
) -> Dict[str, object]:
    """Compute geometric registration quality metrics and recommended tau_geom tolerance."""
    res = CoregistrationResult(
        scene_id=scene_id,
        anchor_id=anchor_id,
        rmse_px=rmse_px,
        gsd_meters=gsd_meters,
        cloud_shadow_ratio=cloud_shadow_ratio,
        nodata_ratio=nodata_ratio,
    )
    tau_geom_m = round(max(gsd_meters * 1.5, res.rmse_meters * 2.0), 3)
    return {
        "scene_id": res.scene_id,
        "anchor_id": res.anchor_id,
        "rmse_px": res.rmse_px,
        "rmse_meters": res.rmse_meters,
        "tau_geom_meters": tau_geom_m,
        "quality_status": res.quality_status,
    }
