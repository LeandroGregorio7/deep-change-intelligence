// Transversal AI Agent Copilot (BYOK: Gemini Free / Groq Free + Offline Grounded Fallback)
window.DCI_AI = (function() {
  function appendMsg(role, text) {
    const box = document.getElementById("aiChatBox");
    const div = document.createElement("div");
    div.className = `msg ${role}`;
    div.innerHTML = text.replace(/\n/g, "<br>");
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function buildGroundedContext() {
    const st = window.DCI_CORE.getState();
    return {
      config: st.config,
      periods_count: st.periods.length,
      events_audited: st.events.map(e => ({
        id: e.id, label: e.label, type: e.eventType, date: e.date,
        delta_m2: e.deltaArea, rate_m2_month: e.rateMonth, qa: e.qaStatus, rmse_px: e.rmsePx
      }))
    };
  }

  function offlineAnswer(prompt, ctx) {
    const p = prompt.toLowerCase();
    if (!ctx.config) {
      return "<b>[Agente IA • Configuração]</b> Ainda não há execução ativa. Recomendo desenhar a AOI no mapa, selecionar <b>Rota A (GroundingDINO/YOLO-World + SAM 2)</b> para classes prontas em RGB 3 bandas e definir de 6 a 12 períodos para o primeiro benchmark.";
    }
    if (p.includes("qualidade") || p.includes("dado") || p.includes("rgb")) {
      const mode = ctx.config.channel === "spectral" ? "Multiespectral 4+B (índices NDVI/NDWI ativos)" : "RGB 3 bandas / WMS (análise visual/estrutural; índices espectrais desabilitados)";
      return `<b>[Agente IA • Qualidade do Dado]</b><br>• Escala: ${ctx.config.scale.label} (tile ${ctx.config.scale.tile}px, overlap ${ctx.config.scale.overlap}, UMM ${ctx.config.scale.mmu}).<br>• Canal: ${mode}.<br>• Super-Resolução (SR): ${ctx.config.srFlag ? "Ativa — validar bordas na fila QA" : "Inativa"}.`;
    }
    const aprov = ctx.events_audited.filter(e => e.qa === "aprovado").length;
    const inc = ctx.events_audited.filter(e => e.qa === "inconclusivo").length;
    const totalArea = ctx.events_audited.filter(e => e.qa !== "rejeitado").reduce((a, b) => a + b.delta_m2, 0);
    return `<b>[Agente IA • Síntese Auditada]</b><br>Foram analisados <b>${ctx.periods_count} períodos</b> na temática <b>${ctx.config.theme}</b>, com <b>${ctx.events_audited.length} eventos</b> no Grafo Temporal (saldo líquido: <b>${totalArea} m²</b>). Status QA: ${aprov} aprovados e ${inc} marcados como Inconclusivo. Nenhum evento foi inferido fora do JSON auditado.`;
  }

  async function ask(customPrompt) {
    const input = document.getElementById("aiPromptInput");
    const prompt = (customPrompt || input.value).trim();
    if (!prompt) return;
    if (!customPrompt) input.value = "";
    appendMsg("user", prompt);

    const provider = document.getElementById("aiProviderSelect").value;
    const apiKey = document.getElementById("aiKeyInput").value.trim();
    const ctx = buildGroundedContext();

    if (provider === "offline" || !apiKey) {
      appendMsg("ai", offlineAnswer(prompt, ctx));
      return;
    }

    const systemPrompt = "Você é o Agente IA Copiloto do Deep Change Intelligence v3.0. Responda em português conciso usando EXCLUSIVAMENTE os dados do JSON auditado fornecido; nunca invente ocorrências.";
    const fullUser = `JSON AUDITADO:\n${JSON.stringify(ctx)}\n\nPERGUNTA: ${prompt}`;

    try {
      if (provider === "gemini") {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: systemPrompt + "\n\n" + fullUser }] }] })
        });
        const data = await res.json();
        const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || offlineAnswer(prompt, ctx);
        appendMsg("ai", txt);
      } else if (provider === "groq") {
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
          body: JSON.stringify({ model: "llama-3.3-70b-versatile", messages: [{ role: "system", content: systemPrompt }, { role: "user", content: fullUser }] })
        });
        const data = await res.json();
        const txt = data?.choices?.[0]?.message?.content || offlineAnswer(prompt, ctx);
        appendMsg("ai", txt);
      }
    } catch (err) {
      appendMsg("ai", "Erro ao chamar API BYOK (verifique chave/CORS). Aplicando síntese local:<br>" + offlineAnswer(prompt, ctx));
    }
  }

  return { ask };
})();
