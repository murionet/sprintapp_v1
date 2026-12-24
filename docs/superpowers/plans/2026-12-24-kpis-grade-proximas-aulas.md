# Grade 2×2 de KPIs + Próximas Aulas — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (native) to implement task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Substituir os 2 cards KPI empilhados por uma grade 2×2 (Alunos Ativos, Aulas na Semana, Mensalidades Pendentes clicável, Playlists Ativas) e adicionar um card "Próximas Aulas" abaixo, na coluna esquerda, com botão "Abrir" que abre modal de detalhes do plano.

**Architecture:** Restruturar a coluna esquerda do `grade-topo` (wrapper flex-column com `.kpis` 2×2 + card `.proximas`). JS calcula as 4 métricas (reusa `calcularMetricas`, adiciona `carregarPlaylists` e contagem de planos nos próximos 7 dias), renderiza "Próximas Aulas" (próximos 3) + empty state, e abre um modal `modal-detalhe-plano` (reusa casca `__modal-*` e `__aula-bloco`). Card de mensalidades vira link → Financeiro. Sem estilos inline.

**Tech Stack:** HTML5, CSS BEM `spr-prof-dashboard__*` + tokens `--pd-*`, JS vanilla (localStorage). Sem framework de testes — verificação estática + manual.

**Spec:** `docs/superpowers/specs/2026-12-24-kpis-grade-proximas-aulas-design.md`

## Global Constraints

- Arquivos: `professor-dashboard.html`, `css/professor-dashboard.css`, `js/professor-dashboard.js`.
- Sem `style=` inline. Sem tocar calendário/modal-detalhe-aula existentes.
- "Aulas na Semana" = planos distintos (ativos) cobrindo ≥1 dia entre hoje e hoje+6.
- "Playlists Ativas" = `sprint_playlists` do professor com `ativo !== false`.
- Subtítulo Alunos Ativos: "+N este mês" (vínculos `criadoEm` no mês) senão "Total matriculado".
- GitNexus: `impact` antes de editar; `detect-changes` antes de commitar.

## Review Focus

| Input / condição | Comportamento esperado | Task |
|---|---|---|
| Nenhum plano nos próximos 7 dias | "Aulas na Semana" = 0; "Próximas Aulas" mostra empty state | 2/3 |
| Plano legados só com `data` | Contagem e lista tratam `periodoInicio || data` | 3 |
| Professor sem playlists | "Playlists Ativas" = 0 (não quebra) | 3 |
| Storage corrompido (não-array) | `carregarPlaylists` devolve [] via guarda | 3 |
| Clique em "Mensalidades Pendentes" | Navega para professor-financeiro.html | 3 |
| Clique em "Abrir" de um item | Abre modal com aluno/título/período/objetivo do plano | 3 |
| Esc/✕/fundo no modal de plano | Fecha | 3 |
| Aluno removido | "Aluno desconhecido" | 3 |

---

### Task 1: HTML — coluna esquerda reestruturada + card Próximas Aulas + modal de plano

**Files:** Modify `professor-dashboard.html`

- [ ] **Step 1:** Envolver `.spr-prof-dashboard__kpis` + novo card `.spr-prof-dashboard__proximas` num wrapper `.spr-prof-dashboard__grade-topo-col` (dentro do `grade-topo`, antes do calendário).
- [ ] **Step 2:** Substituir os 2 `<article class="...kpi">` por **4** artigos com ids: `metrica-alunos` (+ subtítulo `metrica-alunos-sub`), `metrica-aulas-semana`, `kpi-mensalidades`/`metrica-mensalidades` (card vira `<a>`/botão → Financeiro), `metrica-playlists`. Cada um com ícone SVG + valor + label (+ subtítulo onde indicado).
- [ ] **Step 3:** Adicionar card `.spr-prof-dashboard__proximas` com header (h2 "Próximas Aulas"), `#proximas-aulas-lista` (preenchido por JS) e `#proximas-aulas-vazio` (empty state, `spr-hidden`).
- [ ] **Step 4:** Adicionar modal `#modal-detalhe-plano` (casca `__modal-*`, `role="dialog"` `aria-modal` `aria-labelledby`), conteúdo `#modal-detalhe-plano-conteudo`, botão fechar `#btn-fechar-modal-plano` e `#btn-modal-plano-fechar`.
- [ ] **Step 5:** Grep `style=` no trecho novo → 0. Commit.

---

### Task 2: CSS — grade 2×2, coluna, card Próximas, item, empty state, KPI clicável

**Files:** Modify `css/professor-dashboard.css`

- [ ] **Step 1:** `.spr-prof-dashboard__grade-topo-col` = flex column, gap. `.spr-prof-dashboard__kpis` → `grid-template-columns: repeat(2, 1fr)` (2×2). Ajustar `.spr-prof-dashboard__kpi` para altura equilibrada (mesmo padding, min-height consistente).
- [ ] **Step 2:** `.spr-prof-dashboard__kpi-sub` (subtítulo discreto). `.spr-prof-dashboard__kpi--link` (cursor, hover) para o card de mensalidades clicável.
- [ ] **Step 3:** `.spr-prof-dashboard__proximas` (card: surface/borda/raio/padding), `.spr-prof-dashboard__proximas-header`, `.spr-prof-dashboard__proximas-lista` (flex column gap), `.spr-prof-dashboard__proxima-aula` (linha: data + info + botão), `.spr-prof-dashboard__proxima-data`, `.spr-prof-dashboard__proxima-aluno`, `.spr-prof-dashboard__proxima-tema`, `.spr-prof-dashboard__proxima-btn`, `.spr-prof-dashboard__proximas-vazio` (empty state centrado).
- [ ] **Step 4:** Responsivo: em telas estreitas, `.kpis` volta a 1 coluna (já há media query; garantir 2×2 só quando couber). Balancear chaves `{`/`}`. Commit.

---

### Task 3: JS — métricas, render Próximas Aulas, modal de plano, mensalidades clicável

**Files:** Modify `js/professor-dashboard.js` (rodar `impact` em `calcularMetricas`/`renderCabecalho` antes)

- [ ] **Step 1:** Seletores DOM dos novos ids (métricas, subtítulos, `proximasAulasLista`, `proximasAulasVazio`, modal de plano, botões).
- [ ] **Step 2:** `carregarPlaylists()` (chave `sprint_playlists`, guarda `Array.isArray`). Helper `planosNosProximosDias(dias)` que filtra planos ativos do professor com `periodoFim >= hoje` e sobreposição com [hoje, hoje+dias-1] via `periodoInicio || data`.
- [ ] **Step 3:** Em `calcularMetricas` (ou função vizinha): preencher `metrica-alunos` (+ subtítulo "+N este mês" via `criadoEm` no mês, senão "Total matriculado"), `metrica-aulas-semana` (contagem de planos distintos nos próximos 7 dias), `metrica-mensalidades` (já existe), `metrica-playlists` (contagem). Manter o alerta de mensalidades.
- [ ] **Step 4:** Render "Próximas Aulas": ordenar planos por `periodoInicio`, pegar ≤3, montar cada item (data dd/mm, aluno via `nomeAlunoPorId`, tema via `titulo`, botão "Abrir" com `data-plano-id`). Se vazio, mostrar `#proximas-aulas-vazio`. Tudo com `escaparHtml`.
- [ ] **Step 5:** `abrirModalPlano(plano)` / `fecharModalPlano()` + fechadores (✕, Fechar, Esc global já existente → adicionar branch, clique no fundo). Reusar `__aula-bloco` para o conteúdo. Focar botão Fechar ao abrir.
- [ ] **Step 6:** Card "Mensalidades Pendentes" clicável → `window.location.href = 'professor-financeiro.html'` (listener no card/link).
- [ ] **Step 7:** `node --check js/professor-dashboard.js`. Commit.

---

### Task 4: Verificação

- [ ] **Step 1:** Varredura de classes órfãs (novas classes `__proximas*`, `__proxima-*`, `__kpi-sub`, `__kpi--link`, `__grade-topo-col` definidas; 0 órfãs minhas).
- [ ] **Step 2:** `detect-changes --scope all` → reportar risco.
- [ ] **Step 3:** Validação manual no navegador (usuário): grade 2×2 renderiza; valores corretos; mensalidades clicável vai ao Financeiro; Próximas Aulas lista ≤3 ou empty state; "Abrir" abre modal; Esc/✕/fundo fecham.

---

## Self-Review

1. **Spec coverage:** grade 2×2 (4 cards), Próximas Aulas (≤3 + empty state), modal de detalhes, mensalidades clicável, subtítulo "+N este mês" — todos nas Tasks 1-3.
2. **Step scan:** cada step escreve uma coisa razoável.
3. **Type consistency:** ids do Task 1 batem com seletores do Task 3; classes do Task 2 batem com as usadas no Task 1/3 (`__proximas`, `__proxima-aula`, `__kpi-sub`, `__kpi--link`, `__grade-topo-col`).
4. **Review Focus:** cada linha tem task owner.
5. **Proportion:** proporcional a uma feature média (3 tasks de código + verificação).