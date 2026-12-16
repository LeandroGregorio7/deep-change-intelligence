"""BYOM (Bring Your Own Model) manifest validator for ONNX/PyTorch custom weights."""
from __future__ import annotations
from typing import Dict, List

REQUIRED_FIELDS = {"model_name", "version", "framework", "input_bands", "gsd_range_m", "classes", "tile_size"}


def validate_byom_manifest(manifest: Dict[str, object]) -> Dict[str, object]:
    """Validate model_manifest.json contract before executing custom ONNX/PyTorch weights."""
    missing = sorted(REQUIRED_FIELDS - set(manifest.keys()))
    if missing:
        raise ValueError(f"model_manifest.json incompleto. Campos ausentes: {missing}")

    framework = str(manifest["framework"]).lower()
    if framework not in {"onnx", "pytorch"}:
        raise ValueError(f"Framework não suportado: {framework}. Use 'onnx' ou 'pytorch'.")

    gsd_range = manifest["gsd_range_m"]
    if not (isinstance(gsd_range, list) and len(gsd_range) == 2 and 0.05 <= gsd_range[0] <= gsd_range[1] <= 2.0):
        raise ValueError("gsd_range_m deve ser [min, max] dentro de [0.05, 2.0].")

    bands = int(manifest["input_bands"])
    if bands < 3:
        raise ValueError("input_bands deve ser >= 3 (RGB 3 bandas ou multiespectral).")

    classes: List[str] = list(manifest["classes"])
    if not classes:
        raise ValueError("classes deve listar ao menos uma classe de saída.")

    return {
        "valid": True,
        "model_name": manifest["model_name"],
        "version": manifest["version"],
        "framework": framework,
        "supports_rgb_only": bands == 3,
        "class_count": len(classes),
    }
