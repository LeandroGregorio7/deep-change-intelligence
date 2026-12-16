// Client-Side Exporters: GeoJSON, CSV, Audit Log JSON, Standalone HTML Report, PDF Print
window.DCI_EXPORT = (function() {
  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    window.DCI_CORE.log(`[Export] Arquivo gerado: ${filename}`);
  }

  function exportGeoJSON() {
    const st = window.DCI_CORE.getState();
    const fc = {
      type: "FeatureCollection",
      metadata: { engine: "Deep Change Intelligence v3.0", config: st.config, exported_at: new Date().toISOString() },
      features: st.events.map(e => ({
        type: "Feature",
        properties: { id: e.id, label: e.label, event_type: e.eventType, date: e.date, delta_area_m2: e.deltaArea, rate_m2_month: e.rateMonth, rmse_px: e.rmsePx, qa_status: e.qaStatus },
        geometry: { type: "Polygon", coordinates: [[...e.coords.map(c => [c[1], c[0]]), [e.coords[0][1], e.coords[0][0]]]] }
      }))
    };
    downloadBlob("deep_change_events.geojson", JSON.stringify(fc, null, 2), "application/geo+json");
  }

  function exportCSV() {
    const st = window.DCI_CORE.getState();
    const header = "id,label,event_type,date,delta_area_m2,rate_m2_month,rmse_px,qa_status\n";
    const rows = st.events.map(e => `${e.id},"${e.label}",${e.eventType},${e.date},${e.deltaArea},${e.rateMonth},${e.rmsePx},${e.qaStatus}`).join("\n");
    downloadBlob("deep_change_events.csv", header + rows, "text/csv;charset=utf-8");
  }

  function exportAuditJSON() {
    const st = window.DCI_CORE.getState();
    downloadBlob("audit_log.json", JSON.stringify({ version: "3.0.0", runtime: "github-pages-free", exported_at: new Date().toISOString(), config: st.config, periods: st.periods, events: st.events }, null, 2), "application/json");
  }

  function exportHTMLReport() {
    const st = window.DCI_CORE.getState();
    const rows = st.events.map(e => `<tr><td>${e.id}</td><td>${e.label}</td><td>${e.eventType}</td><td>${e.date}</td><td>${e.deltaArea} m²</td><td>${e.rateMonth}</td><td>${e.qaStatus}</td></tr>`).join("");
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Relatório Deep Change v3.0</title><style>body{font-family:sans-serif;max-width:900px;margin:30px auto;color:#16202A}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #CBD5E1;padding:7px;font-size:13px}th{background:#0F2C4C;color:#fff}</style></head><body><h1>Deep Change Intelligence v3.0 — Relatório Executivo</h1><p>Gerado em ${new Date().toLocaleString()} • Períodos: ${st.periods.length} • Temática: ${st.config?.theme || "-"}</p><table><thead><tr><th>ID</th><th>Classe</th><th>Evento</th><th>Data</th><th>Δ Área</th><th>Taxa (m²/mês)</th><th>Status QA</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
    downloadBlob("deep_change_relatorio.html", html, "text/html;charset=utf-8");
  }

  function printPDF() {
    window.print();
  }

  return { exportGeoJSON, exportCSV, exportAuditJSON, exportHTMLReport, printPDF };
})();
