// 5-Slide Animated Bilingual Tutorial Gallery
window.DCI_GALLERY = (function() {
  let idx = 0;
  const slides = [
    {
      stepPt: "ETAPA 1 DE 5 • ÁREA DE INTERESSE (AOI)", stepEn: "STEP 1 OF 5 • AREA OF INTEREST (AOI)",
      titlePt: "Desenhe no Mapa Limpo ou Carregue seu Vetor", titleEn: "Draw on the Clean Map or Upload Your Vector",
      descPt: "Use a barra flutuante (Polígono, Retângulo, Quadrado ou Círculo) — o mapa trava o arrasto e o cursor vira lápis automaticamente.",
      descEn: "Use the floating drawing bar (Polygon, Rectangle, Square, or Circle) — panning locks automatically with a pencil cursor.",
      svg: `<svg viewBox="0 0 520 210" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="g1" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M 26 0 L 0 0 0 26" fill="none" stroke="#1B4063" stroke-width="0.8"/></pattern></defs><rect x="20" y="12" width="480" height="186" rx="10" fill="#0B2238" stroke="#1E4B6E" stroke-width="1.4"/><rect x="20" y="12" width="480" height="186" rx="10" fill="url(#g1)"/><polygon class="anim-poly" points="180,90 315,72 340,148 205,164" fill="#00E5C3" fill-opacity="0.18" stroke="#00E5C3" stroke-width="2.6"/><g class="anim-pencil" transform="translate(180,90)"><path d="M0,0 L16,-16 L22,-10 L6,6 Z" fill="#F59E0B" stroke="#FFFFFF" stroke-width="1.2"/></g><rect x="358" y="146" width="128" height="34" rx="6" fill="#071626" stroke="#00E5C3"/><text x="422" y="166" text-anchor="middle" fill="#00E5C3" font-size="10" font-weight="bold" font-family="monospace">AOI: 20,0 ha</text></svg>`
    },
    {
      stepPt: "ETAPA 2 DE 5 • DRONE 2–4 cm AO SATÉLITE 2 m", stepEn: "STEP 2 OF 5 • 2–4 cm DRONE TO 2 m SATELLITE",
      titlePt: "Pirâmide de Escala, RGB 3 Bandas & Streaming WMS", titleEn: "Scale Pyramid, 3-Band RGB & WMS Streaming",
      descPt: "Suporte nativo de 2 cm (drones RTK/SAMGeo) até 2,0 m (satélites HR e Super-Resolução), separando análise visual RGB de análise espectral 4+ bandas.",
      descEn: "Native support from 2 cm (RTK/SAMGeo drones) up to 2.0 m (HR satellites & SR), separating 3-band RGB from 4+ band spectral analysis.",
      svg: `<svg viewBox="0 0 520 210" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><g class="anim-float-3"><polygon points="260,185 110,145 260,110 410,145" fill="#133B5C" stroke="#38BDF8" stroke-width="1.6"/><text x="260" y="152" text-anchor="middle" fill="#BAE6FD" font-size="10.2" font-weight="bold" font-family="sans-serif">Faixa C • 0,8–2,0 m (Satélite HR / Super-Resolução)</text></g><g class="anim-float-2"><polygon points="260,140 128,104 260,72 392,104" fill="#0D4F5C" stroke="#00E5C3" stroke-width="1.6"/><text x="260" y="110" text-anchor="middle" fill="#A7F3D0" font-size="10.2" font-weight="bold" font-family="sans-serif">Faixa B • 25–80 cm (Satélite VHR + WMS RGB)</text></g><g class="anim-float-1"><polygon points="260,94 150,62 260,32 370,62" fill="#00C2A8" fill-opacity="0.28" stroke="#00E5C3" stroke-width="2"/><text x="260" y="66" text-anchor="middle" fill="#FFFFFF" font-size="10.2" font-weight="bold" font-family="sans-serif">Faixa A • 2–25 cm (Drone RTK 4 cm / SAMGeo)</text></g></svg>`
    },
    {
      stepPt: "ETAPA 3 DE 5 • MÓDULO BYOC & PROGNÓSTICO MARKOV", stepEn: "STEP 3 OF 5 • BYOC MODULE & MARKOV FORECAST",
      titlePt: "Suba Classificações Prontas (SAMGeo) por Ano", titleEn: "Upload Pre-Classified Layers (SAMGeo) by Year",
      descPt: "Na aba 2 (BYOC & Markov), envie seus GeoJSONs classificados por ano ou o pacote da workstation para gerar Matriz De→Para, métricas de paisagem e prognóstico +1/+3/+5/+10 anos.",
      descEn: "In Tab 2 (BYOC & Markov), upload your yearly classified GeoJSONs or workstation bundle to compute De→Para matrices, landscape metrics, and +1/+3/+5/+10y forecasts.",
      svg: `<svg viewBox="0 0 520 210" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><rect x="30" y="24" width="210" height="160" rx="8" fill="#0B2238" stroke="#00E5C3" stroke-width="1.4"/><text x="46" y="48" fill="#00E5C3" font-size="10.5" font-weight="bold" font-family="sans-serif">Matriz De → Para (ha)</text><rect x="46" y="64" width="52" height="32" rx="4" fill="#133B5C"/><rect x="104" y="64" width="52" height="32" rx="4" fill="#F59E0B" fill-opacity="0.55"/><rect x="162" y="64" width="52" height="32" rx="4" fill="#F59E0B" fill-opacity="0.35"/><rect x="46" y="104" width="52" height="32" rx="4" fill="#133B5C"/><rect x="104" y="104" width="52" height="32" rx="4" fill="#00C2A8" fill-opacity="0.4"/><rect x="162" y="104" width="52" height="32" rx="4" fill="#133B5C"/><rect x="268" y="24" width="222" height="160" rx="8" fill="#0B2238" stroke="#F59E0B" stroke-width="1.4"/><text x="284" y="48" fill="#FDE68A" font-size="10.5" font-weight="bold" font-family="sans-serif">Prognóstico Markov (+10 anos)</text><path d="M290,148 L340,132 L395,108 L465,78" fill="none" stroke="#00E5C3" stroke-width="3"/><path d="M290,88 L340,104 L395,124 L465,146" fill="none" stroke="#F59E0B" stroke-width="3" stroke-dasharray="5,3"/></svg>`
    },
    {
      stepPt: "ETAPA 4 DE 5 • GRAFO TEMPORAL (2 A 30 PERÍODOS)", stepEn: "STEP 4 OF 5 • TEMPORAL GRAPH (2 TO 30 PERIODS)",
      titlePt: "Rastreamento Incremental O(1) com Swipe & Play", titleEn: "O(1) Incremental Tracking with Swipe & Play",
      descPt: "Acompanhe até 30 datas (dias, semanas, meses ou anos) com cortina swipe, fila de revisão humana (QA) e status explícito Inconclusivo.",
      descEn: "Track up to 30 timestamps (days, weeks, months, or years) with swipe curtain, human QA queue, and explicit Inconclusive gating.",
      svg: `<svg viewBox="0 0 520 210" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><rect x="44" y="40" width="130" height="90" rx="8" fill="#0B2238" stroke="#38BDF8"/><text x="109" y="64" text-anchor="middle" fill="#7DD3FC" font-size="10" font-family="monospace">t₁ (Âncora)</text><rect x="200" y="40" width="130" height="90" rx="8" fill="#0B2238" stroke="#00E5C3"/><text x="265" y="64" text-anchor="middle" fill="#00E5C3" font-size="10" font-family="monospace">t₁₅ (Expansão)</text><rect x="356" y="40" width="120" height="90" rx="8" fill="#0B2238" stroke="#F59E0B"/><text x="416" y="64" text-anchor="middle" fill="#FDE68A" font-size="10" font-family="monospace">t₃₀ (Split)</text><rect x="44" y="152" width="432" height="28" rx="7" fill="#071626" stroke="#1E4B6E"/><line x1="90" y1="166" x2="430" y2="166" stroke="#1E4B6E" stroke-width="4"/><circle class="anim-sweep" cx="120" cy="166" r="7.5" fill="#00E5C3" stroke="#fff" stroke-width="2"/></svg>`
    },
    {
      stepPt: "ETAPA 5 DE 5 • COPILOTO IA NATURAL & EXPORTAÇÕES", stepEn: "STEP 5 OF 5 • NATURAL AI COPILOT & EXPORTS",
      titlePt: "Converse Naturalmente e Exporte Relatório + Dashboard", titleEn: "Chat Naturally and Export Report + Dashboard",
      descPt: "Converse com o Copiloto IA (memória de conversa + 3 estilos de tom) e exporte dois entregáveis prontos: Relatório Executivo A4 (HTML/PDF) e Dashboard Interativo de Gráficos.",
      descEn: "Chat with the AI Copilot (multi-turn memory + 3 tone presets) and export two ready deliverables: Executive A4 Report (HTML/PDF) and Interactive Chart Dashboard.",
      svg: `<svg viewBox="0 0 520 210" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><rect x="28" y="26" width="212" height="158" rx="9" fill="#0B2238" stroke="#00E5C3"/><text x="44" y="50" fill="#00E5C3" font-size="10.5" font-weight="bold" font-family="sans-serif">Copiloto IA Conversacional</text><text x="44" y="76" fill="#E2EEF7" font-size="9.5" font-family="sans-serif">• Memória de conversa (multi-turn)</text><text x="44" y="96" fill="#E2EEF7" font-size="9.5" font-family="sans-serif">• Tom técnico, laudo ou executivo</text><text x="44" y="116" fill="#FDE68A" font-size="9.5" font-family="sans-serif">• Lê matriz real + Markov</text><g class="anim-float-1"><rect x="272" y="34" width="218" height="44" rx="7" fill="#0F2D4A" stroke="#00E5C3"/><text x="288" y="60" fill="#fff" font-size="10.5" font-weight="bold" font-family="sans-serif">📄 Relatório Executivo (HTML/PDF)</text></g><g class="anim-float-2"><rect x="272" y="92" width="218" height="44" rx="7" fill="#0F2D4A" stroke="#F59E0B"/><text x="288" y="118" fill="#fff" font-size="10.5" font-weight="bold" font-family="sans-serif">📊 Dashboard de Gráficos (HTML)</text></g><rect x="272" y="148" width="218" height="32" rx="6" fill="#00C2A8"/><text x="381" y="168" text-anchor="middle" fill="#061320" font-size="10" font-weight="bold" font-family="sans-serif">PRONTO PARA CLIENTE &amp; LAUDO</text></svg>`
    }
  ];
  function render() {
    const lang = window.DCI_I18N ? window.DCI_I18N.lang : "pt";
    const s = slides[idx];
    const stage = document.getElementById("galleryVisualSlot");
    if (!stage) return;
    stage.innerHTML = `<div class="slide-visual">${s.svg}</div>`;
    document.getElementById("galleryKicker").textContent = lang === "pt" ? s.stepPt : s.stepEn;
    document.getElementById("galleryTitle").textContent = lang === "pt" ? s.titlePt : s.titleEn;
    document.getElementById("galleryDesc").textContent = lang === "pt" ? s.descPt : s.descEn;
    document.getElementById("galleryDots").innerHTML = slides.map((_, i) => `<button class="dot ${i===idx?'active':''}" onclick="window.DCI_GALLERY.go(${i})"></button>`).join("");
    const t = window.DCI_I18N.dict[lang];
    document.getElementById("galleryNextBtn").textContent = idx === slides.length - 1 ? t.galFinish : t.galNext;
  }
  function step(d) { idx = (idx + d + slides.length) % slides.length; render(); }
  function nextOrFinish() { if (idx === slides.length - 1) { window.closeModal("welcomeModal"); idx = 0; } else { idx++; render(); } }
  function go(i) { idx = i; render(); }
  function open() { idx = 0; render(); window.openModal("welcomeModal"); }
  document.addEventListener("keydown", e => {
    const m = document.getElementById("welcomeModal");
    if (!m || !m.classList.contains("open")) return;
    if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1); else if (e.key === "Escape") window.closeModal("welcomeModal");
  });
  return { render, step, nextOrFinish, go, open };
})();
