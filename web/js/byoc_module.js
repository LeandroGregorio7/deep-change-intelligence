// BYOC (Bring Your Own Classifications) — Post-SAMGeo 4 cm Drone Analytics, Transition Matrix,
// Markov Chain Prognostic (+1/+3/+5/+10y), and Exportable Executive Report + Interactive Graphical Dashboard
window.DCI_BYOC = (function() {
  let uploadedLayers = []; // [{ filename, year, geojson }]
  let activeBundle = null;
  let customNarrative = "";
  const PALETTE = ["#0D9488", "#F59E0B", "#2563EB", "#DC2626", "#7C3AED", "#059669", "#EA580C"];

  function colorFor(i) { return PALETTE[i % PALETTE.length]; }

  function setNarrativeFromAI(text) {
    customNarrative = text;
    window.DCI_CORE.log("[BYOC] Síntese do Copiloto IA vinculada ao Relatório Executivo.");
  }

  function handleFileUpload(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const data = JSON.parse(ev.target.result);
          if (data.schema === "deepchange_byoc_bundle_v1") {
            activeBundle = data;
            renderBundle();
            window.DCI_CORE.log(`[BYOC] Pacote workstation carregado (${data.years.join("–")}, GSD ${data.gsd_meters*100} cm).`);
            return;
          }
          const yearMatch = file.name.match(/(19|20)\d{2}/);
          const inferredYear = yearMatch ? parseInt(yearMatch[0], 10) : (2021 + uploadedLayers.length + idx);
          uploadedLayers.push({ filename: file.name, year: inferredYear, geojson: data });
          // Auto-detect class property name
          const firstProps = data?.features?.[0]?.properties || {};
          const keys = Object.keys(firstProps);
          const guess = keys.find(k => /class|uso|tipo|label|cat/i.test(k)) || keys[0] || "classe";
          const fieldInput = document.getElementById("byocClassField");
          if (fieldInput && !fieldInput.dataset.edited) fieldInput.value = guess;
          renderFileList();
        } catch (err) {
          window.DCI_CORE.log(`[BYOC Erro] Não foi possível ler ${file.name}.`);
        }
      };
      reader.readAsText(file);
    });
  }

  function renderFileList() {
    const box = document.getElementById("byocFileList");
    if (!uploadedLayers.length) { box.innerHTML = ""; return; }
    box.innerHTML = uploadedLayers.map((item, i) => `
      <div class="byoc-file-row">
        <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${item.filename} (${item.geojson.features?.length || 0} polígonos)</span>
        <input type="number" value="${item.year}" min="1980" max="2040" onchange="window.DCI_BYOC.setYear(${i}, this.value)">
        <button class="btn-sec" style="padding:2px 6px;" onclick="window.DCI_BYOC.removeFile(${i})">×</button>
      </div>
    `).join("");
  }

  function setYear(i, val) { if (uploadedLayers[i]) uploadedLayers[i].year = parseInt(val, 10); }
  function removeFile(i) { uploadedLayers.splice(i, 1); renderFileList(); }

  function computeMarkov(classes, transM2, endAreas, spanYears) {
    const n = classes.length;
    const P = classes.map(c1 => {
      const row = classes.map(c2 => Math.max(0, (transM2[c1] && transM2[c1][c2]) || 0));
      const sum = row.reduce((a, b) => a + b, 0);
      return sum > 0 ? row.map(v => v / sum) : classes.map(c2 => (c1 === c2 ? 1 : 0));
    });
    const alpha = 1 / Math.max(1, spanYears);
    const P1 = P.map((row, i) => row.map((v, j) => (1 - alpha) * (i === j ? 1 : 0) + alpha * v));
    const matMul = (A, B) => A.map((_, i) => B[0].map((__, j) => A[i].reduce((s, a, k) => s + a * B[k][j], 0)));
    const vecMat = (v, M) => M[0].map((_, j) => v.reduce((s, x, i) => s + x * M[i][j], 0));
    const v0 = classes.map(c => endAreas[c] || 0);

    const projections_m2 = {};
    [1, 3, 5, 10].forEach(h => {
      let M = classes.map((_, i) => classes.map((__, j) => (i === j ? 1 : 0)));
      for (let step = 0; step < h; step++) M = matMul(M, P1);
      const vh = vecMat(v0, M);
      projections_m2[`+${h}y`] = {};
      classes.forEach((c, i) => { projections_m2[`+${h}y`][c] = +vh[i].toFixed(2); });
    });

    const transition_probabilities = {};
    classes.forEach((c1, i) => {
      transition_probabilities[c1] = {};
      classes.forEach((c2, j) => { transition_probabilities[c1][c2] = +P[i][j].toFixed(4); });
    });
    return { step_years_observed: spanYears, transition_probabilities, projections_m2 };
  }

  function processUploaded() {
    if (uploadedLayers.length < 2) {
      window.DCI_CORE.log("[BYOC] Envie pelo menos 2 arquivos GeoJSON (anos distintos) ou carregue o exemplo 4 cm.");
      return;
    }
    const classField = (document.getElementById("byocClassField").value || "classe").trim();
    const gsdCm = parseFloat(document.getElementById("byocGsdInput").value || "4");
    const sorted = [...uploadedLayers].sort((a, b) => a.year - b.year);
    const years = sorted.map(s => s.year);
    const classSet = new Set();
    const yearly_stats = {};

    sorted.forEach(item => {
      const perClass = {};
      (item.geojson.features || []).forEach(f => {
        const cls = String((f.properties && f.properties[classField]) || "Sem Classe");
        classSet.add(cls);
        let area = Number(f.properties?.area_m2 || 0);
        if (!area && window.turf && f.geometry) {
          try { area = window.turf.area(f); } catch (_) { area = 0; }
        }
        if (!perClass[cls]) perClass[cls] = { area_m2: 0, patches: 0 };
        perClass[cls].area_m2 += area;
        perClass[cls].patches += 1;
      });
      Object.values(perClass).forEach(v => {
        v.area_m2 = +v.area_m2.toFixed(2);
        v.area_ha = +(v.area_m2 / 10000).toFixed(4);
        v.mean_patch_m2 = +(v.area_m2 / Math.max(1, v.patches)).toFixed(2);
      });
      yearly_stats[item.year] = perClass;
    });

    const classes = Array.from(classSet).sort();
    const y0 = years[0], yN = years[years.length - 1];
    const span = Math.max(1, yN - y0);
    const startAreas = {}, endAreas = {}, class_summary = {};
    classes.forEach(c => {
      startAreas[c] = yearly_stats[y0]?.[c]?.area_m2 || 0;
      endAreas[c] = yearly_stats[yN]?.[c]?.area_m2 || 0;
      const delta = +(endAreas[c] - startAreas[c]).toFixed(2);
      const pct = startAreas[c] > 0 ? +((delta / startAreas[c]) * 100).toFixed(2) : (delta > 0 ? 100 : 0);
      class_summary[c] = {
        start_m2: startAreas[c], end_m2: endAreas[c], delta_m2: delta, delta_pct: pct,
        rate_m2_per_year: +(delta / span).toFixed(2),
        patches_end: yearly_stats[yN]?.[c]?.patches || 0,
        mean_patch_m2_end: yearly_stats[yN]?.[c]?.mean_patch_m2 || 0
      };
    });

    // Real spatial overlay with Turf.js when polygon count is manageable (<= 150 features per year)
    const trans_m2 = {};
    classes.forEach(c1 => { trans_m2[c1] = {}; classes.forEach(c2 => { trans_m2[c1][c2] = 0; }); });
    const f0 = sorted[0].geojson.features || [];
    const fN = sorted[sorted.length - 1].geojson.features || [];
    let spatialDone = false;
    if (window.turf && f0.length > 0 && fN.length > 0 && f0.length * fN.length <= 15000) {
      try {
        f0.forEach(a => {
          const c1 = String((a.properties && a.properties[classField]) || "Sem Classe");
          fN.forEach(b => {
            const c2 = String((b.properties && b.properties[classField]) || "Sem Classe");
            const inter = window.turf.intersect(a, b);
            if (inter) trans_m2[c1][c2] += window.turf.area(inter);
          });
        });
        classes.forEach(c1 => classes.forEach(c2 => { trans_m2[c1][c2] = +trans_m2[c1][c2].toFixed(2); }));
        spatialDone = true;
      } catch (_) { spatialDone = false; }
    }
    if (!spatialDone) {
      const gains = {}; let totGain = 0;
      classes.forEach(c => { gains[c] = Math.max(0, endAreas[c] - startAreas[c]); totGain += gains[c]; });
      classes.forEach(c1 => {
        trans_m2[c1][c1] = +Math.min(startAreas[c1], endAreas[c1]).toFixed(2);
        const loss = Math.max(0, startAreas[c1] - endAreas[c1]);
        if (loss > 0 && totGain > 0) {
          classes.forEach(c2 => { if (gains[c2] > 0) trans_m2[c1][c2] = +(loss * (gains[c2] / totGain)).toFixed(2); });
        }
      });
    }

    const total_area_m2 = +Object.values(endAreas).reduce((a, b) => a + b, 0).toFixed(2);
    activeBundle = {
      schema: "deepchange_byoc_bundle_v1",
      source_label: `Upload BYOC (${sorted.length} anos • ${spatialDone ? "Overlay Espacial Turf.js" : "Balanço de Classes"})`,
      gsd_meters: gsdCm / 100,
      years, classes, total_area_m2, total_area_ha: +(total_area_m2 / 10000).toFixed(4),
      yearly_stats, class_summary, transition_matrix_m2: trans_m2,
      markov_prognosis: computeMarkov(classes, trans_m2, endAreas, span)
    };
    renderBundle();
    window.DCI_CORE.log(`[BYOC] Análise concluída: ${years[0]}–${yN}, ${classes.length} classes, prognóstico Markov gerado.`);
  }

  function loadDrone4cmDemo() {
    const classes = ["Vegetação Nativa", "Edificações", "Solo Exposto", "Vias & Pavimento"];
    const yearly_stats = {
      2021: {
        "Vegetação Nativa": { area_m2: 112400, area_ha: 11.24, patches: 14, mean_patch_m2: 8028.6 },
        "Edificações": { area_m2: 42800, area_ha: 4.28, patches: 68, mean_patch_m2: 629.4 },
        "Solo Exposto": { area_m2: 26300, area_ha: 2.63, patches: 19, mean_patch_m2: 1384.2 },
        "Vias & Pavimento": { area_m2: 18500, area_ha: 1.85, patches: 7, mean_patch_m2: 2642.9 }
      },
      2023: {
        "Vegetação Nativa": { area_m2: 99600, area_ha: 9.96, patches: 21, mean_patch_m2: 4742.9 },
        "Edificações": { area_m2: 51200, area_ha: 5.12, patches: 89, mean_patch_m2: 575.3 },
        "Solo Exposto": { area_m2: 28900, area_ha: 2.89, patches: 25, mean_patch_m2: 1156.0 },
        "Vias & Pavimento": { area_m2: 20300, area_ha: 2.03, patches: 8, mean_patch_m2: 2537.5 }
      },
      2025: {
        "Vegetação Nativa": { area_m2: 84200, area_ha: 8.42, patches: 29, mean_patch_m2: 2903.4 },
        "Edificações": { area_m2: 63900, area_ha: 6.39, patches: 118, mean_patch_m2: 541.5 },
        "Solo Exposto": { area_m2: 29100, area_ha: 2.91, patches: 27, mean_patch_m2: 1077.8 },
        "Vias & Pavimento": { area_m2: 22800, area_ha: 2.28, patches: 9, mean_patch_m2: 2533.3 }
      }
    };
    const trans = {
      "Vegetação Nativa": { "Vegetação Nativa": 82800, "Edificações": 12900, "Solo Exposto": 13400, "Vias & Pavimento": 3300 },
      "Edificações": { "Vegetação Nativa": 0, "Edificações": 42100, "Solo Exposto": 700, "Vias & Pavimento": 0 },
      "Solo Exposto": { "Vegetação Nativa": 1400, "Edificações": 8900, "Solo Exposto": 15000, "Vias & Pavimento": 1000 },
      "Vias & Pavimento": { "Vegetação Nativa": 0, "Edificações": 0, "Solo Exposto": 0, "Vias & Pavimento": 18500 }
    };
    const endAreas = { "Vegetação Nativa": 84200, "Edificações": 63900, "Solo Exposto": 29100, "Vias & Pavimento": 22800 };
    const class_summary = {};
    classes.forEach(c => {
      const s = yearly_stats[2021][c].area_m2, e = yearly_stats[2025][c].area_m2;
      const d = +(e - s).toFixed(2);
      class_summary[c] = {
        start_m2: s, end_m2: e, delta_m2: d, delta_pct: +((d / s) * 100).toFixed(1),
        rate_m2_per_year: +(d / 4).toFixed(1),
        patches_end: yearly_stats[2025][c].patches,
        mean_patch_m2_end: yearly_stats[2025][c].mean_patch_m2
      };
    });
    activeBundle = {
      schema: "deepchange_byoc_bundle_v1",
      source_label: "Drone RTK 4 cm (SAMGeo Workstation • Demo 2021–2025)",
      gsd_meters: 0.04,
      years: [2021, 2023, 2025],
      classes,
      total_area_m2: 200000,
      total_area_ha: 20.0,
      yearly_stats,
      class_summary,
      transition_matrix_m2: trans,
      markov_prognosis: computeMarkov(classes, trans, endAreas, 4)
    };
    renderBundle();
    window.DCI_CORE.log("[BYOC] Série Drone 4 cm SAMGeo (2021–2025) carregada com matriz De→Para e prognóstico Markov.");
  }

  function buildEvolutionSVG(bundle, w = 390, h = 140) {
    const yrs = bundle.years;
    const classes = bundle.classes;
    const maxTot = Math.max(...yrs.map(y => classes.reduce((s, c) => s + (bundle.yearly_stats[y]?.[c]?.area_m2 || 0), 0)), 1);
    const bw = Math.min(54, Math.floor((w - 64) / Math.max(1, yrs.length) - 10));
    const stepX = (w - 64) / Math.max(1, yrs.length);
    let bars = "";
    yrs.forEach((yr, yi) => {
      let yCursor = h - 24;
      const x = 44 + yi * stepX + (stepX - bw) / 2;
      classes.forEach((c, ci) => {
        const val = bundle.yearly_stats[yr]?.[c]?.area_m2 || 0;
        const bh = Math.max(1, (val / maxTot) * (h - 42));
        yCursor -= bh;
        bars += `<rect x="${x.toFixed(1)}" y="${yCursor.toFixed(1)}" width="${bw}" height="${bh.toFixed(1)}" fill="${colorFor(ci)}"><title>${yr} • ${c}: ${(val/10000).toFixed(2)} ha</title></rect>`;
      });
      bars += `<text x="${(x + bw/2).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="10" font-weight="bold" fill="#334155">${yr}</text>`;
    });
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" style="display:block;background:#fff;border:1px solid #DCE5EE;border-radius:6px;">
      <line x1="38" y1="${h - 24}" x2="${w - 10}" y2="${h - 24}" stroke="#94A3B8" stroke-width="1"/>
      <text x="6" y="16" font-size="9" fill="#64748B">ha</text>
      ${bars}
    </svg>`;
  }

  function buildMarkovSVG(bundle, w = 390, h = 150) {
    const lastYr = bundle.years[bundle.years.length - 1];
    const ptsX = [0, 1, 3, 5, 10];
    const labels = [String(lastYr), `${lastYr+1}`, `${lastYr+3}`, `${lastYr+5}`, `${lastYr+10}`];
    const classes = bundle.classes;
    const maxVal = Math.max(...classes.map(c => Math.max(
      bundle.class_summary[c].end_m2,
      ...["+1y","+3y","+5y","+10y"].map(k => bundle.markov_prognosis.projections_m2[k][c] || 0)
    )), 1);

    let paths = "";
    classes.forEach((c, ci) => {
      const vals = [bundle.class_summary[c].end_m2, ...["+1y","+3y","+5y","+10y"].map(k => bundle.markov_prognosis.projections_m2[k][c] || 0)];
      const coords = vals.map((v, i) => {
        const x = 44 + (i / 4) * (w - 66);
        const y = (h - 26) - (v / maxVal) * (h - 46);
        return [x, y, v];
      });
      const d = coords.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
      paths += `<path d="${d}" fill="none" stroke="${colorFor(ci)}" stroke-width="2.4"/>`;
      coords.forEach((p, i) => {
        paths += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.4" fill="${colorFor(ci)}"><title>${c} (${labels[i]}): ${(p[2]/10000).toFixed(2)} ha</title></circle>`;
      });
    });
    const xTicks = labels.map((lb, i) => `<text x="${(44 + (i/4)*(w-66)).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#334155">${lb}</text>`).join("");
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" style="display:block;background:#fff;border:1px solid #DCE5EE;border-radius:6px;">
      <line x1="40" y1="${h-26}" x2="${w-14}" y2="${h-26}" stroke="#94A3B8" stroke-width="1"/>
      <text x="6" y="15" font-size="9" fill="#64748B">Prognóstico Markov (ha)</text>
      ${paths}${xTicks}
    </svg>`;
  }

  function renderBundle() {
    const out = document.getElementById("byocResultsBox");
    if (!activeBundle) { out.style.display = "none"; return; }
    out.style.display = "block";
    const b = activeBundle;
    const classes = b.classes;
    const topGain = [...classes].sort((a, c) => b.class_summary[c].delta_m2 - b.class_summary[a].delta_m2)[0];
    const topLoss = [...classes].sort((a, c) => b.class_summary[a].delta_m2 - b.class_summary[c].delta_m2)[0];

    document.getElementById("byocKpiArea").textContent = `${b.total_area_ha.toFixed(2)} ha`;
    document.getElementById("byocKpiGsd").textContent = `${Math.round(b.gsd_meters * 100)} cm`;
    document.getElementById("byocKpiGain").textContent = `${topGain.slice(0,14)} (+${(b.class_summary[topGain].delta_m2/10000).toFixed(2)} ha)`;
    document.getElementById("byocKpiLoss").textContent = `${topLoss.slice(0,14)} (${(b.class_summary[topLoss].delta_m2/10000).toFixed(2)} ha)`;

    document.getElementById("byocLegend").innerHTML = classes.map((c, i) =>
      `<span style="display:inline-flex;align-items:center;gap:4px;margin-right:9px;font-size:10.5px;"><span style="width:9px;height:9px;border-radius:2px;background:${colorFor(i)};display:inline-block;"></span>${c}</span>`
    ).join("");

    document.getElementById("byocEvoSlot").innerHTML = buildEvolutionSVG(b);
    document.getElementById("byocMarkovSlot").innerHTML = buildMarkovSVG(b);

    // Transition Matrix table
    const maxCell = Math.max(...classes.flatMap(c1 => classes.map(c2 => (c1 === c2 ? 0 : (b.transition_matrix_m2[c1]?.[c2] || 0)))), 1);
    const thead = `<tr><th>De \ Para (ha)</th>${classes.map(c => `<th>${c.slice(0,10)}</th>`).join("")}</tr>`;
    const tbody = classes.map(c1 => `<tr><td>${c1}</td>${classes.map(c2 => {
      const v = (b.transition_matrix_m2[c1]?.[c2] || 0) / 10000;
      const bg = c1 === c2 ? "#F1F5F9" : (v > 0 ? `rgba(245, 158, 11, ${(0.12 + 0.55 * ((v*10000)/maxCell)).toFixed(2)})` : "#fff");
      return `<td style="background:${bg};font-weight:${c1===c2?'600':'500'};">${v.toFixed(2)}</td>`;
    }).join("")}</tr>`).join("");
    document.getElementById("byocMatrixTable").innerHTML = `<thead>${thead}</thead><tbody>${tbody}</tbody>`;
  }

  function downloadFile(name, content, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    window.DCI_CORE.log(`[Export BYOC] Arquivo gerado: ${name}`);
  }

  function exportExecutiveReport() {
    if (!activeBundle) return alert("Carregue uma série BYOC (ou o exemplo Drone 4 cm) primeiro.");
    const b = activeBundle;
    const classes = b.classes;
    const y0 = b.years[0], yN = b.years[b.years.length - 1];
    const evoSvg = buildEvolutionSVG(b, 680, 200);
    const mkvSvg = buildMarkovSVG(b, 680, 210);
    const defaultSummary = `Entre ${y0} e ${yN} (${yN - y0} anos, resolução de ${Math.round(b.gsd_meters*100)} cm em ${b.total_area_ha.toFixed(2)} ha), a análise pós-classificação identificou redistribuição relevante de cobertura do solo. A modelagem por Cadeia de Markov projeta a continuidade dessas transições nos horizontes de +1, +3, +5 e +10 anos caso mantido o regime histórico observado.`;
    const narrative = customNarrative || defaultSummary;

    const summaryRows = classes.map(c => {
      const s = b.class_summary[c];
      return `<tr><td>${c}</td><td>${(s.start_m2/10000).toFixed(2)}</td><td>${(s.end_m2/10000).toFixed(2)}</td><td style="color:${s.delta_m2>=0?'#0B7A75':'#B91C1C'};font-weight:700;">${s.delta_m2>=0?'+':''}${(s.delta_m2/10000).toFixed(2)} (${s.delta_pct}%)</td><td>${s.rate_m2_per_year} m²/ano</td><td>${s.patches_end}</td><td>${s.mean_patch_m2_end} m²</td></tr>`;
    }).join("");

    const matHead = `<tr><th>De \ Para (ha)</th>${classes.map(c => `<th>${c}</th>`).join("")}</tr>`;
    const matBody = classes.map(c1 => `<tr><td><b>${c1}</b></td>${classes.map(c2 => `<td>${((b.transition_matrix_m2[c1]?.[c2]||0)/10000).toFixed(2)}</td>`).join("")}</tr>`).join("");

    const mkvRows = classes.map(c => `<tr><td><b>${c}</b></td><td>${(b.class_summary[c].end_m2/10000).toFixed(2)}</td>${["+1y","+3y","+5y","+10y"].map(h => `<td>${((b.markov_prognosis.projections_m2[h][c]||0)/10000).toFixed(2)}</td>`).join("")}</tr>`).join("");

    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Relatório Técnico-Executivo — Deep Change Intelligence v3.1</title>
<style>
@page{size:A4;margin:14mm 14mm 16mm 14mm;}
body{font-family:Inter,-apple-system,Segoe UI,sans-serif;color:#0F1C2A;max-width:860px;margin:0 auto;padding:24px;background:#fff;line-height:1.55;}
.hdr{background:linear-gradient(125deg,#061320,#0A1E33 60%,#0C3647);color:#fff;padding:20px 24px;border-radius:10px;border-bottom:4px solid #00C2A8;display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;}
.hdr h1{font-size:20px;margin:0 0 4px 0;} .hdr p{margin:0;font-size:12px;color:#A8C3D8;}
.print-btn{background:#00C2A8;color:#061320;border:none;padding:8px 14px;border-radius:6px;font-weight:700;cursor:pointer;}
h2{font-size:15px;color:#0A1E33;border-bottom:2px solid #00C2A8;padding-bottom:4px;margin:20px 0 10px 0;}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:14px 0;}
.kpi{background:#F3F8F9;border:1px solid #CBE3E0;border-radius:8px;padding:10px 12px;}
.kpi .v{font-size:18px;font-weight:800;color:#0A1E33;} .kpi .l{font-size:11px;color:#516476;}
.narrative{background:#F8FAFC;border-left:4px solid #00C2A8;padding:12px 16px;border-radius:0 8px 8px 0;font-size:13px;}
table{width:100%;border-collapse:collapse;font-size:12px;margin:10px 0;}
th,td{border:1px solid #CBD5E1;padding:6px 8px;text-align:right;}
th:first-child,td:first-child{text-align:left;}
th{background:#0A1E33;color:#fff;}
.legend{margin:8px 0;font-size:11.5px;}
.footer{margin-top:24px;padding-top:10px;border-top:1px solid #CBD5E1;font-size:11px;color:#64748B;display:flex;justify-content:space-between;}
@media print{.print-btn{display:none;} body{padding:0;}}
</style></head><body>
<div class="hdr">
  <div><h1>DEEP CHANGE INTELLIGENCE • RELATÓRIO TÉCNICO-EXECUTIVO</h1><p>${b.source_label} • Série ${y0}–${yN} • GSD ${Math.round(b.gsd_meters*100)} cm</p></div>
  <button class="print-btn" onclick="window.print()">Imprimir / Salvar PDF</button>
</div>
<div class="kpis">
  <div class="kpi"><div class="v">${b.total_area_ha.toFixed(2)} ha</div><div class="l">Área Total Analisada</div></div>
  <div class="kpi"><div class="v">${Math.round(b.gsd_meters*100)} cm</div><div class="l">Resolução Espacial (GSD)</div></div>
  <div class="kpi"><div class="v">${b.years.length} períodos</div><div class="l">Série (${y0}–${yN})</div></div>
  <div class="kpi"><div class="v">${classes.length} classes</div><div class="l">Classes Mapeadas (BYOC)</div></div>
</div>
<h2>1. Síntese Analítica &amp; Diagnóstico</h2>
<div class="narrative">${narrative}</div>
<h2>2. Estatísticas de Mudança &amp; Métricas de Paisagem (${y0} → ${yN})</h2>
<table><thead><tr><th>Classe</th><th>${y0} (ha)</th><th>${yN} (ha)</th><th>Saldo Líquido</th><th>Taxa (Δt)</th><th>Manchas</th><th>Área Média</th></tr></thead><tbody>${summaryRows}</tbody></table>
<div class="legend">${classes.map((c,i)=>`<span style="margin-right:12px;"><span style="display:inline-block;width:10px;height:10px;background:${colorFor(i)};margin-right:4px;"></span>${c}</span>`).join("")}</div>
${evoSvg}
<h2>3. Matriz de Transição Espacial (De → Para em hectares)</h2>
<table><thead>${matHead}</thead><tbody>${matBody}</tbody></table>
<h2>4. Prognóstico Preditivo — Cadeia de Markov (+1, +3, +5 e +10 anos)</h2>
<p style="font-size:12px;color:#516476;">Projeção baseada na matriz estocástica de probabilidades observadas entre ${y0} e ${yN} (cenário tendencial estacionário).</p>
<table><thead><tr><th>Classe</th><th>Atual (${yN})</th><th>+1 ano (${yN+1})</th><th>+3 anos (${yN+3})</th><th>+5 anos (${yN+5})</th><th>+10 anos (${yN+10})</th></tr></thead><tbody>${mkvRows}</tbody></table>
${mkvSvg}
<div class="footer"><span>Deep Change Intelligence v3.1 • Módulo BYOC &amp; Markov</span><span>Gerado em ${new Date().toLocaleString()}</span></div>
</body></html>`;
    downloadFile(`relatorio_executivo_deep_change_${y0}_${yN}.html`, html, "text/html;charset=utf-8");
  }

  function exportInteractiveDashboard() {
    if (!activeBundle) return alert("Carregue uma série BYOC (ou o exemplo Drone 4 cm) primeiro.");
    const b = activeBundle;
    const y0 = b.years[0], yN = b.years[b.years.length - 1];
    const dataJson = JSON.stringify(b);
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>Dashboard de Gráficos — Deep Change Intelligence v3.1</title>
<style>
body{margin:0;font-family:Inter,-apple-system,Segoe UI,sans-serif;background:#F1F5F9;color:#0F1C2A;}
.top{background:linear-gradient(125deg,#061320,#0A1E33 65%,#0C3647);color:#fff;padding:16px 26px;display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #00C2A8;}
.top h1{margin:0;font-size:18px;} .top p{margin:2px 0 0 0;font-size:12px;color:#9FB9CC;}
.btn{background:#00C2A8;color:#061320;border:none;padding:8px 14px;border-radius:7px;font-weight:700;cursor:pointer;font-size:12px;}
.wrap{max-width:1240px;margin:20px auto;padding:0 18px;}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px;}
.kpi{background:#fff;border:1px solid #DCE5EE;border-radius:10px;padding:14px 16px;border-top:3px solid #00C2A8;}
.kpi .v{font-size:22px;font-weight:800;color:#0A1E33;} .kpi .l{font-size:11.5px;color:#516476;margin-top:2px;}
.grid-2{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;}
.card{background:#fff;border:1px solid #DCE5EE;border-radius:10px;padding:16px;box-shadow:0 2px 8px rgba(6,19,32,0.04);}
.card h2{font-size:14px;color:#0A1E33;margin:0 0 10px 0;display:flex;justify-content:space-between;align-items:center;}
.pills{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;}
.pill{padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:600;border:1px solid #CBD5E1;background:#fff;cursor:pointer;}
.pill.on{background:#0A1E33;color:#00E5C3;border-color:#0A1E33;}
table{width:100%;border-collapse:collapse;font-size:12px;}
th,td{border:1px solid #E2E8F0;padding:6px 8px;text-align:right;}
th:first-child,td:first-child{text-align:left;} th{background:#0A1E33;color:#fff;}
@media(max-width:860px){.grid-2,.kpis{grid-template-columns:1fr;}}
@media print{.btn{display:none;} body{background:#fff;}}
</style></head><body>
<div class="top">
  <div><h1>DEEP CHANGE INTELLIGENCE • DASHBOARD INTERATIVO DE GRÁFICOS</h1><p>${b.source_label} • ${y0}–${yN} • GSD ${Math.round(b.gsd_meters*100)} cm</p></div>
  <button class="btn" onclick="window.print()">Imprimir / Salvar PDF</button>
</div>
<div class="wrap">
  <div class="kpis" id="kpis"></div>
  <div class="pills" id="horizonPills"></div>
  <div class="grid-2">
    <div class="card"><h2>1. Evolução Histórica por Classe (ha)</h2><div id="c1"></div></div>
    <div class="card"><h2>2. Saldo Líquido (Ganho vs. Perda em ha)</h2><div id="c2"></div></div>
  </div>
  <div class="grid-2">
    <div class="card"><h2>3. Prognóstico Cadeia de Markov <span id="hLbl" style="color:#0B7A75;"></span></h2><div id="c3"></div></div>
    <div class="card"><h2>4. Matriz de Transição Espacial (De → Para em ha)</h2><div id="c4"></div></div>
  </div>
  <div class="card"><h2>5. Fragmentação &amp; Métricas de Paisagem (${yN})</h2><div id="c5"></div></div>
</div>
<script>
const B = ${dataJson};
const PAL = ["#0D9488","#F59E0B","#2563EB","#DC2626","#7C3AED","#059669"];
let horizon = "+5y";
function render() {
  const cls = B.classes, yrs = B.years, y0 = yrs[0], yN = yrs[yrs.length-1];
  const topG = [...cls].sort((a,b)=>B.class_summary[b].delta_m2-B.class_summary[a].delta_m2)[0];
  const topL = [...cls].sort((a,b)=>B.class_summary[a].delta_m2-B.class_summary[b].delta_m2)[0];
  document.getElementById("kpis").innerHTML = [
    [B.total_area_ha.toFixed(2)+" ha", "Área Total ("+Math.round(B.gsd_meters*100)+" cm)"],
    [yrs.length+" períodos", "Série "+y0+"–"+yN],
    ["+"+(B.class_summary[topG].delta_m2/10000).toFixed(2)+" ha", "Maior Expansão: "+topG],
    [(B.class_summary[topL].delta_m2/10000).toFixed(2)+" ha", "Maior Retração: "+topL]
  ].map(x=>\`<div class="kpi"><div class="v">\${x[0]}</div><div class="l">\${x[1]}</div></div>\`).join("");

  document.getElementById("horizonPills").innerHTML = ["+1y","+3y","+5y","+10y"].map(h =>
    \`<button class="pill \${h===horizon?'on':''}" onclick="horizon='\${h}';render()">Horizonte Markov: \${h.replace('+','+ ').replace('y',' ano(s)')}</button>\`
  ).join("");
  document.getElementById("hLbl").textContent = "("+horizon.replace("y"," anos")+")";

  // Chart 1: Stacked bars
  const maxT = Math.max(...yrs.map(y=>cls.reduce((s,c)=>s+(B.yearly_stats[y]?.[c]?.area_m2||0),0)),1);
  let s1 = "";
  yrs.forEach((yr, yi) => {
    let yc = 195; const x = 50 + yi*(460/yrs.length);
    cls.forEach((c, ci) => {
      const v = B.yearly_stats[yr]?.[c]?.area_m2||0, bh = (v/maxT)*165;
      yc -= bh;
      s1 += \`<rect x="\${x}" y="\${yc}" width="54" height="\${bh}" fill="\${PAL[ci%PAL.length]}"><title>\${yr} • \${c}: \${(v/10000).toFixed(2)} ha</title></rect>\`;
    });
    s1 += \`<text x="\${x+27}" y="214" text-anchor="middle" font-size="11" font-weight="bold">\${yr}</text>\`;
  });
  document.getElementById("c1").innerHTML = \`<svg viewBox="0 0 540 225" width="100%">\${s1}</svg><div style="font-size:11px;margin-top:6px;">\${cls.map((c,i)=>\`<span style="margin-right:10px;"><span style="display:inline-block;width:10px;height:10px;background:\${PAL[i%PAL.length]};margin-right:4px;"></span>\${c}</span>\`).join("")}</div>\`;

  // Chart 2: Diverging net gain/loss
  const maxD = Math.max(...cls.map(c=>Math.abs(B.class_summary[c].delta_m2)),1);
  let s2 = \`<line x1="270" y1="10" x2="270" y2="210" stroke="#64748B" stroke-width="1.2"/>\`;
  cls.forEach((c,i) => {
    const d = B.class_summary[c].delta_m2, w = (Math.abs(d)/maxD)*180, y = 24 + i*44;
    const x = d >= 0 ? 270 : 270 - w;
    s2 += \`<rect x="\${x}" y="\${y}" width="\${w}" height="24" rx="4" fill="\${d>=0?'#0D9488':'#DC2626'}"/>\`;
    s2 += \`<text x="10" y="\${y+16}" font-size="11" font-weight="600">\${c}</text>\`;
    s2 += \`<text x="\${d>=0?x+w+6:x-6}" y="\${y+16}" text-anchor="\${d>=0?'start':'end'}" font-size="11" font-weight="700">\${d>=0?'+':''}\${(d/10000).toFixed(2)} ha</text>\`;
  });
  document.getElementById("c2").innerHTML = \`<svg viewBox="0 0 540 220" width="100%">\${s2}</svg>\`;

  // Chart 3: Markov comparison current vs selected horizon
  const maxM = Math.max(...cls.map(c=>Math.max(B.class_summary[c].end_m2, B.markov_prognosis.projections_m2[horizon][c]||0)),1);
  let s3 = "";
  cls.forEach((c,i) => {
    const cur = B.class_summary[c].end_m2, fut = B.markov_prognosis.projections_m2[horizon][c]||0;
    const y = 20 + i*46;
    const w1 = (cur/maxM)*300, w2 = (fut/maxM)*300;
    s3 += \`<text x="8" y="\${y+12}" font-size="11" font-weight="600">\${c}</text>\`;
    s3 += \`<rect x="135" y="\${y}" width="\${w1}" height="13" rx="3" fill="#94A3B8"/><text x="\${141+w1}" y="\${y+10}" font-size="10">\${(cur/10000).toFixed(2)} ha</text>\`;
    s3 += \`<rect x="135" y="\${y+16}" width="\${w2}" height="13" rx="3" fill="\${PAL[i%PAL.length]}"/><text x="\${141+w2}" y="\${y+26}" font-size="10" font-weight="700">\${(fut/10000).toFixed(2)} ha (\${horizon})</text>\`;
  });
  document.getElementById("c3").innerHTML = \`<svg viewBox="0 0 540 220" width="100%">\${s3}</svg>\`;

  // Chart 4: Transition Matrix Heatmap
  const maxC = Math.max(...cls.flatMap(a=>cls.map(b=>a===b?0:(B.transition_matrix_m2[a]?.[b]||0))),1);
  document.getElementById("c4").innerHTML = \`<table><thead><tr><th>De \\ Para</th>\${cls.map(c=>\`<th>\${c}</th>\`).join("")}</tr></thead><tbody>\${
    cls.map(a=>\`<tr><td><b>\${a}</b></td>\${cls.map(b=>{
      const v=(B.transition_matrix_m2[a]?.[b]||0)/10000;
      const bg=a===b?"#F1F5F9":(v>0?\`rgba(245,158,11,\${(0.14+0.55*((v*10000)/maxC)).toFixed(2)})\`:"#fff");
      return \`<td style="background:\${bg}">\${v.toFixed(2)}</td>\`;
    }).join("")}</tr>\`).join("")
  }</tbody></table>\`;

  // Chart 5: Fragmentation table
  document.getElementById("c5").innerHTML = \`<table><thead><tr><th>Classe</th><th>Área \${y0} (ha)</th><th>Área \${yN} (ha)</th><th>Taxa Anual</th><th>Nº Manchas</th><th>Área Média/Mancha</th><th>Projeção \${horizon} (ha)</th></tr></thead><tbody>\${
    cls.map(c=>{
      const s=B.class_summary[c], fut=(B.markov_prognosis.projections_m2[horizon][c]||0)/10000;
      return \`<tr><td><b>\${c}</b></td><td>\${(s.start_m2/10000).toFixed(2)}</td><td>\${(s.end_m2/10000).toFixed(2)}</td><td>\${s.rate_m2_per_year} m²/ano</td><td>\${s.patches_end}</td><td>\${s.mean_patch_m2_end} m²</td><td><b>\${fut.toFixed(2)}</b></td></tr>\`;
    }).join("")
  }</tbody></table>\`;
}
render();
</script></body></html>`;
    downloadFile(`dashboard_graficos_deep_change_${y0}_${yN}.html`, html, "text/html;charset=utf-8");
  }

  function exportBundleJSON() {
    if (!activeBundle) return alert("Carregue uma série BYOC primeiro.");
    downloadFile("byoc_bundle.json", JSON.stringify(activeBundle, null, 2), "application/json");
  }

  return {
    handleFileUpload, setYear, removeFile, processUploaded, loadDrone4cmDemo,
    exportExecutiveReport, exportInteractiveDashboard, exportBundleJSON, setNarrativeFromAI,
    getBundle: () => activeBundle
  };
})();
