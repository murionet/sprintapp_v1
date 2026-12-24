# Design — Modal de detalhe de aula no calendário do Dashboard

**Data:** 2026-12-24
**Status:** Aprovado pelo usuário (abordagem "A", conteúdo confirmado, "Pode" no caminho técnico)

## Intent e porquê

No `professor-dashboard.html`, o calendário já marca os dias com plano de aula
agendado (classe `--aula`, título "Aula agendada"), mas esses dias são `<div>`
 inertes. O professor quer, ao clicar num dia com aula, abrir um **modal
informativo** com os planos previamente cadastrados para aquele dia — sem sair
do dashboard. Hoje isso exigiria ir até a página de Planos de Aula e caçar o
plano.

## Goals

- Clicar (ou Enter/Espaço) num dia do calendário marcado com aula abre um modal.
- O modal lista **todos** os planos daquele dia (escolha "A"), cada um com
  **Aluno · Título · Período · Objetivo**.
- Reutilizar o padrão visual de modal já existente (`modal-cadastro-aluno`).
- Acessibilidade: dia clicável operável por teclado, com `aria-label` adequado.

## Non-goals

- Não editar/excluir planos a partir do modal (modal **informativo**, só leitura).
- Não mudar a marcação visual do dia (continua `--aula` laranja).
- Não refatorar `obterDiasComAula` nem a renderização existente do calendário.
- Não tocar em outras telas (só `professor-dashboard.html` + `professor-dashboard.js`).

## Anti-goals (o que faria dar errado)

- Regredir a renderização do calendário que já funciona.
- Exibir nome errado do aluno (resolver via `carregarAlunos`, padrão `nomeSocial || nome`).
- Deixar usuário de teclado/fala de fora (por isso o handler Enter/Espaço + aria-label).

## Constraints

- Plano de aula cobre um **período** (`periodoInicio`→`periodoFim`); um dia pode
  ter **vários** planos → modal lista todos.
- `alunoId` do plano deve ser resolvido para nome do aluno; fallback "Aluno
  desconhecido" se o aluno não existir mais.
- Seguir convenções BEM `spr-prof-dashboard__*` e tokens `--pd-*`/`--spr-*`.
- Nada de estilos inline (lição da quebra anterior); usar classes do design system.
- GitNexus: rodar `impact` antes de editar símbolos e `detect-changes` antes de commitar.

## Approaches (consideradas)

1. **Helper novo `obterPlanosDoDia(dia, mes, ano)`** que filtra `carregarPlanos()`
   por plano cujo período cubra o dia. **ESCOLHIDA** — mínimo raio de impacto,
   não toca `obterDiasComAula`/`renderCalendario` além de adicionar o listener.
2. Refatorar `obterDiasComAula` para devolver `Map<dia, planos[]>`. Mais limpo
   conceitualmente, mas altera o contrato usado por `renderCalendario` (`.has(dia)`)
   → **descartada** (risco de regressão).
3. Modal estático novo `modal-detalhe-aula` no HTML (convenção do projeto) —
   **ESCOLHIDA** em vez de gerar modal via JS.
4. Conteúdo só-leitura (botão Fechar) — **ESCOLHIDA** porque o usuário pediu
   "modal informativo". Link "Ver na Planos" fica fora até pedido.

## O que o usuário decidiu

- Conteúdo: **A** — listar todos os planos do dia.
- Campos por plano: **Aluno, Título, Período, Objetivo**.
- Caminho técnico: helper novo + modal estático + acessibilidade + só leitura.

## O que fica para o builder

- Estrutura exata do HTML do novo modal (seguir `modal-cadastro-aluno`).
- Handler de clique/teclado no dia e abertura/fechamento do modal (Esc, ✕, fundo).
- Estilização das classes novas do modal de detalhe (reusar `modal-*` existentes;
  criar apenas o necessário para a lista de blocos de plano, sem inline).
- Verificação: `impact` antes de editar, `detect-changes` antes de commitar,
  teste manual no navegador (sem browser tool no ambiente → usuário valida).

## Notas de execução (pós-revisão da branch)

- **Desvio registrado (revisor I-1):** o non-goal "não refatorar `obterDiasComAula`"
  foi violado por necessidade. A UI de planos grava apenas `periodoInicio`/`periodoFim`
  (nunca `data`), então o código antigo (`!plano.data → return`) nunca marcava nenhum
  plano no calendário. Migrar `obterDiasComAula` para `diasDoPlanoNoMes` foi **pré-
  condição** para a feature funcionar (dias clicáveis). O revisor independente confirmou
  que a mudança é correta e necessária. Efeito colateral aceito: regex de data agora
  estrito (zero à esquerda), irrelevante para `input type="date"`.
- **Fix ARIA (revisor I-2):** dias com aula mantêm `role="gridcell"` (não viram
  `role="button"`), pois filho `button` dentro de `role="grid"` sem `role="row"` é ARIA
  inválido. Operabilidade por teclado preservada via `tabindex="0"` + Enter/Espaço +
  `aria-label` + `:focus-visible`.
- **Minors adiados (ledger):** M-1 foco não restaurado ao fechar modal; M-2 `aria-live`
  inócuo em container oculto; M-3 `carregarAlunos()` sem guarda `Array.isArray`;
  M-4 sem focus trap no modal. Todos consistentes com padrões pré-existentes do projeto.