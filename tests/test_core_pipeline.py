"""Unit tests validating deepchange-core v3.0 across all 6 technical pillars."""
import pytest
from core.ingest import SceneMetadata, classify_scale_band, validate_scene_stack, ScaleBand
from core.coregister import evaluate_coregistration
from core.models import select_model_route, validate_byom_manifest
from core.temporal_graph import DetectionObject, TemporalLineageGraph
from core.diagnostics import run_thematic_diagnostics


def test_scale_pyramid_5cm_to_2m():
    assert classify_scale_band(0.05)["band"] == ScaleBand.FAIXA_A_DRONE
    assert classify_scale_band(0.50)["band"] == ScaleBand.FAIXA_B_VHR
    assert classify_scale_band(2.00)["band"] == ScaleBand.FAIXA_C_HR_SR
    with pytest.raises(ValueError):
        classify_scale_band(0.01)
    with pytest.raises(ValueError):
        classify_scale_band(5.0)


def test_rgb_wms_and_30_period_stack():
    scenes = [
        SceneMetadata(
            scene_id=f"S{i:02d}",
            timestamp=f"2025-{(i % 12) + 1:02d}-{(i // 12) + 10:02d}",
            gsd_meters=0.30,
            num_bands=3,
            source_type="wms_xyz_stream",
            is_super_resolution=(i == 0),
        )
        for i in range(30)
    ]
    report = validate_scene_stack(scenes)
    assert report["count"] == 30
    assert report["spectral_enabled"] is False
    assert any("RGB" in w for w in report["warnings"])
    assert any("Flag SR" in w for w in report["warnings"])


def test_hybrid_model_and_byom_manifest():
    spec = select_model_route("route_a_open_vocab_sam", theme="infraestrutura", use_sam_refiner=True)
    assert spec["supports_rgb_3band"] is True
    assert "SAM 2" in spec["boundary_refiner"]

    valid = validate_byom_manifest({
        "model_name": "meu_yolo_edificacoes",
        "version": "1.0.0",
        "framework": "onnx",
        "input_bands": 3,
        "gsd_range_m": [0.10, 1.50],
        "classes": ["edificacao", "obra"],
        "tile_size": 1024,
    })
    assert valid["valid"] is True
    assert valid["supports_rgb_only"] is True


def test_incremental_temporal_graph_events_and_diagnostics():
    coreg = evaluate_coregistration("S02", "S01", rmse_px=0.8, gsd_meters=0.25)
    assert coreg["quality_status"] == "aprovado_automatico"

    graph = TemporalLineageGraph(gsd_meters=0.25, tau_geom_m=1.0)
    # t1: 1 building
    graph.ingest_timestamp("2025-01-01", [
        DetectionObject("d1", "2025-01-01", "edificacao", (100, 100), 100.0, (95, 95, 105, 105), 0.95)
    ])
    # t2: expansion + 1 new building
    ev_t2 = graph.ingest_timestamp("2025-04-01", [
        DetectionObject("d2", "2025-04-01", "edificacao", (100, 100), 160.0, (94, 94, 107, 107), 0.94),
        DetectionObject("d3", "2025-04-01", "edificacao", (200, 200), 80.0, (195, 195, 205, 205), 0.91),
    ])
    types_t2 = {e.event_type for e in ev_t2}
    assert "expansao" in types_t2
    assert "surgimento" in types_t2

    # t3: occluded object -> inconclusivo
    ev_t3 = graph.ingest_timestamp("2025-07-01", [
        DetectionObject("d4", "2025-07-01", "edificacao", (100, 100), 160.0, (94, 94, 107, 107), 0.60, occluded_or_uncertain=True),
        DetectionObject("d5", "2025-07-01", "edificacao", (200, 200), 80.0, (195, 195, 205, 205), 0.92),
    ])
    assert any(e.event_type == "inconclusivo" for e in ev_t3)

    diag = run_thematic_diagnostics(graph, theme="urbano")
    assert diag["periods_analyzed"] == 3
    assert diag["requires_human_qa_count"] == 1


def test_byoc_4cm_drone_markov():
    from core.byoc_analytics import analyze_classified_series

    # 4 cm RTK drone passes scale pyramid
    assert classify_scale_band(0.04)["band"] == ScaleBand.FAIXA_A_DRONE

    yearly = {
        2021: {
            "type": "FeatureCollection",
            "features": [
                {"type": "Feature", "properties": {"classe": "Vegetacao", "area_m2": 60000}, "geometry": {}},
                {"type": "Feature", "properties": {"classe": "Edificacao", "area_m2": 25000}, "geometry": {}},
                {"type": "Feature", "properties": {"classe": "Solo Exposto", "area_m2": 15000}, "geometry": {}},
            ],
        },
        2025: {
            "type": "FeatureCollection",
            "features": [
                {"type": "Feature", "properties": {"classe": "Vegetacao", "area_m2": 48000}, "geometry": {}},
                {"type": "Feature", "properties": {"classe": "Edificacao", "area_m2": 34000}, "geometry": {}},
                {"type": "Feature", "properties": {"classe": "Solo Exposto", "area_m2": 18000}, "geometry": {}},
            ],
        },
    }
    bundle = analyze_classified_series(yearly, class_field="classe", gsd_meters=0.04)
    assert bundle["gsd_meters"] == 0.04
    assert bundle["class_summary"]["Edificacao"]["delta_m2"] == 9000.0
    assert "+5y" in bundle["markov_prognosis"]["projections_m2"]
    assert bundle["markov_prognosis"]["projections_m2"]["+5y"]["Edificacao"] > 34000.0
