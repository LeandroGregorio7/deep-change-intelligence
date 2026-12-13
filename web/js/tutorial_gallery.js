// 5-Slide Animated Bilingual Tutorial Gallery with Arrow Navigation & Keyboard Controls
window.DCI_GALLERY = (function() {
  let idx = 0;

  const slides = [
    {
      stepPt: "ETAPA 1 DE 5 • ÁREA DE INTERESSE (AOI)",
      stepEn: "STEP 1 OF 5 • AREA OF INTEREST (AOI)",
      titlePt: "Desenhe no Mapa Limpo ou Carregue seu Vetor",
      titleEn: "Draw on the Clean Map or Upload Your Vector",
      descPt: "Use a barra flutuante (Polígono, Retângulo, Quadrado ou Círculo) — o mapa trava o arrasto e o cursor vira lápis automaticamente. Você também pode importar arquivos GeoJSON.",
      descEn: "Use the floating drawing bar (Polygon, Rectangle, Square, or Circle) — panning locks automatically with a pencil cursor. You can also import GeoJSON files.",
      svg: `<svg viewBox="0 0 520 210" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs><pattern id="g1" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M 26 0 L 0 0 0 26" fill="none" stroke="#1B4063" stroke-width="0.8"/></pattern></defs>
        <rect x="20" y="12" width="480" height="186" rx="10" fill="#0B2238" stroke="#1E4B6E" stroke-width="1.4"/>
        <rect x="20" y="12" width="480" height="186" rx="10" fill="url(#g1)"/>
        <rect x="40" y="24" width="218" height="28" rx="6" fill="#071626" stroke="#00E5C3" stroke-width="1"/>
        <rect x="46" y="29" width="54" height="18" rx="4" fill="#00C2A8"/>
        <text x="73" y="41" text-anchor="middle" fill="#061320" font-size="9.5" font-weight="bold" font-family="sans-serif">Polígono</text>
        <text x="130" y="41" text-anchor="middle" fill="#9FB9CC" font-size="9.5" font-family="sans-serif">Retâng.</text>
        <text x="180" y="41" text-anchor="middle" fill="#9FB9CC" font-size="9.5" font-family="sans-serif">Quadr.</text>
        <text x="228" y="41" text-anchor="middle" fill="#9FB9CC" font-size="9.5" font-family="sans-serif">Círculo</text>
        <polygon class="anim-poly" points="180,90 315,72 340,148 205,164" fill="#00E5C3" fill-opacity="0.18" stroke="#00E5C3" stroke-width="2.6" stroke-linejoin="round"/>
        <circle cx="180" cy="90" r="4" fill="#F59E0B"/>
        <circle cx="315" cy="72" r="4" fill="#F59E0B"/>
        <circle cx="340" cy="148" r="4" fill="#F59E0B"/>
        <circle cx="205" cy="164" r="4" fill="#F59E0B"/>
        <g class="anim-pencil" transform="translate(180,90)">
          <path d="M0,0 L16,-16 L22,-10 L6,6 Z" fill="#F59E0B" stroke="#FFFFFF" stroke-width="1.2"/>
          <polygon points="0,0 6,6 -3,9" fill="#FFFFFF"/>
        </g>
        <rect x="364" y="148" width="122" height="34" rx="6" fill="#071626" stroke="#00E5C3" stroke-width="1"/>
        <text x="425" y="163" text-anchor="middle" fill="#00E5C3" font-size="9.5" font-weight="bold" font-family="monospace">AOI: 18,4 ha</text>
        <text x="425" y="175" text-anchor="middle" fill="#9FB9CC" font-size="8.5" font-family="sans-serif">Pan travado • UTM</text>
      </svg>`
    },
    {
      stepPt: "ETAPA 2 DE 5 • PIRÂMIDE 5 cm–2,0 m & RGB/WMS",
      stepEn: "STEP 2 OF 5 • 5 cm–2.0 m PYRAMID & RGB/WMS",
      titlePt: "Do Drone RGB (5 cm) ao Satélite & Streaming WMS",
      titleEn: "From 5 cm RGB Drones to Satellites & WMS Streaming",
      descPt: "O motor adapta tiles, overlap e UMM automaticamente de 5 cm a 2,0 m. Imagens RGB de 3 bandas e camadas WMS/XYZ rodam nativamente sem exigir bandas espectrais.",
      descEn: "The engine auto-tunes tile size, overlap, and MMU from 5 cm to 2.0 m. 3-band RGB imagery and live WMS/XYZ streams run natively without requiring spectral bands.",
      svg: `<svg viewBox="0 0 520 210" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <g class="anim-float-3">
          <polygon points="260,185 110,145 260,110 410,145" fill="#133B5C" stroke="#38BDF8" stroke-width="1.6"/>
          <text x="260" y="152" text-anchor="middle" fill="#BAE6FD" font-size="10.5" font-weight="bold" font-family="sans-serif">Faixa C • 0,8–2,0 m (Satélite HR / Super-Resolução + Flag SR)</text>
        </g>
        <g class="anim-float-2">
          <polygon points="260,140 128,104 260,72 392,104" fill="#0D4F5C" stroke="#00E5C3" stroke-width="1.6"/>
          <text x="260" y="110" text-anchor="middle" fill="#A7F3D0" font-size="10.5" font-weight="bold" font-family="sans-serif">Faixa B • 25–80 cm (Satélite VHR + Streaming WMS/XYZ RGB)</text>
        </g>
        <g class="anim-float-1">
          <polygon points="260,94 150,62 260,32 370,62" fill="#00C2A8" fill-opacity="0.28" stroke="#00E5C3" stroke-width="2"/>
          <text x="260" y="66" text-anchor="middle" fill="#FFFFFF" font-size="10.5" font-weight="bold" font-family="sans-serif">Faixa A • 5–25 cm (Drone / Ortofoto RGB 3 Bandas)</text>
        </g>
        <circle cx="445" cy="46" r="5" fill="#F59E0B"/>
        <circle class="anim-pulse" cx="445" cy="46" r="14" fill="none" stroke="#F59E0B" stroke-width="1.8"/>
        <text x="445" y="72" text-anchor="middle" fill="#FDE68A" font-size="9.5" font-weight="bold" font-family="monospace">RGB + 4+B</text>
      </svg>`
    },
    {
      stepPt: "ETAPA 3 DE 5 • MOTOR HÍBRIDO DE MODELOS",
      stepEn: "STEP 3 OF 5 • HYBRID MODEL ENGINE",
      titlePt: "Bibliotecas Prontas (COCO/DOTA) + SAM 2 + Modelo Próprio",
      titleEn: "Pretrained Libraries (COCO/DOTA) + SAM 2 + BYOM",
      descPt: "Escolha detectores com classes prontas (COCO/LVIS, DOTA/xView, GroundingDINO/YOLO-World) com refino geométrico via SAM 2 — ou conecte seus próprios pesos ONNX/PyTorch.",
      descEn: "Pick ready-to-use class libraries (COCO/LVIS, DOTA/xView, GroundingDINO/YOLO-World) refined by SAM 2 — or plug in your own ONNX/PyTorch weights.",
      svg: `<svg viewBox="0 0 520 210" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <rect x="28" y="18" width="220" height="174" rx="9" fill="#0B2238" stroke="#1E4B6E" stroke-width="1.4"/>
        <polygon points="82,76 154,68 176,122 142,146 74,132" fill="#F59E0B" fill-opacity="0.28" stroke="#00E5C3" stroke-width="2.4"/>
        <rect x="68" y="60" width="116" height="94" rx="3" fill="none" stroke="#F59E0B" stroke-width="1.5" stroke-dasharray="5,4"/>
        <rect x="68" y="42" width="112" height="18" rx="3" fill="#F59E0B"/>
        <text x="124" y="54" text-anchor="middle" fill="#061320" font-size="9.2" font-weight="bold" font-family="monospace">Edificação 0.94</text>
        <rect class="anim-scan" x="120" y="20" width="18" height="170" fill="#00E5C3" fill-opacity="0.16"/>
        <rect x="272" y="24" width="222" height="46" rx="7" fill="#0F2D4A" stroke="#00E5C3" stroke-width="1.4"/>
        <text x="286" y="43" fill="#00E5C3" font-size="10.5" font-weight="bold" font-family="sans-serif">Rota A • Bibliotecas + SAM 2</text>
        <text x="286" y="58" fill="#CBD5E1" font-size="9.3" font-family="sans-serif">COCO, DOTA, GroundingDINO + contorno exato</text>
        <rect x="272" y="82" width="222" height="46" rx="7" fill="#0F2D4A" stroke="#38BDF8" stroke-width="1.2"/>
        <text x="286" y="101" fill="#7DD3FC" font-size="10.5" font-weight="bold" font-family="sans-serif">Rota B • Pacotes Temáticos</text>
        <text x="286" y="116" fill="#CBD5E1" font-size="9.3" font-family="sans-serif">Ambiental, Urbano e Infraestrutura calibrados</text>
        <rect x="272" y="140" width="222" height="46" rx="7" fill="#0F2D4A" stroke="#F59E0B" stroke-width="1.2"/>
        <text x="286" y="159" fill="#FDE68A" font-size="10.5" font-weight="bold" font-family="sans-serif">Rota C • BYOM (ONNX/PyTorch)</text>
        <text x="286" y="174" fill="#CBD5E1" font-size="9.3" font-family="sans-serif">Seus pesos via model_manifest.json</text>
      </svg>`
    },
    {
      stepPt: "ETAPA 4 DE 5 • GRAFO TEMPORAL (2 A 30 PERÍODOS)",
      stepEn: "STEP 4 OF 5 • TEMPORAL GRAPH (2 TO 30 PERIODS)",
      titlePt: "Acompanhe Evoluções em Até 30 Datas com Swipe & Play",
      titleEn: "Track Evolution Across Up to 30 Dates with Swipe & Play",
      descPt: "Cada objeto recebe um ID persistente (OBJ-0001) rastreado em O(1) ao longo de dias, semanas, meses ou anos — detectando surgimento, expansão, split/merge e taxa por Δt.",
      descEn: "Every object gets a persistent ID (OBJ-0001) tracked in O(1) across days, weeks, months, or years — capturing new builds, expansions, split/merge, and Δt rates.",
      svg: `<svg viewBox="0 0 520 210" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <rect x="34" y="28" width="124" height="108" rx="8" fill="#0B2238" stroke="#38BDF8" stroke-width="1.3"/>
        <text x="96" y="48" text-anchor="middle" fill="#7DD3FC" font-size="10" font-weight="bold" font-family="monospace">t₁ (Início)</text>
        <rect x="70" y="72" width="52" height="40" rx="4" fill="#38BDF8" fill-opacity="0.32" stroke="#38BDF8" stroke-width="1.6"/>
        <text x="96" y="96" text-anchor="middle" fill="#fff" font-size="9" font-family="monospace">OBJ-01</text>
        <line x1="158" y1="82" x2="194" y2="82" stroke="#00E5C3" stroke-width="2" stroke-dasharray="4,3"/>
        <rect x="198" y="28" width="144" height="108" rx="8" fill="#0B2238" stroke="#00E5C3" stroke-width="1.8"/>
        <text x="270" y="48" text-anchor="middle" fill="#00E5C3" font-size="10" font-weight="bold" font-family="monospace">t₁₅ (Expansão Δt)</text>
        <g class="anim-grow">
          <rect x="228" y="64" width="84" height="56" rx="5" fill="#F59E0B" fill-opacity="0.32" stroke="#F59E0B" stroke-width="2"/>
          <text x="270" y="96" text-anchor="middle" fill="#FEF3C7" font-size="9.5" font-weight="bold" font-family="monospace">+62% área</text>
        </g>
        <line x1="342" y1="82" x2="378" y2="82" stroke="#00E5C3" stroke-width="2" stroke-dasharray="4,3"/>
        <rect x="382" y="28" width="108" height="108" rx="8" fill="#0B2238" stroke="#F59E0B" stroke-width="1.3"/>
        <text x="436" y="48" text-anchor="middle" fill="#FDE68A" font-size="10" font-weight="bold" font-family="monospace">t₃₀ (Split)</text>
        <rect x="398" y="66" width="32" height="48" rx="4" fill="#A855F7" fill-opacity="0.35" stroke="#C084FC" stroke-width="1.5"/>
        <rect x="442" y="66" width="32" height="48" rx="4" fill="#EF4444" fill-opacity="0.35" stroke="#FCA5A5" stroke-width="1.5"/>
        <rect x="44" y="158" width="432" height="28" rx="7" fill="#071626" stroke="#1E4B6E" stroke-width="1.2"/>
        <text x="64" y="176" fill="#00E5C3" font-size="10" font-weight="bold" font-family="monospace">▶ t₁</text>
        <line x1="104" y1="172" x2="410" y2="172" stroke="#1E4B6E" stroke-width="4" stroke-linecap="round"/>
        <circle class="anim-sweep" cx="140" cy="172" r="7.5" fill="#00E5C3" stroke="#FFFFFF" stroke-width="2"/>
        <text x="444" y="176" text-anchor="middle" fill="#9FB9CC" font-size="10" font-family="monospace">t₃₀</text>
      </svg>`
    },
    {
      stepPt: "ETAPA 5 DE 5 • AGENTE IA (BYOK), QA & EXPORTAÇÃO",
      stepEn: "STEP 5 OF 5 • AI AGENT (BYOK), QA & EXPORTS",
      titlePt: "Valide na Fila QA, Converse com o Agente IA e Exporte",
      titleEn: "Review in the QA Queue, Chat with AI Agent & Export",
      descPt: "Aprove ou marque eventos como Inconclusivo na fila QA, converse com o Agente IA Copiloto (Gemini/Groq Free ou offline) e baixe relatórios HTML/PDF, GeoJSON, CSV e audit_log.json.",
      descEn: "Approve or flag Inconclusive events in the QA queue, chat with the AI Copilot (Gemini/Groq Free or offline), and download HTML/PDF reports, GeoJSON, CSV, and audit_log.json.",
      svg: `<svg viewBox="0 0 520 210" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <rect x="26" y="24" width="212" height="162" rx="9" fill="#0B2238" stroke="#00E5C3" stroke-width="1.4"/>
        <text x="42" y="46" fill="#00E5C3" font-size="10.5" font-weight="bold" font-family="sans-serif">Agente IA Copiloto (BYOK)</text>
        <rect x="40" y="58" width="184" height="44" rx="6" fill="#133B5C"/>
        <text x="50" y="75" fill="#E2EEF7" font-size="9.2" font-family="sans-serif">"Qual período teve maior</text>
        <text x="50" y="90" fill="#E2EEF7" font-size="9.2" font-family="sans-serif">taxa de expansão (m²/mês)?"</text>
        <rect x="40" y="112" width="184" height="58" rx="6" fill="#071626" stroke="#00E5C3" stroke-width="1"/>
        <text x="50" y="129" fill="#00E5C3" font-size="9.2" font-weight="bold" font-family="monospace">Leitura 100% Auditada:</text>
        <text x="50" y="144" fill="#CBD5E1" font-size="9" font-family="sans-serif">Pico em t₁₅ (+220 m²/mês)</text>
        <text x="50" y="158" fill="#FDE68A" font-size="9" font-family="sans-serif">QA: 10 aprov. • 2 inconcl.</text>
        <line x1="238" y1="105" x2="274" y2="105" stroke="#F59E0B" stroke-width="2.2"/>
        <g class="anim-float-1">
          <rect x="278" y="26" width="214" height="34" rx="6" fill="#0F2D4A" stroke="#00E5C3" stroke-width="1.3"/>
          <text x="294" y="47" fill="#FFFFFF" font-size="10.2" font-weight="bold" font-family="sans-serif">📄 Relatório PDF &amp; HTML Executivo</text>
        </g>
        <g class="anim-float-2">
          <rect x="278" y="70" width="214" height="34" rx="6" fill="#0F2D4A" stroke="#38BDF8" stroke-width="1.3"/>
          <text x="294" y="91" fill="#FFFFFF" font-size="10.2" font-weight="bold" font-family="sans-serif">🗺️ GeoJSON / GPKG &amp; CSV (BI)</text>
        </g>
        <g class="anim-float-3">
          <rect x="278" y="114" width="214" height="34" rx="6" fill="#0F2D4A" stroke="#F59E0B" stroke-width="1.3"/>
          <text x="294" y="135" fill="#FFFFFF" font-size="10.2" font-weight="bold" font-family="sans-serif">🔐 Trilha audit_log.json + QA</text>
        </g>
        <rect x="278" y="158" width="214" height="28" rx="6" fill="#00C2A8"/>
        <text x="385" y="176" text-anchor="middle" fill="#061320" font-size="10.2" font-weight="bold" font-family="sans-serif">100% GRATUITO NO GITHUB PAGES</text>
      </svg>`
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

    const dotsEl = document.getElementById("galleryDots");
    dotsEl.innerHTML = slides.map((_, i) =>
      `<button class="dot ${i === idx ? "active" : ""}" onclick="window.DCI_GALLERY.go(${i})" aria-label="Slide ${i + 1}"></button>`
    ).join("");

    const nextBtn = document.getElementById("galleryNextBtn");
    const t = window.DCI_I18N.dict[lang];
    nextBtn.textContent = (idx === slides.length - 1) ? t.galFinish : t.galNext;
  }

  function step(delta) {
    idx = (idx + delta + slides.length) % slides.length;
    render();
  }

  function nextOrFinish() {
    if (idx === slides.length - 1) {
      window.closeModal("welcomeModal");
      idx = 0;
    } else {
      idx++;
      render();
    }
  }

  function go(i) { idx = i; render(); }

  function open() {
    idx = 0;
    render();
    window.openModal("welcomeModal");
  }

  document.addEventListener("keydown", e => {
    const modal = document.getElementById("welcomeModal");
    if (!modal || !modal.classList.contains("open")) return;
    if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "Escape") window.closeModal("welcomeModal");
  });

  return { render, step, nextOrFinish, go, open };
})();