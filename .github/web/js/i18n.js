// Bilingual PT-BR / EN dictionary
window.DCI_I18N = {
  lang: "pt",
  dict: {
    pt: {
      subtitle: "Inteligência GeoAI Multitemporal • 2 cm–2,0 m • BYOC & Prognóstico",
      methodology: "Metodologia",
      tutorial: "Tutorial Guiado",
      tabSetup: "1. Imagens",
      tabByoc: "2. BYOC & Markov",
      tabDash: "3. QA & Saídas",
      tabAI: "4. Copiloto IA",
      runBtn: "Executar Análise Multitemporal",
      drawPoly: "Polígono", drawRect: "Retângulo", drawSq: "Quadrado", drawCirc: "Círculo", drawClear: "Limpar",
      galSub: "Guia Interativo Rápido • Use as setas ← →",
      galSkip: "Pular",
      galNext: "Próxima Etapa →",
      galFinish: "Começar no Mapa Limpo ✓"
    },
    en: {
      subtitle: "Multi-Temporal GeoAI Intelligence • 2 cm–2.0 m • BYOC & Forecast",
      methodology: "Methodology",
      tutorial: "Guided Tour",
      tabSetup: "1. Imagery",
      tabByoc: "2. BYOC & Markov",
      tabDash: "3. QA & Export",
      tabAI: "4. AI Copilot",
      runBtn: "Run Multi-Temporal Analysis",
      drawPoly: "Polygon", drawRect: "Rectangle", drawSq: "Square", drawCirc: "Circle", drawClear: "Clear",
      galSub: "Interactive Quick Tour • Use arrows ← →",
      galSkip: "Skip",
      galNext: "Next Step →",
      galFinish: "Start on Clean Map ✓"
    }
  },
  apply() {
    const t = this.dict[this.lang];
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const k = el.getAttribute("data-i18n");
      if (t[k]) el.textContent = t[k];
    });
    const btn1 = document.getElementById("langToggleBtn");
    const btn2 = document.getElementById("galleryLangBtn");
    if (btn1) btn1.textContent = this.lang === "pt" ? "EN" : "PT-BR";
    if (btn2) btn2.textContent = this.lang === "pt" ? "🌐 English" : "🌐 Português";
    if (window.DCI_GALLERY) window.DCI_GALLERY.render();
  },
  toggle() {
    this.lang = this.lang === "pt" ? "en" : "pt";
    this.apply();
  }
};
