# Design — Grade 2×2 de KPIs + seção "Próximas Aulas" (Dashboard)

**Data:** 2026-12-24
**Status:** Approach aprovado pelo usuário (opção A — dados existentes; "Abrir" abre modal de detalhes)

## Intent e porquê

A coluna esquerda do dashboard hoje tem 2 cards KPI gigantes empilhados
("alunos matriculados" e "mensalidades atrasadas"). O usuário quer:
1. Uma **grade compacta 2×2** com 4 cards de altura equilibrada.
2. Uma seção **"Próximas Aulas"** logo abaixo, listando as próximas 2–3 aulas
   agendadas, com botão "Abrir" que leva a um modal de detalhes do plano.

## Goals

- Grade 2×2 com: **Alunos Ativos**, **Aulas na Semana**, **Mensalidades
  Pendentes** (clicável → Financeiro), **Playlists Ativas**.
- Card "Próximas Aulas" abaixo da grade, na mesma coluna esquerda, com os
  próximos 2–3 planos (data, aluno, tema, botão "Abrir").
- "Abrir" abre um **modal de detalhes do plano** (aluno, título, período,
  objetivo), reusando o estilo dos modais existentes — sem sair do dashboard.
- Empty state limpo e curto quando não há aulas agendadas.

## Non-goals

- Não adicionar campo de hora nem vínculo plano↔playlist ao modelo de dados
  (usuário escolheu opção A: usar dados existentes). "Horário" vira só **data**;
  "Playlist vinculada" vira o **título do plano** como tema.
- Não refatorar o calendário nem o modal-detalhe-aula existente.
- Não tocar em outras telas.

## Decisões de dados (confirmadas no código)

- **Alunos Ativos** = `alunosVinculados.length` (já em `calcularMetricas`).
  Subtítulo: **"+N este mês"** quando houver vínculos com `criadoEm` no mês
  corrente (vinculos têm `criadoEm`), senão **"Total matriculado"**.
- **Aulas na Semana** = planos ativos do professor que cobrem **≥1 dia entre
  hoje e hoje+6** (próximos 7 dias). Contagem = **planos distintos** (não
  dias-aula). *Decisão minha; o usuário pode correver para "dias-aula".*
- **Mensalidades Pendentes** = `mensalidadesAtrasadas` (já calculado); card
  vira link/botão → `professor-financeiro.html`.
- **Playlists Ativas** = contas em `sprint_playlists` com `professorId` do
  professor e `ativo !== false`. Adiciono `carregarPlaylists()` no dashboard
  (com guarda `Array.isArray`).
- **Próximas Aulas** = planos ativos do professor com `periodoFim >= hoje`,
  ordenados por `periodoInicio`, limitados a 3. Cada item: data (periodoInicio
  ou o primeiro dia ≥ hoje), aluno (`nomeAlunoPorId`), tema (`titulo`).

## Abordagens (consideradas)

1. **A — dados existentes (ESCOLHIDA):** usa plano.titulo como tema, data sem
   hora, "Abrir" abre modal de detalhes do plano. Mudança pequena, só dashboard.
2. B — enriquecer modelo do plano (campo hora + vínculo playlist): maior escopo,
   toca professor-planos. Descartada pelo usuário.
3. "Abrir" → página de Planos (sair do dashboard): descartada; usuário escolheu
   modal de detalhes (continua no dashboard).

## Layout (como fica)

`grade-topo` continua grade de 2 colunas. A **coluna esquerda** passa a ser um
container flex-column com: (1) `.spr-prof-dashboard__kpis` agora
`grid-template-columns: repeat(2, 1fr)` (grade 2×2, 4 cards) e (2) o novo card
`.spr-prof-dashboard__proximas` abaixo. A coluna direita mantém o calendário.

## O que o usuário decidiu

- Opção **A** (dados existentes; sem hora/playlist reais).
- "Abrir" → **modal de detalhes do plano** (não sair do dashboard).

## O que fica para o builder

- Wrapper da coluna esquerda + `.kpis` 2×2 + card "Próximas Aulas" (HTML/CSS).
- `carregarPlaylists()`, contagem de aulas-na-semana, playlists-ativas.
- Render de "Próximas Aulas" (próximos 3) + empty state.
- Modal `modal-detalhe-plano` (casca `__modal-*`, conteúdo reusa `__aula-bloco`)
  + `abrirModalPlano(plano)` / `fecharModalPlano()` + fechadores (✕/Fechar/Esc/fundo).
- Card "Mensalidades Pendentes" clicável → Financeiro (acessível: role/link).
- Sem estilos inline; classes BEM `spr-prof-dashboard__*`; tokens `--pd-*`.
- GitNexus: `impact` antes de editar; `detect-changes` antes de commitar.
- Acessibilidade: empty state, aria-labels, foco no modal, Esc.