// Bilingual PT-BR / EN dictionary
window.DCI_I18N = {
  lang: "pt",
  dict: {
    pt: {
      subtitle: "Piloto Gratuito GitHub • 5 cm–2,0 m • Até 30 Períodos",
      methodology: "Metodologia",
      tutorial: "Tutorial",
      tabSetup: "1. Dados & Modelos",
      tabDash: "2. Painel, QA & Saídas",
      tabAI: "3. Agente IA (BYOK)",
      runBtn: "Executar Análise Multitemporal",
      welcomeTitle: "Bem-vindo ao Deep Change Intelligence v3.0",
      welcomeDesc: "Plataforma GeoAI multitemporal pronta para GitHub Pages (R$ 0/mês). Comece desenhando uma AOI no mapa limpo à esquerda (ou carregue GeoJSON/KML), selecione a faixa de resolução (5 cm–2,0 m), o motor de modelos e clique em Executar.",
      welcomeStart: "Começar no Mapa Limpo",
      drawPoly: "Polígono", drawRect: "Retângulo", drawSq: "Quadrado", drawCirc: "Círculo", drawClear: "Limpar"
    },
    en: {
      subtitle: "Free GitHub Pilot • 5 cm–2.0 m • Up to 30 Periods",
      methodology: "Methodology",
      tutorial: "Tutorial",
      tabSetup: "1. Data & Models",
      tabDash: "2. Dashboard, QA & Export",
      tabAI: "3. AI Agent (BYOK)",
      runBtn: "Run Multi-Temporal Analysis",
      welcomeTitle: "Welcome to Deep Change Intelligence v3.0",
      welcomeDesc: "Multi-temporal GeoAI platform built for GitHub Pages ($0/mo). Draw an AOI on the clean map on the left (or upload GeoJSON/KML), choose resolution (5 cm–2.0 m), model route, and click Run.",
      welcomeStart: "Start on Clean Map",
      drawPoly: "Polygon", drawRect: "Rectangle", drawSq: "Square", drawCirc: "Circle", drawClear: "Clear"
    }
  },
  apply() {
    const t = this.dict[this.lang];
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const k = el.getAttribute("data-i18n");
      if (t[k]) el.textContent = t[k];
    });
  },
  toggle() {
    this.lang = this.lang === "pt" ? "en" : "pt";
    this.apply();
    const btn = document.getElementById("langToggleBtn");
    if (btn) btn.textContent = this.lang === "pt" ? "EN" : "PT-BR";
  }
};
