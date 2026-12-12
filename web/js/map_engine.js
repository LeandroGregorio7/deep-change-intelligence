// Map Engine: Leaflet (OSM + Esri + Custom WMS/XYZ RGB), Floating AOI Drawing Bar (pan lock + pencil cursor), Swipe & 30-period slider
window.DCI_MAP = (function() {
  let map, basemaps = {}, wmsLayer = null;
  let aoiLayer, detLayer;
  let drawMode = null, isDrawing = false, startLatLng = null, polyPoints = [], tempShape = null;
  let currentAOI = null;

  function init() {
    map = L.map("map", { zoomControl: true }).setView([-15.835, -48.035], 13);
    basemaps.esri = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      { maxZoom: 20, attribution: "Esri World Imagery" }
    ).addTo(map);
    basemaps.osm = L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      { maxZoom: 19, attribution: "OpenStreetMap" }
    );

    aoiLayer = L.featureGroup().addTo(map);
    detLayer = L.featureGroup().addTo(map);

    map.on("mousedown", onMouseDown);
    map.on("mousemove", onMouseMove);
    map.on("mouseup", onMouseUp);
    map.on("click", onMapClick);
    map.on("dblclick", onMapDblClick);
  }

  function setBasemap(key) {
    Object.values(basemaps).forEach(l => map.removeLayer(l));
    if (wmsLayer) map.removeLayer(wmsLayer);
    if (key === "wms") {
      const url = document.getElementById("wmsUrlInput").value.trim() ||
        "https://ows.terrestris.de/osm/service";
      const layers = document.getElementById("wmsLayerInput").value.trim() || "OSM-WMS";
      wmsLayer = L.tileLayer.wms(url, { layers, format: "image/png", transparent: false, attribution: "WMS RGB Stream" }).addTo(map);
      window.DCI_CORE.log(`[WMS RGB] Camada streaming conectada: ${layers}`);
    } else if (basemaps[key]) {
      basemaps[key].addTo(map);
    }
    document.querySelectorAll(".bm-btn").forEach(b => b.classList.toggle("active", b.dataset.bm === key));
  }

  function setDrawMode(mode) {
    drawMode = (drawMode === mode) ? null : mode;
    polyPoints = [];
    if (tempShape) { map.removeLayer(tempShape); tempShape = null; }
    const mapEl = document.getElementById("map");
    if (drawMode) {
      map.dragging.disable();
      map.doubleClickZoom.disable();
      mapEl.classList.add("drawing-cursor");
      window.DCI_CORE.log(`[AOI] Modo desenho ativado (${drawMode}) — pan travado.`);
    } else {
      map.dragging.enable();
      map.doubleClickZoom.enable();
      mapEl.classList.remove("drawing-cursor");
    }
    document.querySelectorAll(".draw-btn[data-mode]").forEach(b =>
      b.classList.toggle("active", b.dataset.mode === drawMode)
    );
  }

  function finishAOI(layer) {
    aoiLayer.clearLayers();
    aoiLayer.addLayer(layer);
    currentAOI = layer.toGeoJSON();
    const b = layer.getBounds();
    const latSpan = (b.getNorth() - b.getSouth()) * 111320;
    const lngSpan = (b.getEast() - b.getWest()) * 111320 * Math.cos(b.getCenter().lat * Math.PI / 180);
    const ha = Math.max(0.1, (latSpan * lngSpan) / 10000).toFixed(2);
    document.getElementById("aoiStatusPill").textContent = `AOI pronta (~${ha} ha)`;
    window.DCI_CORE.log(`[AOI] Geometria definida (~${ha} ha). Pronta para análise.`);
    setDrawMode(null);
  }

  function onMouseDown(e) {
    if (!drawMode || drawMode === "polygon") return;
    isDrawing = true;
    startLatLng = e.latlng;
  }

  function onMouseMove(e) {
    if (!isDrawing || !startLatLng) return;
    if (tempShape) map.removeLayer(tempShape);
    const style = { color: "#0D6E6E", weight: 2.5, fillColor: "#0D6E6E", fillOpacity: 0.14 };
    if (drawMode === "rectangle") {
      tempShape = L.rectangle([startLatLng, e.latlng], style).addTo(map);
    } else if (drawMode === "square") {
      const dLat = e.latlng.lat - startLatLng.lat;
      const dLng = Math.sign(e.latlng.lng - startLatLng.lng || 1) * Math.abs(dLat);
      tempShape = L.rectangle([startLatLng, [startLatLng.lat + dLat, startLatLng.lng + dLng]], style).addTo(map);
    } else if (drawMode === "circle") {
      const radius = map.distance(startLatLng, e.latlng);
      tempShape = L.circle(startLatLng, { ...style, radius }).addTo(map);
    }
  }

  function onMouseUp() {
    if (!isDrawing) return;
    isDrawing = false;
    if (tempShape) {
      const finalShape = tempShape;
      tempShape = null;
      finishAOI(finalShape);
    }
  }

  function onMapClick(e) {
    if (drawMode !== "polygon") return;
    polyPoints.push(e.latlng);
    if (tempShape) map.removeLayer(tempShape);
    tempShape = L.polygon(polyPoints, { color: "#0D6E6E", weight: 2.5, fillOpacity: 0.16 }).addTo(map);
  }

  function onMapDblClick() {
    if (drawMode !== "polygon" || polyPoints.length < 3) return;
    const finalPoly = tempShape;
    tempShape = null;
    polyPoints = [];
    finishAOI(finalPoly);
  }

  function loadGeoJSON(geojson) {
    aoiLayer.clearLayers();
    const layer = L.geoJSON(geojson, { style: { color: "#0D6E6E", weight: 2.5, fillOpacity: 0.14 } }).addTo(aoiLayer);
    if (layer.getBounds().isValid()) map.fitBounds(layer.getBounds(), { padding: [30, 30] });
    currentAOI = geojson;
    document.getElementById("aoiStatusPill").textContent = "AOI carregada (arquivo)";
    window.DCI_CORE.log("[AOI] Arquivo vetorial carregado no mapa.");
  }

  function clearAll() {
    setDrawMode(null);
    aoiLayer.clearLayers();
    detLayer.clearLayers();
    currentAOI = null;
    document.getElementById("aoiStatusPill").textContent = "Sem AOI";
    window.DCI_CORE.log("[Mapa] Camadas limpas.");
  }

  function renderEventsForPeriod(events, periodIdx, swipePct) {
    detLayer.clearLayers();
    const colors = {
      surgimento: "#DC2626",
      expansao: "#D97706",
      retracao: "#2563EB",
      split_merge: "#7C3AED",
      inconclusivo: "#64748B"
    };
    const bounds = map.getBounds();
    const swipeLng = bounds.getWest() + (bounds.getEast() - bounds.getWest()) * (swipePct / 100);

    events.filter(ev => ev.periodIndex <= periodIdx).forEach(ev => {
      if (ev.lng > swipeLng) return; // Swipe curtain horizontal clip
      const c = colors[ev.eventType] || "#0D6E6E";
      const poly = L.polygon(ev.coords, {
        color: c, weight: 2, fillColor: c, fillOpacity: ev.qaStatus === "rejeitado" ? 0.08 : 0.35,
        dashArray: ev.eventType === "inconclusivo" ? "4,4" : null
      }).addTo(detLayer);
      poly.bindPopup(
        `<b>${ev.id}</b> • ${ev.label}<br>Evento: <b>${ev.eventType}</b> (${ev.date})<br>Δ Área: ${ev.deltaArea} m² (${ev.rateMonth} m²/mês)<br>QA: <b>${ev.qaStatus}</b>`
      );
    });
  }

  function getAOIBounds() {
    if (aoiLayer.getLayers().length > 0) return aoiLayer.getBounds();
    return map.getBounds().pad(-0.25);
  }

  return { init, setBasemap, setDrawMode, clearAll, loadGeoJSON, renderEventsForPeriod, getAOIBounds, getAOI: () => currentAOI };
})();
