"use strict";

// Página pública das metas 2027: lê progresso.json (só números) e desenha.
// Nenhum título de meta existe neste repositório.

const $ = (sel) => document.querySelector(sel);
const fmtData = (iso) => iso ? iso.split("-").reverse().join("/") : "";
const fmtPct = (p) => `${String(p).replace(".", ",")}%`;

async function carregar() {
  let dados;
  try {
    const resp = await fetch("progresso.json", { cache: "no-store" });
    if (!resp.ok) throw new Error(resp.status);
    dados = await resp.json();
  } catch {
    $("#atualizado").textContent = "Não consegui carregar o progresso agora.";
    return;
  }

  $("#cumpridas").textContent = dados.cumpridas;
  $("#total").textContent = dados.total;
  $("#chip-cumpridas").textContent = dados.cumpridas;
  $("#chip-andamento").textContent = dados.emAndamento;
  $("#pct").textContent = fmtPct(dados.percentual);
  $("#anel").setAttribute("aria-label", `${fmtPct(dados.percentual)} das metas cumpridas`);
  const circunferencia = 2 * Math.PI * 68;
  requestAnimationFrame(() => {
    $("#anel-progresso").style.strokeDashoffset =
      String(circunferencia * (1 - Math.min(dados.percentual, 100) / 100));
  });
  $("#atualizado").textContent = `Atualizado em ${fmtData(dados.atualizadoEm)}`;

  const extras = [];
  if (dados.rotinaDias) extras.push(`${dados.rotinaDias} dias de rotina registrados`);
  if (dados.revisoes) extras.push(`${dados.revisoes} revisões feitas`);
  if (extras.length) {
    $("#extras").textContent = extras.join(" · ");
    $("#extras").hidden = false;
  }

  // Progresso por área (só contagens)
  const areas = dados.porArea || [];
  if (!areas.length) {
    $("#secao-areas").hidden = true;
  } else {
    $("#areas").innerHTML = areas.map((a) => `
      <div class="area">
        <div class="area-linha"><span>${a.area}</span>
        <span class="conta">${a.cumpridas}/${a.total} · ${fmtPct(a.percentual)}</span></div>
        <div class="barra"><div style="width:${a.percentual}%"></div></div>
      </div>`).join("");
  }

  desenharHistorico(dados.historico || []);
}

function desenharHistorico(historico) {
  const caixa = $("#historico");
  if (historico.length < 2) {
    const unico = historico[0];
    $("#historico-nota").textContent = unico
      ? `Ponto de partida em ${fmtData(unico.data)}: ${unico.cumpridas} de ${unico.total}. A curva aparece conforme o progresso é atualizado.`
      : "A curva aparece conforme o progresso é atualizado.";
    caixa.innerHTML = "";
    return;
  }
  const W = 680, H = 200, pad = 34;
  const maxTotal = Math.max(...historico.map((h) => h.total), 1);
  const x = (i) => pad + (i / (historico.length - 1)) * (W - pad * 2);
  const y = (v) => H - pad - (v / maxTotal) * (H - pad * 2);
  const linha = (chave) => historico.map((h, i) => `${x(i)},${y(h[chave])}`).join(" ");
  const pontos = historico.map((h, i) =>
    `<circle cx="${x(i)}" cy="${y(h.cumpridas)}" r="4" fill="#34d399"><title>${fmtData(h.data)}: ${h.cumpridas} de ${h.total}</title></circle>`).join("");
  caixa.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de evolução das metas cumpridas">
      <polyline points="${linha("total")}" fill="none" stroke="#3a4656" stroke-width="2" stroke-dasharray="5 5"></polyline>
      <polyline points="${linha("cumpridas")}" fill="none" stroke="#34d399" stroke-width="3" stroke-linejoin="round"></polyline>
      ${pontos}
      <text x="${pad}" y="${H - 8}" fill="#9fb0bf" font-size="13">${fmtData(historico[0].data)}</text>
      <text x="${W - pad}" y="${H - 8}" fill="#9fb0bf" font-size="13" text-anchor="end">${fmtData(historico[historico.length - 1].data)}</text>
    </svg>`;
  const ultima = historico[historico.length - 1];
  $("#historico-nota").textContent =
    `Linha verde: metas cumpridas. Linha tracejada: total de metas do ano (cresce quando novas metas entram). Último registro: ${ultima.cumpridas} de ${ultima.total} em ${fmtData(ultima.data)}.`;
}

carregar();
