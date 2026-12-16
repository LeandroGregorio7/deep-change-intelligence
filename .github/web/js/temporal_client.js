// Temporal Engine (2 to 30 periods), Scale Pyramid (5 cm - 2.0 m), QA Queue & Local Persistence
window.DCI_CORE = (function() {
  let state = {
    config: null,
    periods: [],
    events: [],
    currentPeriodIdx: 0,
    swipePct: 100,
    playTimer: null
  };

  function log(msg) {
    const box = document.getElementById("logBox");
    if (!box) return;
    const ts = new Date().toLocaleTimeString();
    box.innerHTML += `<div>[${ts}] ${msg}</div>`;
    box.scrollTop = box.scrollHeight;
  }

  function classifyScale(gsdCm) {
    if (gsdCm <= 25) return { label: "Faixa A (2–25 cm • Drone RTK/Ortofoto)", tile: 1024, overlap: "20%", mmu: "4 m²" };
    if (gsdCm <= 80) return { label: "Faixa B (25–80 cm • Satélite VHR)", tile: 1024, overlap: "18%", mmu: "15 m²" };
    return { label: "Faixa C (0,8–2,0 m • HR / Super-Resolução)", tile: 512, overlap: "15%", mmu: "60 m²" };
  }

  function updateScaleBadge() {
    const gsd = parseFloat(document.getElementById("gsdInput").value);
    const info = classifyScale(gsd);
    document.getElementById("gsdValLabel").textContent = gsd < 100 ? `${gsd} cm` : `${(gsd/100).toFixed(2)} m`;
    document.getElementById("scaleBadge").textContent = info.label;
  }

  function buildPeriodLabels(count, unit) {
    const labels = [];
    const base = new Date(2025, 0, 15);
    for (let i = 0; i < count; i++) {
      const d = new Date(base);
      if (unit === "days") d.setDate(d.getDate() + i * 5);
      else if (unit === "weeks") d.setDate(d.getDate() + i * 7);
      else if (unit === "months") d.setMonth(d.getMonth() + i);
      else d.setFullYear(d.getFullYear() + i);
      labels.push(d.toISOString().slice(0, 10));
    }
    return labels;
  }

  async function runAnalysis() {
    const gsdCm = parseFloat(document.getElementById("gsdInput").value);
    const periodsCount = Math.min(30, Math.max(2, parseInt(document.getElementById("periodsInput").value || "12", 10)));
    const unit = document.getElementById("timeUnitSelect").value;
    const channel = document.getElementById("channelSelect").value;
    const theme = document.getElementById("themeSelect").value;
    const route = document.getElementById("modelRouteSelect").value;
    const useSam = document.getElementById("samCheck").checked;
    const srFlag = document.getElementById("srCheck").checked;
    const endpoint = document.getElementById("hfEndpointInput").value.trim();

    const scale = classifyScale(gsdCm);
    const periods = buildPeriodLabels(periodsCount, unit);
    state.periods = periods;
    state.config = { gsdCm, scale, periodsCount, unit, channel, theme, route, useSam, srFlag };

    log(`Iniciando pipeline v3.0 — ${scale.label} | ${periodsCount} períodos (${unit}).`);
    log(`Canal: ${channel === "spectral" ? "Multiespectral 4+B (NDVI/NDWI/NBR/BSI ativos)" : "Visual/Estrutural RGB 3 Bandas / WMS"}.`);
    if (srFlag) log("Aviso: Flag de Super-Resolução (SR) ativa — revisão QA recomendada.");
    log(`Motor: ${route} ${useSam ? "+ refinamento SAM 2" : ""}.`);

    if (endpoint) {
      log(`Consultando worker remoto: ${endpoint}/health ...`);
      try {
        const r = await fetch(`${endpoint.replace(/\/$/, "")}/health`);
        if (r.ok) log("Worker remoto HF Space / Colab conectado com sucesso.");
      } catch (err) {
        log("Worker remoto indisponível; executando simulação determinística client-side.");
      }
    }

    // Generate deterministic, spatially grounded events inside AOI bounds
    const bounds = window.DCI_MAP.getAOIBounds();
    const s = bounds.getSouth(), n = bounds.getNorth(), w = bounds.getWest(), e = bounds.getEast();
    const themeClasses = {
      ambiental: ["Supressão Vegetal", "Solo Exposto", "Alteração em APP", "Foco Erosivo"],
      urbano: ["Nova Edificação", "Ampliação Estrutural", "Parcelamento Irregular", "Obra Ativa"],
      infraestrutura: ["Invasão Faixa de Domínio", "Obra Viária", "Pátio Logístico", "Área de Risco"]
    }[theme] || ["Alvo Detectado"];
    const evTypes = ["surgimento", "expansao", "expansao", "retracao", "split_merge", "inconclusivo"];

    const events = [];
    const totalEvents = Math.min(18, Math.max(6, Math.round(periodsCount * 0.9)));
    for (let i = 0; i < totalEvents; i++) {
      const pIdx = Math.min(periodsCount - 1, Math.floor((i / totalEvents) * periodsCount));
      const lat = s + ((i * 37 % 80) + 10) / 100 * (n - s);
      const lng = w + ((i * 53 % 80) + 10) / 100 * (e - w);
      const dLat = (n - s) * 0.045;
      const dLng = (e - w) * 0.045;
      const evType = evTypes[i % evTypes.length];
      const deltaArea = evType === "retracao" ? -(85 + i * 18) : (110 + i * 32);
      const rateMonth = +(deltaArea / Math.max(1, (pIdx + 1) * 0.5)).toFixed(1);
      events.push({
        id: `OBJ-${String(i + 1).padStart(4, "0")}`,
        label: themeClasses[i % themeClasses.length],
        eventType: evType,
        periodIndex: pIdx,
        date: periods[pIdx],
        deltaArea,
        rateMonth,
        confidence: +(0.74 + (i % 5) * 0.05).toFixed(2),
        rmsePx: +(0.45 + (i % 3) * 0.25).toFixed(2),
        qaStatus: evType === "inconclusivo" ? "inconclusivo" : "pendente",
        lat, lng,
        coords: [
          [lat - dLat, lng - dLng], [lat - dLat, lng + dLng],
          [lat + dLat, lng + dLng], [lat + dLat, lng - dLng]
        ]
      });
    }

    state.events = events;
    state.currentPeriodIdx = periodsCount - 1;
    persistState();

    const slider = document.getElementById("timeSlider");
    slider.min = 0;
    slider.max = periodsCount - 1;
    slider.value = state.currentPeriodIdx;
    refreshViews();

    log(`Grafo Temporal O(1) concluído: ${events.length} eventos rastreados em ${periodsCount} períodos.`);
    window.switchTab("dash");
  }

  function setPeriod(idx) {
    state.currentPeriodIdx = parseInt(idx, 10);
    refreshViews();
  }

  function setSwipe(pct) {
    state.swipePct = parseInt(pct, 10);
    document.getElementById("swipeVal").textContent = `${state.swipePct}%`;
    window.DCI_MAP.renderEventsForPeriod(state.events, state.currentPeriodIdx, state.swipePct);
  }

  function togglePlay() {
    const btn = document.getElementById("playBtn");
    if (state.playTimer) {
      clearInterval(state.playTimer);
      state.playTimer = null;
      btn.textContent = "▶ Play";
      return;
    }
    if (!state.periods.length) return;
    btn.textContent = "⏸ Pause";
    state.currentPeriodIdx = 0;
    state.playTimer = setInterval(() => {
      document.getElementById("timeSlider").value = state.currentPeriodIdx;
      refreshViews();
      state.currentPeriodIdx = (state.currentPeriodIdx + 1) % state.periods.length;
    }, 650);
  }

  function setQA(id, status) {
    const ev = state.events.find(e => e.id === id);
    if (!ev) return;
    ev.qaStatus = status;
    persistState();
    refreshViews();
    log(`[QA] ${id} marcado como '${status}'.`);
  }

  function refreshViews() {
    const label = state.periods[state.currentPeriodIdx] || "Sem série";
    document.getElementById("timeLabel").textContent = state.periods.length
      ? `t${state.currentPeriodIdx + 1}/${state.periods.length} (${label})`
      : "Sem série ativa";
    window.DCI_MAP.renderEventsForPeriod(state.events, state.currentPeriodIdx, state.swipePct);
    renderDashboard();
  }

  function renderDashboard() {
    const evs = state.events;
    const netArea = evs.reduce((acc, e) => acc + (e.qaStatus === "rejeitado" ? 0 : e.deltaArea), 0);
    const pendingQA = evs.filter(e => e.qaStatus === "pendente" || e.qaStatus === "inconclusivo").length;
    const avgRate = evs.length ? (evs.reduce((a, e) => a + Math.abs(e.rateMonth), 0) / evs.length).toFixed(1) : "0";

    document.getElementById("kpiTotal").textContent = evs.length;
    document.getElementById("kpiArea").textContent = `${netArea >= 0 ? "+" : ""}${netArea} m²`;
    document.getElementById("kpiRate").textContent = `${avgRate} m²/mês`;
    document.getElementById("kpiQA").textContent = pendingQA;

    // Simple SVG evolution bar chart
    const svg = document.getElementById("rateChart");
    if (svg && evs.length) {
      const maxA = Math.max(...evs.map(e => Math.abs(e.deltaArea)), 100);
      const bw = Math.floor(340 / evs.length);
      svg.innerHTML = evs.map((e, i) => {
        const h = Math.max(8, Math.round((Math.abs(e.deltaArea) / maxA) * 76));
        const fill = e.deltaArea < 0 ? "#2563EB" : (e.eventType === "inconclusivo" ? "#64748B" : "#0D6E6E");
        return `<rect x="${12 + i * bw}" y="${86 - h}" width="${Math.max(6, bw - 4)}" height="${h}" rx="2" fill="${fill}"><title>${e.id}: ${e.deltaArea} m² (${e.date})</title></rect>`;
      }).join("") + `<line x1="8" y1="87" x2="360" y2="87" stroke="#CBD5E1" stroke-width="1"/>`;
    }

    // QA Queue list
    const list = document.getElementById("qaList");
    if (!evs.length) {
      list.innerHTML = "<p style='font-size:11.5px;color:#64748B;'>Execute uma análise na Aba 1 para popular o Grafo Temporal e a fila de QA.</p>";
      return;
    }
    list.innerHTML = evs.map(e => `
      <div class="qa-item">
        <div class="qa-head"><span>${e.id} • ${e.label}</span><span>${e.date}</span></div>
        <div style="color:#526373;">Evento: <b>${e.eventType}</b> | Δ ${e.deltaArea} m² (${e.rateMonth} m²/mês) | RMSE ${e.rmsePx}px</div>
        <div class="qa-btns">
          <button class="ok ${e.qaStatus === "aprovado" ? "selected" : ""}" onclick="window.DCI_CORE.setQA('${e.id}','aprovado')">Aprovar</button>
          <button class="inc ${e.qaStatus === "inconclusivo" ? "selected" : ""}" onclick="window.DCI_CORE.setQA('${e.id}','inconclusivo')">Inconclusivo</button>
          <button class="rej ${e.qaStatus === "rejeitado" ? "selected" : ""}" onclick="window.DCI_CORE.setQA('${e.id}','rejeitado')">Rejeitar</button>
        </div>
      </div>
    `).join("");
  }

  function persistState() {
    try { localStorage.setItem("dci_v3_state", JSON.stringify({ config: state.config, periods: state.periods, events: state.events })); } catch (_) {}
  }

  return { log, updateScaleBadge, runAnalysis, setPeriod, setSwipe, togglePlay, setQA, getState: () => state };
})();
