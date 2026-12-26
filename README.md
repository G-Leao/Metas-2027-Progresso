# Metas 2027 — Progresso

Vitrine pública das minhas metas de 2027: **só números**. O conteúdo das
metas (o que são, prazos, planos) fica no meu checklist privado — aqui
aparece apenas quantas já foram cumpridas, quantas seguem em andamento e
como o progresso evolui ao longo do ano.

Página: `index.html` (GitHub Pages) lendo `progresso.json`.

<!-- progresso:inicio -->
## 0 de 74 metas cumpridas (0%)

`░░░░░░░░░░░░░░░░░░░░`

- **Cumpridas:** 0
- **Em andamento:** 74
- **Total de metas do ano:** 74

| Área | Progresso | |
|---|---|---|
| Pessoal | 0/4 | `░░░░░░░░░░░░░░░░░░░░` 0% |
| Carreira | 0/12 | `░░░░░░░░░░░░░░░░░░░░` 0% |
| Projetos | 0/10 | `░░░░░░░░░░░░░░░░░░░░` 0% |
| Finanças | 0/8 | `░░░░░░░░░░░░░░░░░░░░` 0% |
| Saúde e esporte | 0/9 | `░░░░░░░░░░░░░░░░░░░░` 0% |
| Relacionamento e família | 0/8 | `░░░░░░░░░░░░░░░░░░░░` 0% |
| Desenvolvimento pessoal | 0/9 | `░░░░░░░░░░░░░░░░░░░░` 0% |
| Independência | 0/6 | `░░░░░░░░░░░░░░░░░░░░` 0% |
| Longo prazo | 0/8 | `░░░░░░░░░░░░░░░░░░░░` 0% |

_Atualizado em 26/12/2026._
<!-- progresso:fim -->

## Como o progresso é atualizado

1. Marco as metas no meu checklist privado e exporto o progresso em JSON.
2. Rodo o gerador, que lê o exportado e grava **só contagens**:

   ```bash
   node scripts/gerar-progresso.mjs ~/Downloads/metas-2027-progresso-AAAA-MM-DD.json
   ```

   Ele atualiza `progresso.json`, o bloco de números deste README e o
   histórico de evolução. Nenhum título de meta é lido para a saída — o
   mapa `areas.json` guarda apenas `id -> área`, sem texto das metas.
3. Commit e push. A página e este README passam a mostrar os números novos.

Se eu adicionar metas novas ao checklist privado, primeiro atualizo o mapa
de áreas (extrai só `id -> área` do arquivo privado, descartando o resto):

```bash
node scripts/gerar-progresso.mjs --atualizar-areas ../metas-2027/data.js
```

Para esconder até a quebra por área, basta gerar com `--sem-areas`.

## Estrutura

| Arquivo | O que é |
|---|---|
| `index.html`, `styles.css`, `app.js` | Página pública (sem build, sem dependências) |
| `progresso.json` | Os números: total, cumpridas, em andamento, %, por área, histórico |
| `areas.json` | Mapa `id -> área` das metas (sem títulos) |
| `scripts/gerar-progresso.mjs` | Gera `progresso.json` e o bloco do README a partir do progresso exportado do checklist privado |

Meta sem prazo é fantasia. Com prazo, objetivo. Com plano, estratégia.
Com ações, resultado.
