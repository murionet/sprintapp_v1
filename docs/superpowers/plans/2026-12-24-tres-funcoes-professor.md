# Três Funções do Professor — Implementation Plan (consolidado)

> **For agentic workers:** Use superpowers:executing-plans (native). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Implementar três funções independentes aprovadas pelo usuário: (A) editar aluno ao clicar no card do Dashboard; (B) seletor de mês em modal no Financeiro; (C) seletor de período (dia único/intervalo) em modal nos Planos de Aula.

**Architecture:** As três reusam padrões existentes do projeto (modais `__modal-*`, tokens `--pd-*`, inputs ocultos para compatibilidade). São independentes entre si (arquivos distintos), cada uma com commit próprio.

**Tech Stack:** HTML5, CSS BEM `spr-prof-dashboard__*`/`spr-fin-*` + tokens `--pd-*`, JS vanilla (localStorage). Sem framework de testes — verificação estática + manual.

**Specs (aprovadas em conversa):** designs de editar-aluno, seletor-de-mês e seletor-de-período apresentados e aceitos pelo usuário (opção "Construir as 3 agora").

## Global Constraints

- Paleta escura + laranja preservada; zero estilos inline novos.
- GitNexus: `impact` antes de editar símbolos JS; `detect-changes` antes de cada commit.
- JS existente intacto além do necessário; compatibilidade de dados (YYYY-MM, periodoInicio/periodoFim, aluno id) mantida.
- Commits separados por função.

---

## Função A — Editar aluno ao clicar no card (Dashboard)

**Files:** Modify `js/professor-dashboard.js` (só JS; cursor/hover do card já existem).

- [ ] **A1.** `impact` em `renderAlunos` e no handler de submit (upstream). Reportar risco.
- [ ] **A2.** Estado `alunoEmEdicao` (módulo). `abrirModalEdicaoAluno(alunoId)` pré-preenche os 8 campos, título "Editar Aluno", botão "Salvar Alterações".
- [ ] **A3.** `abrirModalCadastro` (Novo Aluno) limpa form + modo criar + título/botão default.
- [ ] **A4.** Trocar clique do corpo do card (hoje navega p/ aula.html) → `abrirModalEdicaoAluno(alunoId)`; manter guarda `closest('button')`; Aulas/Progresso keeps `stopPropagation` (Aulas ainda navega).
- [ ] **A5.** Submit ramifica: editando → atualiza o aluno no mesmo registro (sem duplicar, sem vínculo novo) + `salvarAlunos` + re-render; criando → fluxo atual.
- [ ] **A6.** `node --check`; `detect-changes`; commit.

## Função B — Seletor de mês em modal (Financeiro)

**Files:** Modify `professor-financeiro.html`, `css/professor-financeiro.css`, `js/professor-financeiro.js`.

- [ ] **B1.** `impact` em `inputCompetencia`/submit do Financeiro. Reportar risco.
- [ ] **B2.** HTML: trocar `<input type="month" id="fin-competencia">` por `<input type="hidden" id="fin-competencia">` + botão-gatilho (ícone calendário + texto via `formatarCompetencia` + chevron). Adicionar modal `#modal-seletor-mes` (cabeçalho ano `‹ 2026 ›`, grade 4×3 Jan–Dez, atalho "Mês atual", Fechar).
- [ ] **B3.** CSS: gatilho + modal (grade, selecionado laranja, mês atual borda sutil), tema escuro.
- [ ] **B4.** JS: abrir/fechar (gatilho, Esc, clique fora); clique num mês → grava `YYYY-MM` no input oculto + atualiza texto do gatilho + fecha; navegação de ano; "Mês atual" = `competenciaAtual()`; sincronizar gatilho no load (linha ~669) e ao editar pagamento (~704).
- [ ] **B5.** Submit/validação/listagem/filtros inalterados (leem `inputCompetencia.value`).
- [ ] **B6.** `node --check`; varredura de classes; `detect-changes`; commit.

## Função C — Seletor de período em modal (Planos de Aula)

**Files:** Modify `professor-planos.html`, `css/professor-formularios.css`, `js/professor-planos.js`.

- [ ] **C1.** `impact` em `renderPlanos`/submit/`validarPlano`. Reportar risco.
- [ ] **C2.** HTML: remover os dois `<input type="date">` (De/Até) + wiring min/max; adicionar campo único clicável (ícone calendário + texto + "×" limpar) + inputs ocultos `#plano-data-inicio`/`#plano-data-fim`; modal `#modal-seletor-periodo` (calendário mês, nav `‹ ›`, atalhos Hoje/Amanhã/Esta semana [dom–sáb], Confirmar, Fechar).
- [ ] **C3.** CSS: campo-gatilho, popover/modal calendário, intervalo laranja translúcido, dia inicial/fim destacados, atalhos.
- [ ] **C4.** JS: estado da seleção (draft); 1º clique = início (Confirmar vale → `dataFim = dataInicio`); 2º clique após início = intervalo; clique antes do início reinicia; Confirmar comuta (grava nos inputs ocultos + texto do campo + fecha); Esc/clique fora descartam rascunho; "×" limpa; formata texto do campo ("24/12/2026" ou "24/12/2026 a 28/12/2026").
- [ ] **C5.** Remover wiring antigo min/max (`atualizarIntervalo`); manter `validarPlano`/submit/formatarPeriodo (leem os inputs ocultos / periodoInicio-periodoFim). Cards: dia único já exibe data única (formatarPeriodo).
- [ ] **C6.** `node --check`; varredura de classes; `detect-changes`; commit.

---

## Verificação final

- [ ] `node --check` nos 3 JS.
- [ ] Varredura de classes órfãs (novas classes definidas; 0 órfãs minhas).
- [ ] `detect-changes --scope all` → reportar risco.
- [ ] Validação manual no navegador (usuário): cada função nos seus cenários.

## Self-Review

1. **Spec coverage:** A (editar/aluno/card/stopPropagation/salvar/reset), B (gatilho/modal/grade/atalho/compat YYYY-MM), C (campo único/modal/dia-único/intervalo/atalhos/compat periodoInicio-periodoFim) — todos cobertos.
2. **Type consistency:** ids ocultos (`fin-competencia`, `plano-data-inicio`, `plano-data-fim`) batem com o JS existente; nomes de função consistentes.
3. **Review Focus:** compatibilidade de dados (YYYY-MM, periodoInicio/periodoFim, aluno id) é o ponto crítico de cada função — coberto nas tasks.
4. **Proportion:** plano consolidado, focado em decisões; código exato fica para a implementação.