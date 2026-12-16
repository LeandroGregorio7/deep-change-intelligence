// Natural, Multi-Turn Conversational GIS/GeoAI Copilot (BYOK Gemini / Groq + Smart Grounded Offline Mode)
window.DCI_AI = (function() {
  let history = []; // [{ role: "user" | "assistant", text: string }]

  function appendMsg(role, text) {
    const box = document.getElementById("aiChatBox");
    const div = document.createElement("div");
    div.className = `msg ${role === "user" ? "user" : "ai"}`;
    const formatted = text
      .replace(/\*\*(.*?)\*\*/g, "<b>$1</b>")
      .replace(/\n/g, "<br>");
    div.innerHTML = formatted;
    if (role !== "user") {
      const bar = document.createElement("div");
      bar.className = "msg-actions";
      const btn = document.createElement("button");
      btn.className = "mini-link";
      btn.textContent = "Usar esta síntese no Relatório";
      btn.onclick = () => { window.DCI_BYOC.setNarrativeFromAI(formatted); btn.textContent = "✓ Vinculada ao Relatório"; };
      bar.appendChild(btn);
      div.appendChild(bar);
    }
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function buildRichContext() {
    const st = window.DCI_CORE.getState();
    const byoc = window.DCI_BYOC ? window.DCI_BYOC.getBundle() : null;
    return {
      temporal_pipeline: st.config ? {
        config: st.config,
        periods_count: st.periods.length,
        events_sample: st.events.slice(0, 15).map(e => ({
          id: e.id, label: e.label, type: e.eventType, date: e.date,
          delta_m2: e.deltaArea, rate_m2_month: e.rateMonth, qa: e.qaStatus
        }))
      } : null,
      byoc_post_classification: byoc ? {
        source: byoc.source_label,
        gsd_cm: Math.round(byoc.gsd_meters * 100),
        years: byoc.years,
        total_area_ha: byoc.total_area_ha,
        class_summary: byoc.class_summary,
        transition_matrix_m2: byoc.transition_matrix_m2,
        markov_projections_m2: byoc.markov_prognosis.projections_m2
      } : null
    };
  }

  function naturalOfflineReply(prompt, ctx, tone) {
    const p = prompt.toLowerCase();
    const b = ctx.byoc_post_classification;
    const tp = ctx.temporal_pipeline;

    if (!b && !tp) {
      return "Ainda não temos nenhuma série carregada no painel. Se quiser testar agora com dados realistas de drone 4 cm (SAMGeo), clique em **Carregar Exemplo Drone 4 cm** na aba **2. BYOC & Markov** — aí já consigo analisar a matriz de transição e o prognóstico junto com você.";
    }

    if (b) {
      const cls = Object.keys(b.class_summary);
      const y0 = b.years[0], yN = b.years[b.years.length - 1];
      const topG = [...cls].sort((a, c) => b.class_summary[c].delta_m2 - b.class_summary[a].delta_m2)[0];
      const topL = [...cls].sort((a, c) => b.class_summary[a].delta_m2 - b.class_summary[c].delta_m2)[0];
      const gHa = (b.class_summary[topG].delta_m2 / 10000).toFixed(2);
      const lHa = (b.class_summary[topL].delta_m2 / 10000).toFixed(2);

      if (p.includes("progn") || p.includes("futur") || p.includes("markov") || p.includes("2030") || p.includes("cen")) {
        const f5 = (b.markov_projections_m2["+5y"][topG] / 10000).toFixed(2);
        const f10 = (b.markov_projections_m2["+10y"][topG] / 10000).toFixed(2);
        const l5 = (b.markov_projections_m2["+5y"][topL] / 10000).toFixed(2);
        return `Pelo modelo de Cadeia de Markov calibrado entre ${y0} e ${yN}, se o ritmo atual continuar sem intervenção, **${topG}** tende a chegar a **${f5} ha em +5 anos** (${yN+5}) e **${f10} ha em +10 anos** (${yN+10}). No sentido inverso, **${topL}** recuaria para **${l5} ha** em 5 anos. Vale lembrar que o Markov assume tendência estacionária — se houver restrição legal ou obra nova prevista, isso altera a curva.`;
      }

      if (p.includes("laudo") || p.includes("relat") || p.includes("parágraf") || p.includes("paragraf") || tone === "report") {
        return `A análise multitemporal pós-classificação (resolução espacial de ${b.gsd_cm} cm, cobrindo ${b.total_area_ha.toFixed(2)} ha entre ${y0} e ${yN}) evidenciou uma reorganização expressiva do uso e cobertura do solo. O principal vetor de expansão foi **${topG}**, com incremento líquido de **+${gHa} ha** (${b.class_summary[topG].delta_pct}%, taxa média de ${b.class_summary[topG].rate_m2_per_year} m²/ano), acompanhado pela retração de **${topL}** em **${lHa} ha** (${b.class_summary[topL].delta_pct}%).

Sob a ótica da ecologia da paisagem, **${topL}** encerrou ${yN} distribuída em **${b.class_summary[topL].patches_end} manchas** (área média de ${b.class_summary[topL].mean_patch_m2_end} m²), sinalizando aumento de fragmentação. As projeções de Markov indicam continuidade dessa pressão nos próximos 5 a 10 anos caso mantido o padrão histórico.`;
      }

      if (p.includes("matriz") || p.includes("transi") || p.includes("avanç") || p.includes("avanc")) {
        const row = b.transition_matrix_m2[topL] || {};
        const biggestDest = cls.filter(c => c !== topL).sort((a, c) => (row[c] || 0) - (row[a] || 0))[0];
        const destHa = ((row[biggestDest] || 0) / 10000).toFixed(2);
        return `Olhando direto para a matriz De → Para (${y0}–${yN}), o fluxo que mais chama atenção é a conversão de **${topL}** para **${biggestDest}**, somando **${destHa} ha** no período. Como estamos trabalhando em ${b.gsd_cm} cm, vale checar no recorte visual se parte dessa transição em borda não sofreu efeito de sombra ou sazonalidade antes de fechar o diagnóstico final.`;
      }

      return `Olhando a série de ${y0} a ${yN} (${b.total_area_ha.toFixed(2)} ha em ${b.gsd_cm} cm), o destaque imediato é o avanço de **${topG}** (+${gHa} ha, ritmo de ${b.class_summary[topG].rate_m2_per_year} m²/ano) enquanto **${topL}** perdeu **${lHa} ha**. Posso detalhar a matriz De → Para, projetar o cenário Markov para +5/+10 anos ou redigir o texto pronto para o relatório técnico — o que prefere ver primeiro?`;
    }

    const total = tp.events_sample.reduce((a, e) => a + e.delta_m2, 0);
    return `Na série ativa (${tp.periods_count} períodos, temática **${tp.config.theme}**), temos **${tp.events_sample.length} eventos** rastreados com saldo líquido de **${total} m²**. Se quiser conectar sua chave gratuita do Gemini ou Groq acima, passo a conversar livremente com memória completa sobre cada detalhe dos seus dados.`;
  }

  async function ask(customPrompt) {
    const input = document.getElementById("aiPromptInput");
    const prompt = (customPrompt || input.value).trim();
    if (!prompt) return;
    if (!customPrompt) input.value = "";

    appendMsg("user", prompt);
    history.push({ role: "user", text: prompt });
    if (history.length > 10) history = history.slice(-10);

    const provider = document.getElementById("aiProviderSelect").value;
    const apiKey = document.getElementById("aiKeyInput").value.trim();
    const tone = document.getElementById("aiToneSelect").value;
    const ctx = buildRichContext();

    if (provider === "offline" || !apiKey) {
      const reply = naturalOfflineReply(prompt, ctx, tone);
      history.push({ role: "assistant", text: reply });
      appendMsg("ai", reply);
      return;
    }

    const toneGuide = {
      peer: "Converse como um especialista sênior em GIS/GeoAI trocando ideia com um colega: natural, fluido, direto, sem rótulos robóticos ou cabeçalhos artificiais.",
      report: "Escreva em prosa técnica formal pronta para colar em um laudo ou relatório técnico-executivo, com clareza e precisão numérica.",
      exec: "Escreva um resumo executivo objetivo para gestores e clientes, destacando impactos, riscos e decisões práticas."
    }[tone] || "";

    const systemPrompt = `Você é o copiloto especialista em GIS e GeoAI do Deep Change Intelligence v3.1. ${toneGuide} Use EXCLUSIVAMENTE os números presentes no JSON de contexto abaixo — nunca invente áreas, datas ou classes. Responda em português brasileiro natural.

CONTEXTO ATUAL DOS DADOS:
${JSON.stringify(ctx)}`;

    try {
      let reply = "";
      if (provider === "gemini") {
        const contents = history.map(m => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.text }]
        }));
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents
          })
        });
        const data = await res.json();
        reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || naturalOfflineReply(prompt, ctx, tone);
      } else if (provider === "groq") {
        const messages = [{ role: "system", content: systemPrompt }, ...history.map(m => ({ role: m.role, content: m.text }))];
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
          body: JSON.stringify({ model: "llama-3.3-70b-versatile", messages, temperature: 0.45 })
        });
        const data = await res.json();
        reply = data?.choices?.[0]?.message?.content || naturalOfflineReply(prompt, ctx, tone);
      }
      history.push({ role: "assistant", text: reply });
      appendMsg("ai", reply);
    } catch (_) {
      const fallback = naturalOfflineReply(prompt, ctx, tone);
      history.push({ role: "assistant", text: fallback });
      appendMsg("ai", fallback);
    }
  }

  function clearChat() {
    history = [];
    document.getElementById("aiChatBox").innerHTML = `<div class="msg ai">Conversa reiniciada. Pode perguntar sobre a matriz de transição, o prognóstico Markov ou pedir um texto pronto para o relatório.</div>`;
  }

  return { ask, clearChat };
})();
