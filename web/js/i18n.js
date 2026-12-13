// Bilingual PT-BR / EN dictionary (synchronized across UI and Animated Gallery Tutorial)
window.DCI_I18N = {
  lang: "pt",
  dict: {
    pt: {
      subtitle: "Inteligência GeoAI Multitemporal • 5 cm–2,0 m • Até 30 Períodos",
      methodology: "Metodologia",
      tutorial: "Tutorial Guiado",
      tabSetup: "1. Dados & Modelos",
      tabDash: "2. Painel, QA & Saídas",
      tabAI: "3. Agente IA (BYOK)",
      runBtn: "Executar Análise Multitemporal",
      drawPoly: "Polígono", drawRect: "Retângulo", drawSq: "Quadrado", drawCirc: "Círculo", drawClear: "Limpar",
      galSub: "Guia Interativo Rápido • Use as setas ← →",
      galSkip: "Pular",
      galNext: "Próxima Etapa →",
      galFinish: "Começar no Mapa Limpo ✓"
    },
    en: {
      subtitle: "Multi-Temporal GeoAI Intelligence • 5 cm–2.0 m • Up to 30 Periods",
      methodology: "Methodology",
      tutorial: "Guided Tour",
      tabSetup: "1. Data & Models",
      tabDash: "2. Dashboard, QA & Export",
      tabAI: "3. AI Agent (BYOK)",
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
    const label = this.lang === "pt" ? "EN" : "PT-BR";
    const btn1 = document.getElementById("langToggleBtn");
    const btn2 = document.getElementById("galleryLangBtn");
    if (btn1) btn1.textContent = label;
    if (btn2) btn2.textContent = this.lang === "pt" ? "🌐 English" : "🌐 Português";
    if (window.DCI_GALLERY) window.DCI_GALLERY.render();
  },
  toggle() {
    this.lang = this.lang === "pt" ? "en" : "pt";
    this.apply();
  }
};