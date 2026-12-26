#!/usr/bin/env node
// Gera o progresso.json público (só números) a partir do progresso
// exportado do checklist privado de metas 2027.
//
// Uso:
//   node scripts/gerar-progresso.mjs <progresso-exportado.json>
//   node scripts/gerar-progresso.mjs <exportado.json> --sem-areas
//   node scripts/gerar-progresso.mjs --atualizar-areas <caminho/do/data.js privado>
//
// Garantia de privacidade: a saída contém apenas contagens (total,
// cumpridas, em andamento, percentual, contagem por área e histórico).
// Nenhum título, prazo, plano ou ação de meta é lido para a saída —
// o mapa areas.json guarda só id -> área, sem texto das metas.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const AREAS_PATH = join(ROOT, "areas.json");
const PROGRESS_PATH = join(ROOT, "progresso.json");
const README_PATH = join(ROOT, "README.md");

const args = process.argv.slice(2);
const semAreas = args.includes("--sem-areas");
const atualizarIdx = args.indexOf("--atualizar-areas");

function fail(msg) {
  console.error(`Erro: ${msg}`);
  process.exit(1);
}

// --- Atualizar o mapa id -> área a partir do data.js privado -------------
// Extrai somente os pares [id, "area", ...] de cada meta. O título e o
// restante da linha são descartados na leitura e nunca gravados.
if (atualizarIdx !== -1) {
  const dataPath = args[atualizarIdx + 1];
  if (!dataPath) fail("informe o caminho do data.js do checklist privado.");
  const src = readFileSync(resolve(dataPath), "utf8");

  const areasBlock = src.match(/const AREAS = \[([\s\S]*?)\];/);
  if (!areasBlock) fail("não encontrei a lista AREAS no data.js.");
  // Rótulos públicos neutros: o nome da área no checklist privado pode
  // revelar detalhe pessoal, então a vitrine usa nomes genéricos.
  const ROTULOS_PUBLICOS = { saude: "Saúde e esporte" };
  const areas = [...areasBlock[1].matchAll(/\{\s*id:\s*"([^"]+)",\s*label:\s*"([^"]+)"\s*\}/g)]
    .map((m) => ({ id: m[1], label: ROTULOS_PUBLICOS[m[1]] || m[2] }));
  if (!areas.length) fail("nenhuma área encontrada no data.js.");

  const metas = {};
  for (const m of src.matchAll(/^\s*\[(\d+),"([a-z-]+)",/gm)) {
    metas[m[1]] = m[2];
  }
  const total = Object.keys(metas).length;
  if (!total) fail("nenhuma meta encontrada no data.js.");

  writeFileSync(AREAS_PATH, JSON.stringify({ areas, metas }, null, 2) + "\n");
  console.log(`areas.json atualizado: ${total} metas em ${areas.length} áreas (só id -> área, sem títulos).`);
  console.log("Agora rode de novo com o progresso exportado para gerar o progresso.json.");
  process.exit(0);
}

// --- Gerar progresso.json a partir do exportado ---------------------------
const exportPath = args.find((a) => !a.startsWith("--"));
if (!exportPath) {
  fail("informe o arquivo de progresso exportado do checklist privado.\n" +
       "Exemplo: node scripts/gerar-progresso.mjs ~/Downloads/metas-2027-progresso-2027-03-15.json");
}
if (!existsSync(AREAS_PATH)) fail("areas.json não encontrado ao lado do projeto.");

const { areas, metas } = JSON.parse(readFileSync(AREAS_PATH, "utf8"));
const exported = JSON.parse(readFileSync(resolve(exportPath), "utf8"));
const state = exported.state || exported;
const doneGoals = state.goals || {};

const total = Object.keys(metas).length;
const doneIds = Object.keys(doneGoals).filter((id) => metas[id]);
const cumpridas = doneIds.length;
const emAndamento = total - cumpridas;
const percentual = total ? Math.round((cumpridas / total) * 1000) / 10 : 0;

const porArea = semAreas ? [] : areas.map((area) => {
  const ids = Object.keys(metas).filter((id) => metas[id] === area.id);
  const feitas = ids.filter((id) => doneGoals[id]).length;
  return {
    area: area.label,
    total: ids.length,
    cumpridas: feitas,
    percentual: ids.length ? Math.round((feitas / ids.length) * 1000) / 10 : 0,
  };
});

// Agregados de rotina/revisões: só contagens de dias/semanas marcados.
const rotinaDias = state.routine
  ? Object.values(state.routine).filter((d) => d && Object.values(d).some(Boolean)).length
  : 0;
const revisoes = state.reviews
  ? Object.keys(state.reviews.weekly || {}).length + Object.keys(state.reviews.monthly || {}).length
  : 0;

const hoje = new Date().toISOString().slice(0, 10);

// Histórico: mantém o anterior, substitui a entrada do mesmo dia e só
// adiciona quando total ou cumpridas mudaram desde a última entrada.
let historico = [];
if (existsSync(PROGRESS_PATH)) {
  try { historico = JSON.parse(readFileSync(PROGRESS_PATH, "utf8")).historico || []; } catch { /* recomeça */ }
}
historico = historico.filter((h) => h.data !== hoje);
const ultima = historico[historico.length - 1];
if (!ultima || ultima.total !== total || ultima.cumpridas !== cumpridas) {
  historico.push({ data: hoje, total, cumpridas, percentual });
}

const progresso = {
  atualizadoEm: hoje,
  total,
  cumpridas,
  emAndamento,
  percentual,
  porArea,
  rotinaDias,
  revisoes,
  historico,
};
writeFileSync(PROGRESS_PATH, JSON.stringify(progresso, null, 2) + "\n");

// --- Atualizar o bloco de números do README --------------------------------
if (existsSync(README_PATH)) {
  const readme = readFileSync(README_PATH, "utf8");
  const barra = (pct) => {
    const cheios = Math.round(pct / 5);
    return "█".repeat(cheios) + "░".repeat(20 - cheios);
  };
  const linhasAreas = porArea.length
    ? "\n| Área | Progresso | |\n|---|---|---|\n" +
      porArea.map((a) => `| ${a.area} | ${a.cumpridas}/${a.total} | \`${barra(a.percentual)}\` ${a.percentual}% |`).join("\n") + "\n"
    : "";
  const bloco =
    `<!-- progresso:inicio -->\n` +
    `## ${cumpridas} de ${total} metas cumpridas (${percentual}%)\n\n` +
    `\`${barra(percentual)}\`\n\n` +
    `- **Cumpridas:** ${cumpridas}\n` +
    `- **Em andamento:** ${emAndamento}\n` +
    `- **Total de metas do ano:** ${total}\n` +
    (rotinaDias ? `- **Dias de rotina registrados:** ${rotinaDias}\n` : "") +
    (revisoes ? `- **Revisões feitas:** ${revisoes}\n` : "") +
    linhasAreas +
    `\n_Atualizado em ${hoje.split("-").reverse().join("/")}._\n` +
    `<!-- progresso:fim -->`;
  const novo = readme.replace(/<!-- progresso:inicio -->[\s\S]*?<!-- progresso:fim -->/, bloco);
  if (novo !== readme) writeFileSync(README_PATH, novo);
}

console.log(`progresso.json gerado: ${cumpridas} de ${total} metas cumpridas (${percentual}%), ${emAndamento} em andamento.`);
console.log("Só números foram gravados — nenhum título de meta saiu do checklist privado.");
console.log("Próximo passo: commit e push de progresso.json (e do README, se mudou).");
