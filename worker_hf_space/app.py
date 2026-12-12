"""Lightweight FastAPI worker for Hugging Face Spaces (ZeroGPU / CPU Free)."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
from core.ingest import SceneMetadata, validate_scene_stack
from core.models import select_model_route

app = FastAPI(title="Deep Change Intelligence — HF Space Worker", version="3.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class SceneIn(BaseModel):
    scene_id: str
    timestamp: str
    gsd_meters: float
    num_bands: int = 3
    source_type: str = "wms_xyz_stream"
    is_super_resolution: bool = False


class AnalyzeRequest(BaseModel):
    theme: str = "urbano"
    route_key: str = "route_a_open_vocab_sam"
    use_sam_refiner: bool = True
    scenes: List[SceneIn]


@app.get("/health")
def health():
    return {"status": "ok", "core": "deepchange-core v3.0", "runtime": "hf-space-free"}


@app.post("/validate-plan")
def validate_plan(req: AnalyzeRequest):
    meta = [SceneMetadata(**s.model_dump()) for s in req.scenes]
    stack_info = validate_scene_stack(meta)
    model_spec = select_model_route(req.route_key, theme=req.theme, use_sam_refiner=req.use_sam_refiner)
    return {"stack": stack_info, "model": model_spec}
