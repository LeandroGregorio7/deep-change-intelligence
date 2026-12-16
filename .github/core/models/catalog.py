"""Hybrid model router supporting COCO/LVIS, DOTA/xView, Open-Vocabulary + SAM 2, Curated Packs, and BYOM."""
from __future__ import annotations
from typing import Dict, List, Optional

MODEL_CATALOG: Dict[str, Dict[str, object]] = {
    "route_a_open_vocab_sam": {
        "route": "Rota A — Bibliotecas Prontas & Open-Vocabulary + SAM",
        "detectors": ["GroundingDINO", "YOLO-World", "DOTA-OBB", "COCO/LVIS", "xView/SpaceNet"],
        "boundary_refiner": "SAM 2 / FastSAM",
        "supports_rgb_3band": True,
        "supports_multispectral": True,
        "recommended_runtime_free": "Hugging Face Spaces ZeroGPU / Google Colab T4",
    },
    "route_b_curated_packs": {
        "route": "Rota B — Pacotes Temáticos Curados",
        "packs": ["ambiental_supressao_v1", "urbano_edificacoes_v1", "infra_faixa_dominio_v1"],
        "boundary_refiner": "SAM 2 (opcional)",
        "supports_rgb_3band": True,
        "supports_multispectral": True,
        "recommended_runtime_free": "ONNX Runtime WebGPU (AOI leve) / Colab T4",
    },
    "route_c_byom": {
        "route": "Rota C — Modelo Próprio (BYOM ONNX / PyTorch)",
        "formats": ["onnx", "pytorch"],
        "requires_manifest": True,
        "supports_rgb_3band": True,
        "supports_multispectral": True,
        "recommended_runtime_free": "ONNX Runtime Web / HF Space",
    },
}


def select_model_route(
    route_key: str,
    theme: str = "urbano",
    custom_classes: Optional[List[str]] = None,
    use_sam_refiner: bool = True,
) -> Dict[str, object]:
    """Resolve model execution specification for a given route and diagnostic theme."""
    if route_key not in MODEL_CATALOG:
        raise ValueError(f"Rota desconhecida: {route_key}. Opções: {list(MODEL_CATALOG)}")

    spec = dict(MODEL_CATALOG[route_key])
    spec["theme"] = theme
    spec["use_sam_refiner"] = use_sam_refiner
    spec["target_classes"] = custom_classes or {
        "ambiental": ["supressao_vegetal", "solo_exposto", "erosao", "corpo_agua"],
        "urbano": ["edificacao", "ampliacao", "loteamento_irregular", "obra"],
        "infraestrutura": ["invasao_faixa_dominio", "obra_viaria", "patio_logistico"],
    }.get(theme, ["objeto_alvo"])
    return spec
