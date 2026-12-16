"""Stage 3: Hybrid Model Catalog (Route A Pretrained/Open-Vocab + SAM, Route B Curated, Route C BYOM)."""
from .catalog import MODEL_CATALOG, select_model_route
from .byom_onnx import validate_byom_manifest

__all__ = ["MODEL_CATALOG", "select_model_route", "validate_byom_manifest"]
