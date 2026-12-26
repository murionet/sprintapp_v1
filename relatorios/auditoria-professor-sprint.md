# Auditoria e Refinamento — Telas do Professor (Sprint)

**Data/hora:** 25/12/2026 (UTC-03:00) — inclui rodada 2 (correções após teste em navegador real), publicação no GitHub Pages e rodada 3 (exclusão de matrícula removendo o aluno de todas as telas)
**Escopo:** 5 telas do módulo Professor (`professor-dashboard.html`, `professor-playlists.html`, `professor-planos.html`, `professor-financeiro.html`, `professor-perfil.html`) e todos os arquivos CSS/JS vinculados.
**Modo:** execução 100% autônoma; validação real em Edge headless via CDP (servidor local + seed de `localStorage`) e smoke em produção. **Entrega:** commits `f3abf3c` (código) e `c13f74b` (`.nojekyll`) na `main`; deploy em https://murionet.github.io/sprintapp_v1/.

---

## 1. Resumo executivo

| Métrica | Valor |
|---|---|
| Arquivos HTML lidos integralmente | 6 (5 telas + `professor-home.html` — identificada como redirect, fora de escopo) |
| Arquivos JS lidos/auditados | 6 (`professor-dashboard.js`, `professor-playlists.js`, `professor-planos.js`, `professor-financeiro.js`, `professor-perfil.js`, `guard.js` + varredura em todo `js/*.js`) |
| Arquivos CSS lidos/auditados | 5 (`variables`, `base`, `components`, `animations` + 4 específicos) |
| Arquivos modificados (escopo da entrega) | 9 (mais `AGENTS.md`/`CLAUDE.md` atualizados na organização final do repositório) |
| Arquivos criados (total da entrega) | 4 (`js/seletor-data.js`, `css/seletor-data.css`, `relatorios/auditoria-professor-sprint.html`, `relatorios/auditoria-professor-sprint.md`) |
| Fluxos E2E em navegador real (Edge headless/CDP) | Roteiro completo em Planos, Dashboard e Financeiro + smoke em Perfil e Playlists — **0 falhas**, **0 erros de console** |

**Visão geral:** a auditoria confirmou que a base estrutural estava sólida (layout v2 unificado nas 5 telas, IDs únicos, escape de HTML consistente, zero handlers mortos, zero links internos quebrados, zero `new Date("AAAA-MM-DD")` cru em todo o projeto). As lacunas funcionais encontradas foram: inexistência de **edição/exclusão de matrícula** no Dashboard, dependência de `window.confirm` em ações destrutivas, ausência de **seletor visual de data** para a "Data do pagamento" do Financeiro e ausência de feedback tipo toast. Todas foram implementadas. O modal de aula do calendário, já funcional, foi refinado (contagem de planos, ação real no rodapé, hierarquia). Uma varredura cruzada de `getElementById` encontrou e eliminou **2 referências DOM mortas** herdadas da remoção dos botões redundantes de logout. Camada de dados: `localStorage` (`sprint_alunos`, `sprint_vinculos`, `sprint_planos_aula`, `sprint_pagamentos`, `sprint_playlists`, `sprint_usuarios`) + IndexedDB para comprovantes (`sprint_financeiro_db`) — preservada integralmente.

**Rodada 2 (teste real em navegador via CDP):** a reprodução confirmou os relatos do usuário e encontrou a mesma causa raiz em dois pontos — **regex ISO sem grupos de captura** (`/^\d{4}-\d{2}-\d{2}$/`) em `js/professor-planos.js` e `js/seletor-data.js`, usado com `m[3]/m[2]/m[1]`: os gatilhos exibiam `undefined/undefined/undefined` (truthy, nem caía no fallback) e o calendário do Financeiro abria em `undefined NaN`, sem dias clicáveis. Corrigido para `/^(\d{4})-(\d{2})-(\d{2})$/`. Também foi encontrado que `form.reset()` não limpa `input[type="hidden"]` em Planos (o período anterior permanecia preenchido após salvar/cancelar) e que o erro de "data do pagamento" focava o input oculto. Todos os pontos foram corrigidos na causa raiz e revalidados no navegador.

**Rodada 3 (exclusão de matrícula em todas as telas):** exclusão no Dashboard passou a desativar **todos** os vínculos ativos do professor com o aluno, os planos e as playlists (soft delete: `ativo=false`) e a fonte de verdade passou a ser o **vínculo ativo** em todas as leituras: Dashboard (cards, métricas, calendário/modal), Planos (dropdown, cards e validação de submit), Playlists (alunos, dropdown, cards, modal e edição) e Financeiro (alunos, dropdown, histórico e contadores — pagamentos preservados no armazenamento, porém ocultos sem vínculo ativo). Seleções obsoletas em abas abertas são bloqueadas e telas abertas são ressincronizadas via `storage`/`pageshow`. Alunos legados sem registro de vínculo continuam visíveis; qualquer vínculo inativo do professor exclui o aluno.

---

## 2. Checklist das alterações solicitadas (Antes x Depois)

| # | Item | Status inicial | Evidência encontrada | O que foi alterado | Status final |
|---|------|----------------|----------------------|--------------------|--------------|
| 1 | **Editar matrícula (Dashboard)** | `AUSENTE` | Cards de aluno tinham apenas botões `Aulas`/`Progresso`; clique no corpo navegava para `aula.html`; não havia caminho de edição. | Clique no corpo do card abre o modal de cadastro em **modo edição** ("Editar Aluno" / "Salvar Alterações"), pré-preenchendo os 8 campos; submit atualiza o registro existente (sem duplicar, sem novo vínculo) e re-renderiza lista/contadores; **toast** "Dados de X atualizados". | `APLICADO` |
| 2 | **Excluir matrícula (Dashboard)** | `AUSENTE` | Não havia qualquer controle de exclusão de matrícula/aluno no Dashboard. | Botão **Excluir** (variante destrutiva) no card abre **modal próprio de confirmação** (não `window.confirm`), com aviso de ação irreversível; confirmação faz **soft delete** (todos os vínculos ativos professor-aluno `ativo=false`, planos do aluno `ativo=false` e playlists `ativo=false`), re-renderiza lista/contadores/calendário (incl. estado vazio), remove o aluno de Planos, Playlists e Financeiro (histórico filtrado por vínculo ativo) e exibe **toast** de confirmação. | `APLICADO` |
| 3 | **Modal de aula ao clicar no calendário** | `PARCIAL` | Modal já abria ao clicar em dia com aula (implementado e revisado nesta branch), listando os planos do dia; faltavam contagem, ação de navegação e refinamento visual. | Adicionada **contagem** ("1 plano de aula para este dia" / "N planos..."), rodapé com ação real **"Abrir Planos de Aula"**, blocos estruturados (rótulo/valor: aluno, título, período, objetivo — sem `undefined`/`null`), Esc/clique fora/X e foco no botão primário. Múltiplas aulas no mesmo dia aparecem como blocos distintos. | `APLICADO` |
| 4 | **Seletor visual de data — Financeiro** | `PARCIAL` | "Mês de referência" já tinha seletor visual custom (modal 4×3, nav de ano, atalho "Mês atual"); a **"Data do pagamento"** permanecia `<input type="date">` nativo. | Criado **componente compartilhado** `js/seletor-data.js` + `css/seletor-data.css` (dia único, nav de mês, hoje/selecionados destacados, rodapé **Hoje / Limpar / Fechar**, Esc/clique fora, aria-labels) e aplicado ao campo "Data do pagamento" (gatilho + input oculto, texto `DD/MM/AAAA`). | `APLICADO` |
| 5 | **Seletor visual de data — Planos de Aula** | `PARCIAL` | "Período do Plano" já tinha calendário modal custom (dia único/intervalo, atalhos Hoje/Amanhã/Esta semana, Confirmar/Esc/clique fora), construído nesta branch. | Mantido como **modo intervalo** (requisito do formulário exige data inicial e final) e alinhado à mesma linguagem visual/tokens do novo componente compartilhado. Documentada a evolução futura de absorvê-lo pelo módulo compartilhado. | `APLICADO` |
| 6 | **Outras alterações identificadas** | `AUSENTE`/`PARCIAL` | Layout padronizado nas 5 telas (topbar 28/32/24, main 28/32/48, grids `auto-fill 280px`); "Meu Perfil" refatorado (avatar dinâmico, 2 colunas, nome read-only, botão inteligente, Segurança); edição de aluno pelo card; toast; correções de auditoria. | Consolidadas e verificadas: remoção de 2 referências DOM mortas (`btn-menu-sair-*`), `ROTAS_MENU` do Financeiro com a chave `financeiro`, foco do erro de competência no gatilho, `aria-label` no input de comprovante, streak do Dashboard sem `toISOString` (fuso), duplicata CSS registrada. | `APLICADO` |

### 2.1 Rodada 2 — defeitos reportados e corrigidos após teste real

| # | Item | Causa raiz encontrada | Correção aplicada | Status |
|---|------|-----------------------|-------------------|--------|
| 7 | **Seletor de período em Planos exibe `undefined/undefined/undefined`** | `js/professor-planos.js`: `REGEX_ISO_DIA = /^\d{4}-\d{2}-\d{2}$/` sem grupos de captura, mas `isoParaBR()` lia `m[3]/m[2]/m[1]` → `"undefined/undefined/undefined"`. | Regex corrigida para `/^(\d{4})-(\d{2})-(\d{2})$/`; dias do calendário ganharam `aria-label`; "Confirmar" inicia desabilitado sem seleção e habilita ao escolher; `role="group"` na grade; focus trap + retorno de foco ao gatilho; Esc/clique fora preservados. | `CORRIGIDO` |
| 8 | **Data do pagamento exibe `undefined/undefined/undefined` e calendário abre `undefined NaN` sem dias clicáveis (Financeiro)** | `js/seletor-data.js`: mesmo regex sem grupos de captura em `formatarISOparaBR()` e na leitura de ano/mês ao abrir o calendário. | Regex corrigida para `/^(\d{4})-(\d{2})-(\d{2})$/`; componente aceita `placeholder` ("Selecionar data..." no Limpar/valor vazio); focus trap no modal; foco devolvido ao gatilho (inclusive quando aberto por fallback); erro de data do pagamento agora foca `btn-data-pagamento-gatilho` (não o `hidden`). | `CORRIGIDO` |
| 9 | **Período permanecia preenchido após salvar/cancelar plano (Planos)** | `form.reset()` não limpa `input[type="hidden"]`; o listener de `reset` só reexibia os valores antigos no gatilho. | Listener de `reset` zera `plano-data-inicio`/`plano-data-fim`, o rascunho e o texto do gatilho (volta a "Selecionar data ou período..."). | `CORRIGIDO` |
| 10 | **Calendário/modal do Dashboard e acessibilidade dos modais** | Fluxo base do calendário e do modal funcionava; faltavam focus trap, retorno de foco ao dia, `type="button"` nos fechamentos, estilização do link como botão e padding das ações no modal de exclusão. | Focus trap nos 3 modais do Dashboard; foco devolvido ao dia que abriu o modal (X/Backdrop/Esc); `type="button"` no fechar; `.spr-prof-dashboard__modal-btn` com `inline-flex`/centralização/`text-decoration:none` e `:focus-visible`; ações do modal de exclusão movidas para dentro de `.spr-prof-dashboard__modal-conteudo`; variante `--perigo` definida. | `APLICADO` |

---

## 3. Mapeamento completo por tela

### 3.1 `professor-dashboard.html`

**Vinculados:** `css/variables.css`, `base.css`, `components.css`, `animations.css`, `professor-dashboard.css`; `js/guard.js`, `js/professor-dashboard.js`.

**Inventário e funções:**
- **Sidebar** (logo, fechar menu, 5 itens `data-tela`, nota) / **overlay** / **topbar** (abrir menu, título, Sair).
- **KPIs** — `metrica-alunos`, `metrica-mensalidades` (`calcularMetricas`: vínculos ativos, mensalidades atrasadas por vencimento/pagamento do mês atual).
- **Calendário** — `renderCalendario` (grade mensal real; dias com plano marcados via `obterDiasComAula`/`diasDoPlanoNoMes`; dias clicáveis com `tabindex`/`aria-label`).
- **Modal de aula** — `abrirModalAula` lista os planos do dia (aluno via `nomeAlunoPorId`, título, período `formatarPeriodoPlano`, objetivo), com contagem e ação para Planos.
- **Lista de alunos** — `renderAlunos` (cards com iniciais, status pago/pendente, progresso, botões Aulas/Progresso/Excluir); clique no corpo abre edição.
- **Modal de cadastro/edição** — `abrirModalCadastro` / `abrirModalEdicaoAluno` / `configurarModalCadastroAluno` / submit ramificado por `alunoEmEdicao`.
- **Modal de exclusão** — `abrirModalExclusaoMatricula` / `confirmarExclusaoMatricula` (soft delete) / `fecharModalExclusao`.
- **Toast** — `mostrarToast`.
- **Persistência:** `sprint_alunos` (`carregarAlunos`/`salvarAlunos`), `sprint_vinculos` (`carregarVinculos`/`salvarVinculos`), `sprint_planos_aula` (`carregarPlanos`), `sprint_pagamentos` (leitura para status), `sprint_progresso` (`carregarProgresso`, streak).

**Problemas na leitura inicial:** sem edição/exclusão de matrícula; clique no card navegava para `aula.html` em vez de gerir a matrícula; streak usava `toISOString` (latente para fusos positivos); modal de aula sem contagem/ação; sem toast.

**Alterações realizadas:** modal de edição pré-preenchido com ramificação de submit; exclusão com modal próprio + soft delete de vínculos, planos e playlists; toast de sucesso/erro; contagem e ação no modal de aula; calendário/lista/contadores sincronizados de `sprint_vinculos`/`sprint_planos_aula` e filtrados por vínculo ativo (incl. `obterIdsAlunosVinculados`, `storage`/`pageshow`).

**Rodada 2 (validação real):** calendário validado no navegador (marcação de dias de planos de dia único e intervalo, dia de hoje, navegação de meses, clique e Enter/Espaço); modal de aula abre com título/contagem corretos, múltiplos planos em blocos, sem `undefined`, fecha por X/Backdrop/Esc devolvendo o foco ao dia; link "Abrir Planos de Aula" estilizado como botão; focus trap aplicado aos 3 modais; fluxo completo de criar/editar/excluir matrícula revalidado ponta a ponta.

### 3.2 `professor-playlists.html`

**Vinculados:** `css/professor-dashboard.css`, `professor-playlists.css`; `js/guard.js`, `js/professor-playlists.js`.

**Inventário:** formulário de playlist (select de aluno, nome, linhas de vídeo com link YouTube + pergunta opcional, feedback); card de alunos (status de playlists); grid de playlists criadas (Ver/Editar/Excluir); modal de player (iframe YouTube, lista clicável de vídeos, Editar).
**Funções-chave:** `extrairYoutubeId` (watch/youtu.be/shorts/embed/live/v), `criarLinhaVideo`/`renumerarVideos`, `renderizarPlaylists`, `salvarPlaylist` (replace total de `sprint_playlists`), `excluirPlaylist`, `renderizarModalPlaylist`, `ativarFallbackThumbs`.
**Persistência:** grava somente `sprint_playlists`; lê `sprint_alunos`/`sprint_vinculos`.
**Problemas:** nenhum bloqueante. Registrados: `window.confirm` cru na exclusão (P2, padrão do projeto na época), `aria-invalid` aplicado a botão (P3).
**Alterações realizadas nesta entrega:** nenhuma funcional — a auditoria não encontrou P0/P1 na tela. Padronização de layout herdada da fase de padronização (topbar/main/cards já aplicadas). **Rodada 3:** `obterAlunosDisponiveis` e `obterPlaylistsDoProfessor` passaram a filtrar por vínculo ativo (mantendo legados sem vínculo), `salvarPlaylist` bloqueia aluno sem vínculo ativo e a tela ressincroniza via `storage`/`pageshow`.

### 3.3 `professor-planos.html`

**Vinculados:** `css/professor-dashboard.css`, `professor-formularios.css`; `js/guard.js`, `js/professor-planos.js`, `js/seletor-data.js` (componente disponível).

**Inventário:** formulário de plano (aluno, título, descrição, seletor de período em calendário modal com dia único/intervalo, atalhos Hoje/Amanhã/Esta semana, Confirmar/Limpar); seção "Planos Criados" com estado vazio orientado; cards com Ver/Excluir.
**Funções-chave:** `validarPlano`, `formatarPeriodo` (dia único exibe data única), `carregarAlunosNoDropdown` (contrato honesto: distingue roster vazio de dado corrompido), `renderPlanos` (estado vazio com CTA), seletor de período (rascunho/confirmar, laranja translúcido no intervalo), atalhos Enter/Esc, dirty state.
**Persistência:** `sprint_planos_aula` (leitura com contrato `{ok, dados, erro}` + leitura de volta na gravação).
**Problemas:** wiring antigo min/max e erro de intervalo tornaram-se obsoletos com o novo seletor (removidos); 1 referência DOM morta (`btn-menu-sair-planos`) herdada da padronização. **Rodada 2:** `REGEX_ISO_DIA` sem grupos de captura fazia o gatilho exibir `undefined/undefined/undefined`; `form.reset()` não limpava os inputs ocultos (período antigo permanecia após salvar/cancelar); "Confirmar" ficava habilitado mesmo sem seleção; sem focus trap/retorno de foco.
**Alterações realizadas:** seletor visual de período (dia único/intervalo) no lugar dos inputs nativos; inputs ocultos preservando `validarPlano`/submit/`formatarPeriodo`; limpeza das referências mortas. **Rodada 2:** regex com grupos de captura `^(\d{4})-(\d{2})-(\d{2})$`; reset zera hidden inputs + rascunho + texto do gatilho; Confirmar desabilitado até selecionar; `aria-label` nos dias; `role="group"` na grade; focus trap e foco devolvido ao gatilho; E2E validou seleção de intervalo 10–12, atalho Hoje, limpar, Esc, validação, salvar e reset. **Rodada 3:** `filtrarAlunosVisiveis` (vínculo ativo, legado preservado) no dropdown, nos cards e na validação de submit; ressincronização via `storage`/`pageshow`.

### 3.4 `professor-financeiro.html`

**Vinculados:** `css/professor-dashboard.css`, `professor-financeiro.css`, `seletor-data.css`; `js/guard.js`, `js/professor-financeiro.js`, `js/seletor-data.js`.

**Inventário:** formulário de pagamento (aluno, mês de referência via seletor modal, valor, data do pagamento via seletor visual, forma, comprovante com IndexedDB); card "Alunos e Vencimentos" (Pago/Em aberto/Atrasado); histórico (Ver comprovante / Editar / Excluir); modal de comprovante (preview PDF/imagem + download); modal seletor de mês.
**Funções-chave:** `salvarPagamento` (valida aluno/competência/valor/data, unicidade aluno+competência), `excluirPagamento`, `sincronizarAlunoMesAtual` (sincroniza status com o Dashboard quando competência = mês atual), IndexedDB (`abrirBanco`/`executarTransacao`/`salvarArquivoComprovante`), `formatarCompetencia`/`formatarDataBR` (regex, sem Date).
**Persistência:** `sprint_pagamentos` + `sprint_alunos` (grava `pagoMesAtual`) + IndexedDB `sprint_financeiro_db`.
**Problemas:** "Data do pagamento" era input nativo; erro de competência focava input `hidden`; `ROTAS_MENU` sem a chave `financeiro`; input de comprovante sem `aria-label`. **Rodada 2:** regex de `seletor-data.js` sem grupos de captura → texto `undefined/undefined/undefined` e calendário em `undefined NaN` sem dias clicáveis; erro de data focava o input oculto; "Limpar" deixava texto vazio em vez do placeholder.
**Alterações realizadas:** seletor visual de mês (já aplicado) + **seletor visual de dia único** na "Data do pagamento" via componente compartilhado; foco do erro de competência no gatilho; `financeiro` adicionado ao `ROTAS_MENU`; `aria-label` no input de comprovante; gatilhos sincronizados em reset/edição. **Rodada 2:** regex com grupos de captura; placeholder "Selecionar data..." em Limpar/vazio; erro de data foca o gatilho; focus trap no date picker; E2E validou abrir/navegar meses/selecionar, Hoje, Limpar, erro de data, salvar, editar, cancelar e excluir. **Rodada 3:** `obterPagamentosDoProfessor` filtra pelo conjunto de alunos com vínculo ativo (histórico, contadores e cards); pagamentos permanecem no `localStorage`; `salvarPagamento`/`iniciarEdicao` já operam sobre `alunosVinculados`; ressincronização via `storage`/`pageshow`.

### 3.5 `professor-perfil.html`

**Vinculados:** `css/professor-dashboard.css`, `professor-formularios.css`; `js/guard.js`, `js/professor-perfil.js`.

**Inventário (pós-refatoração):** layout 2 colunas — coluna esquerda "Resumo" (avatar 112px com foto **ou iniciais dinâmicas**, nome, cargo/especialidade, Alterar foto, Remover foto) e coluna direita "Formulário" (grade 2 colunas Nome|Nome Social e E-mail|Celular, toggle de privacidade, bloco Segurança, feedback, ações).
**Funções-chave:** `aplicarValoresUsuario` (carrega/reverte campos+foto+avatar+botão), `atualizarAvatarPerfil` (iniciais de `nomeSocial||nome`, ao vivo), `salvarUsuarios` (contrato honesto com read-back e detecção de quota), submit com feedback F1.
**Persistência:** `sprint_usuarios` (grava `nomeSocial`, `email`, `telefone`, `visivelParaAlunos`, `foto`) + `sprint_usuario_dev`.
**Problemas:** avatar com placeholder estático; sem opção de remover foto; botão Salvar sempre habilitado; cancelar limpsava o formulário em vez de reverter; 1 referência DOM morta.
**Alterações realizadas:** refatoração completa (avatar dinâmico em CSS puro, layout 2 colunas responsivo, nome read-only com cadeado, botão inteligente, Segurança com mensagem "em breve", cancelar reverte aos dados salvos, limpeza da referência morta).

---

## 4. Registro de decisões autônomas

| # | Decisão | Justificativa | Impacto |
|---|---------|---------------|---------|
| 1 | "Matrícula" interpretada como **vínculo professor-aluno** (`sprint_vinculos`); edição reutiliza o modal de cadastro em modo edição. | É o único registro de matrícula no modelo de dados; reutilizar o modal evita duplicar formulários e mantém o padrão v2. | Edição coerente sem novo schema. |
| 2 | **Excluir matrícula = soft delete**: todos os vínculos ativos professor-aluno `ativo=false`, planos do aluno `ativo=false` **e** playlists `ativo=false`; nenhum registro é apagado fisicamente. | Mantém histórico/auditoria, evita perda irreversível e garante que lista, contadores e calendário saiam de uma fonte única de estado (vínculo ativo). | "Excluir" reflete imediatamente em Dashboard, Planos, Playlists e Financeiro; dados preservados para reativação futura. |
| 3 | Confirmação de exclusão em **modal próprio** (não `window.confirm`). | Requisito explícito + consistência com os modais v2 e possibilidade de estilo destrutivo. | UX mais segura e visualmente integrada. |
| 4 | **Toast** próprio do design system (elemento dinâmico, sem lib), variante sucesso/erro. | Não havia sistema de feedback pós-ação; requisito pede "feedback discreto em toast". | Feedback imediato sem bloquear interação. |
| 5 | **Componente compartilhado** `js/seletor-data.js` (dia único, modal criado dinamicamente) + `css/seletor-data.css`, aplicado na "Data do pagamento" do Financeiro. | Requisito pede componente reutilizável entre telas sem duplicação; criar o próprio DOM evita alterar o HTML de cada página futura. | Um único ponto de manutenção do calendário visual. |
| 6 | Planos **mantém o seletor de intervalo** (não migrado ao módulo compartilhado nesta entrega). | O formulário de plano exige data inicial e final (requisito do usuário: intervalo "apenas onde realmente necessária" — é o caso); o seletor de intervalo foi aprovado e está funcional; migrá-lo agora traria risco de regressão sem ganho imediato. | Zero regressão; evolução futura documentada. |
| 7 | **Fuso horário:** datas construídas/lidas por componentes locais em todos os pontos novos; `calcularStreak` migrado de `toISOString()` para componentes locais. | `new Date("AAAA-MM-DD")` é parse UTC e desloca um dia em UTC-3; varredura confirmou que o padrão perigoso não existia no projeto e o único ponto frágil era o streak. | Sem deslocamento de dia em exibição vs. armazenamento. |
| 8 | Modal de aula ganhou **contagem** ("1 plano de aula para este dia") e ação **"Abrir Planos de Aula"**. | Requisito pede ações de rodapé "que realmente funcionem"; navegar ao módulo de Planos é real e útil. | Ação funcional e escaneabilidade maior. |
| 9 | Cancelar no perfil **reverte aos dados salvos** (campos, foto, avatar) em vez de limpar o formulário. | `form.reset()` limpava os campos (preenchidos via JS) — incoerente com avatar/foto e com o botão inteligente. | Cancelar volta ao último estado salvo de forma consistente. |
| 10 | "Alterar senha" exibe **mensagem discreta "em breve"**. | O app não tem sistema de senha (auth via localStorage); botão morto ou fluxo fake seriam piores. | Bloco de segurança presente, sem prometer o que não existe. |
| 11 | Avatar do perfil em **CSS puro com iniciais** (removido `ui-avatars.com`). | Elimina dependência externa (funciona offline) e dá controle total do estilo; iniciais de `nomeSocial||nome` atualizam ao vivo. | Sem requisito de internet; identidade visual consistente. |
| 12 | **Rodada 3:** exclusão de matrícula aplica soft delete às playlists (`ativo=false`) e os pagamentos permanecem intactos no armazenamento, mas são filtrados por vínculo ativo (exclusões de playlist/pagamento ainda usam `window.confirm`). | Atende "sumir de todas as telas" sem apagar histórico financeiro; manter `window.confirm` nessas exclusões segue como pendência de UI. | Aluno excluído some de todas as telas; histórico financeiro preservado. |
| 13 | `professor-home.html` **fora de escopo**. | Página de redirect (`meta refresh` → `dashboard.html`) com layout/CSS próprios; não é tela funcional. | Evita retrabalho sobre código morto. |
| 14 | **Commits e deploy realizados** após revisão: `f3abf3c` (código), `c13f74b` (`.nojekyll`) e `main` publicada no GitHub Pages. | Pedido posterior do usuário para subir ao GitHub e disponibilizar a demo ao cliente. | Código e documentação publicados em https://murionet.github.io/sprintapp_v1/. |
| 15 | `detect-changes` GitNexus marcou HIGH no Financeiro — tratado como falso positivo **após verificação por `git diff`** (hunks restritos às mudanças; símbolos flagados intocados). | O índice reporta FTS indisponível e listou símbolos não alterados; a verificação por diff é a evidência confiável. | Nenhum risco real identificado. |
| 16 | **Regex ISO corrigida na causa raiz** (grupos de captura) em vez de apenas adicionar fallback nos pontos de exibição. | `m[3]/m[2]/m[1]` eram `undefined` e viravam string truthy; o mesmo regex alimentava também a abertura do calendário e a validação de exibição. | Correção única resolve gatilho, calendário e qualquer consumidor futuro do regex. |
| 17 | Reset de Planos **zera explicitamente os hidden inputs** no evento `reset`. | Por especificação, o algoritmo de reset do formulário ignora `input[type="hidden"]`; o listener apenas reexibia o valor antigo. | Após salvar ou cancelar, o período volta a "Selecionar data ou período...". |
| 18 | **Focus trap + retorno de foco** aplicados aos modais do Dashboard, ao seletor de período (Planos) e ao date picker compartilhado. | Fecha a pendência G1 nesses fluxos e garante que Tab não escape do modal; foco volta ao elemento de origem. | Acessibilidade de teclado validada em E2E (Tab/X/Backdrop/Esc). |
| 19 | Validação real com **Edge headless + CDP** (servidor local + seed de `localStorage`), sem adicionar dependências ao projeto. | Não há Playwright/package.json no projeto; o Edge instalado expõe CDP e o Node 26 tem WebSocket nativo, permitindo exercitar os fluxos reais sem tocar no repositório. | Evidência comportamental dos 3 fluxos reportados + smoke das 2 telas restantes. |
| 20 | **Rodada 3:** fonte única de visibilidade = vínculo ativo do professor; filtros defensivos também em planos, playlists e pagamentos, mantendo compatibilidade com alunos legados sem registro de vínculo. | Alguns dados antigos podem não ter `sprint_vinculos`; a regra "vínculo ativo mostra; vínculo inativo do professor oculta; legado sem vínculo mantém" evita quebrar dados existentes sem reintroduzir o aluno excluído. | Aluno excluído some de Dashboard, Planos, Playlists e Financeiro; legados preservados. |

---

## 5. Refinamentos de UI/UX (impeccable)

**Diagnóstico inicial:** as telas já partiam do layout v2 padronizado (sidebar/topbar/main, tokens `--pd-*`, foco `:focus-visible`, transições 150ms, `minmax(0,1fr)` sem overflow). Lacunas concentravam-se em componentes de interação recentes (toast, modais de confirmação, date picker) e em contrastes de bordas decorativas.

**Refinamentos aplicados:**
- **Hierarquia no modal de aula:** contagem do dia + blocos com rótulos em caps discretos e valores em destaque; ação primária (Fechar) em laranja e navegação real para Planos como secundária.
- **Ação destrutiva com peso correto:** botão "Excluir" do card em vermelho translúcido (`rgba(239,68,68,.08)`, borda `.35`), modal de confirmação com botão de perigo sólido (`--pd-red`) e aviso textual claro de irreversibilidade.
- **Toast:** posição fixa inferior-direita, entrada animada 250ms com `--spr-ease-fast`, saída com fade, `role="status"`.
- **Date picker compartilhado:** mesmas alturas (44px), raios (8px), espaçamentos e estados (`:focus-visible` laranja, hover `surface-3`) dos demais componentes; `prefers-reduced-motion` respeitado.
- **Acessibilidade:** `role="dialog"` + `aria-modal` + `aria-label`/`aria-labelledby` em todos os modais novos; `aria-haspopup="dialog"` nos gatilhos; foco devolvido ao gatilho ao fechar o date picker e ao dia de origem ao fechar o modal de aula; focus trap (Tab) nos modais do Dashboard, no seletor de período (Planos) e no date picker; `aria-label` nos dias do calendário de Planos; botão "Confirmar" desabilitado sem seleção; `aria-label` no input de comprovante; contagem e mensagens com `role="status"`.
- **Consistência:** toast, modal de exclusão e date picker reutilizam exclusivamente tokens `--pd-*`/`--spr-*` — nenhum valor de cor/raio/spacing fora dos tokens. Botões de modal (`inline-flex`/centralizados/`text-decoration:none` + `:focus-visible` laranja) e estado `:disabled` com opacidade `.5` no Confirmar.
- **Ícones:** todos SVG (calendário, cadeado, escudo, chevrons, X); nenhum emoji em componente novo.
- **Responsividade:** grade 2×2 dos campos do perfil colapsa a 1 coluna ≤640px; layout do perfil a 1 coluna ≤900px; modais com `max-width` e padding lateral; grade de cards `auto-fill` sem overflow (`minmax(0,1fr)`).
- **Pendências de UI/UX registradas (não aplicadas nesta entrega):** focus trap + retorno de foco sistematizado nos demais modais do app (G1 parcial — concluído no Dashboard, seletor de período de Planos e date picker; pendente em comprovante/mês do Financeiro e player de Playlists); substituição dos `window.confirm` de playlists/financeiro por modal próprio + toast (G2); bordas dashed dos estados vazios com contraste maior (G6); comprovante "fantasma" sem blob no IndexedDB (F1); duplicata de `.spr-prof-dashboard__modal-textarea` no CSS (G13).

---

## 6. Validação, riscos remanescentes e próximos passos

**Testes executados (estáticos — rodada 1):**
- `node --check` sem erros em todos os JS (rodada 2 revalidou os 6 alterados: `professor-dashboard`, `professor-financeiro`, `professor-planos`, `professor-perfil`, `professor-playlists`, `seletor-data`).
- Varredura cruzada `getElementById` (HTML × JS) nas 5 telas: **0 referências quebradas** (as 6 restantes em `auth.js`/`professor.js` são de arquivos pré-existentes fora do escopo).
- IDs duplicados: **0** nas 5 telas.
- Varredura de classes órfãs: somente modificadores no-op pré-existentes (`layout--v2`, `spr-fin-page`, `spr-play-page`, `spr-fin-secao`, `spr-play-secao`) e prefixos dinâmicos (`spr-*-status--`, `spr-toast--`); **todas as classes novas definidas**.
- CSS balanceado: dashboard 206/206, financeiro 116/116, formulários 99/99, seletor-data 28/28.
- Fuso horário: varredura em todo `js/*.js` — zero `new Date("AAAA-MM-DD")`; padrões com string restantes avaliados um a um (seguros ou corrigidos).
- Regex ISO: nenhum uso de `/^\d{4}-\d{2}-\d{2}$/` sem grupos de captura como constante.
- Links internos: todos os destinos de `href`/`window.location.href` existem no projeto (incl. `aula.html`, `auth.html`, `professor-*.html`).

**Testes executados (navegador real — rodada 2, Edge 159 headless via CDP + servidor local, 0 falhas, 0 erros de console):**
- **Planos:** abertura do seletor (mês atual), Confirmar bloqueado sem seleção, seleção de intervalo 10–12 com destaque de extremos/intervalo, confirmação → texto `10/12/2026 a 12/12/2026` e inputs ISO, reabertura preservando seleção, Esc com foco devolvido ao gatilho, "Limpar", atalho "Hoje", validação sem persistir, salvamento real em `sprint_planos_aula`, card formatado no período e **reset limpando o gatilho e os hidden inputs**.
- **Dashboard:** calendário de Dezembro/2026 com dias de planos de dia único/intervalo marcados (10,11,12,21,24,25), navegação de meses, clique e teclado (Enter), modal com título/contagem/blocos corretos para 1 e 2 planos, ausência de `undefined/NaN`, link "Abrir Planos de Aula", focus trap, fechamento por X/Backdrop/Esc com retorno de foco ao dia; criação, edição (nome social refletido no card) e exclusão de matrícula com modal próprio, soft delete de vínculo+planos e toast.
- **Financeiro:** data inicial `24/12/2026` (input `2026-12-24`), competência `Dezembro de 2026`; date picker abre em `Dezembro 2026` com 31 dias e hoje/selecionado marcados; navegação para novembro (30 dias) e seleção do dia 20 (`20/11/2026`); reabertura no mês selecionado; atalho Hoje; Limpar → "Selecionar data..."; erro de data exibido com foco em `btn-data-pagamento-gatilho` e sem persistir; salvar pagamento (`2026-12-15`, histórico e status do aluno sincronizado); editar pagamento sincroniza gatilho e salva nova data (`16/12`); seletor de mês (12 itens) atualiza competência; cancelar restaura competência/data; excluir pagamento esvazia histórico.
- **Smoke:** `professor-perfil.html` (avatar "JE", form) e `professor-playlists.html` (select com alunos, form) carregam sem erros de console.
- **Produção (GitHub Pages):** roteiro E2E completo executado contra https://murionet.github.io/sprintapp_v1/ no Edge headless — **0 falhas e 0 erros de console**; arquivos publicados com hash idêntico ao commit.

**Testes executados (rodada 3 — exclusão de matrícula em todas as telas, Edge headless via CDP, local e produção, 0 falhas/0 erros de console):**
- **Baseline:** com Ana e Bruno ativos, Dashboard (2 cards, métricas 2/2, calendário dias 5 e 22), Planos (dropdown e 2 planos), Playlists (2 alunos, 2 playlists) e Financeiro (2 alunos, 2 pagamentos no histórico) exibem ambos.
- **Exclusão de Ana no Dashboard:** todos os vínculos da Ana com o professor ficam `ativo=false`; plano e playlist da Ana ficam `ativo=false`; vínculo/plano/playlist do Bruno permanecem ativos; pagamentos preservados no armazenamento; toast correto.
- **Dashboard (imediatamente e após reload):** sobra só Bruno no card/badge/métrica (1 aluno, 1 atrasada); calendário marca somente o dia 22; modal do dia 22 lista apenas Bruno/"Phrasal Verbs"; dia 5 sem aula.
- **Planos:** dropdown e cards só com Bruno; tentativa de submit com opção injetada da Ana é bloqueada ("Selecione um aluno com matrícula ativa."), sem criar plano e removendo a opção obsoleta.
- **Playlists:** alunos/dropdown/cards/contadores só com Bruno; nome da Ana ausente; CRUD completo (criar, editar, visualizar modal, excluir) para Bruno funcionando; tentativa de salvar playlist para Ana bloqueada ("Selecione um aluno válido.").
- **Financeiro:** alunos/dropdown/histórico/contadores só com Bruno; edição de pagamento do Bruno funciona; tentativa de registrar pagamento para Ana bloqueada ("Selecione um aluno."); total de pagamentos no storage permanece 2.
- **Perfil e aluno excluído:** `professor-perfil.html` sem erros e sem o nome da Ana; login como Ana (`aluno`) abre `dashboard.html` sem trilhas ativas (estado vazio).
- **Regressão:** roteiro completo da rodada 2 reexecutado no código atual — **0 falhas**.
- **Produção (GitHub Pages):** após o deploy do commit, os hashes dos arquivos publicados coincidem com o commit e os dois roteiros E2E (exclusão de matrícula e regressão completa) foram executados contra `https://murionet.github.io/sprintapp_v1/` — **0 falhas e 0 erros de console**.

**Limitação restante:** o roteiro E2E cobre os fluxos funcionais e de teclado; não foram feitos testes visuais pixel-a-pixel nem em dispositivos móveis reais (responsividade verificada por CSS/estrutura). `window.confirm` de playlists/pagamentos e demais modais fora do Dashboard/Planos/date picker permanecem como pendências registradas.

**Riscos remanescentes:**
- Arquivos compartilhados modificados: `css/professor-dashboard.css` (apêndice de toast/exclusão/botões — classes novas, sem colisão) e `css/professor-formularios.css` (carregado também por planos/perfil — classes novas `spr-perfil-*`/`spr-periodo-*`, sem afetar seletores existentes). Risco de impacto fora das 5 telas: **baixo** (nenhum seletor global alterado; `professor-home.html` não carrega esses arquivos).
- **`detect-changes --scope all` (GitNexus, rodada 2): 11 arquivos, 22 símbolos, 8 fluxos afetados — Risk level HIGH** reportado pelo índice (inclui `AGENTS.md`/`CLAUDE.md` pré-existentes e símbolos não alterados; FTS indisponível no ambiente). Coberto por E2E real dos fluxos e revalidado em produção (0 falhas). As funções novas (`formatarISOparaBR`, `registrarSeletorData`, `isoParaBR` etc.) não constam no índice (`Target not found`/`UNKNOWN` de impacto), então o raio de alcance foi confirmado por busca textual (poucos consumidores diretos) + teste no navegador.
- **`detect-changes --scope all` (GitNexus, rodada 3): 9 arquivos, 41 símbolos, 20 fluxos afetados — Risk level CRITICAL** reportado pelo índice (mapeamento amplo de hunks, FTS indisponível; inclui `README.md`, relatórios e símbolos vizinhos não alterados; apenas o código são 7 arquivos/31 símbolos). As funções compartilhadas de maior impacto (`obterPlaylistsDoProfessor` CRITICAL, `obterAlunosDisponiveis`/`obterPagamentosDoProfessor` HIGH) foram cobertas pelo E2E dedicado (fluxos completos de Planos, Playlists, Financeiro e Dashboard + regressão), com 0 falhas.
- Focus trap/retorno de foco aplicados aos modais do Dashboard, seletor de período (Planos) e date picker; ainda ausentes nos modais de comprovante/mês (Financeiro) e player (Playlists).
- `window.confirm` em exclusões de playlists/pagamentos — substituir pelo modal de confirmação (padrão já implementado no Dashboard).
- Comprovantes sem blob no IndexedDB exibem botão ativo que falha ao clicar — checar existência do blob ao renderizar o histórico.

**Próximos passos sugeridos:** estender focus trap/retorno de foco aos demais modais; modal de confirmação + toast em playlists/financeiro; absorver o modo intervalo dos Planos pelo componente `seletor-data`; contraste das bordas dashed (0.12→0.22); remover duplicata `.spr-prof-dashboard__modal-textarea`.

**Commits aplicados (Conventional Commits):**

```
feat(professor): gestão de matrícula, modal de aula e correções de datas

intent(professor): corrigir funções quebradas nas telas do professor — calendário/modal de aula, seletor de período e data do pagamento
intent(dashboard): permitir editar e excluir matrícula pelos cards com modal próprio de confirmação e toast
decision(exclusao-matricula): soft delete (vinculo.ativo=false + planos do aluno ativo=false) em vez de apagar registros
decision(seletor-data): componente compartilhado de data única no Financeiro; Planos mantém seletor de intervalo próprio
decision(modais): focus trap e retorno de foco nos modais do Dashboard, seletor de período e date picker
constraint(form-reset): form.reset() não limpa input[type="hidden"] — o reset do período em Planos zera os hidden inputs explicitamente
learned(regex-iso): regex sem grupos de captura com m[3]/m[2]/m[1] gerava "undefined/undefined/undefined" (truthy) e bloqueava a grade de dias
learned(validacao): fluxos validados em Edge headless via CDP (E2E real, 0 falhas) após reprodução dos bugs
```

```
chore(pages): adiciona .nojekyll para deploy estático no GitHub Pages
```

```
fix(professor): remove aluno excluído de todas as telas

intent(professor): garantir que a exclusão da matrícula remova o aluno de Dashboard, Planos, Playlists e Financeiro
decision(exclusao-matricula): soft delete de todos os vínculos do professor com o aluno, planos e playlists; pagamentos preservados e filtrados por vínculo ativo
decision(fonte-visibilidade): vínculo ativo é a fonte única; legados sem vínculo continuam compatíveis
constraint(abas-abertas): seleções obsoletas são bloqueadas na validação e telas ressincronizam via storage/pageshow
learned(validacao): E2E dedicado cruzando todas as telas + regressão completa (0 falhas, 0 erros de console)
```

Validado em Edge headless via CDP (E2E real, local e em produção): Planos,
Dashboard e Financeiro com roteiro completo + smoke Perfil/Playlists,
0 falhas e 0 erros de console; node --check OK, 0 refs DOM quebradas,
0 IDs duplicados, CSS balanceado.

---

## Anexo complementar (versão HTML)

A versão HTML deste relatório (`relatorios/auditoria-professor-sprint.html`) inclui o **sumário navegável** e mais três seções complementares:

- **Seção 7 — Anexo técnico da Rodada 3:** chaves de armazenamento e campos, regra única de visibilidade com precedência por tela, fluxo passo a passo da exclusão, mapa de alterações por arquivo/função, validações defensivas com mensagens exatas, sincronização entre abas/bfcache e casos de borda.
- **Seção 8 — Guia de reprodução, testes e deploy:** seed mínimo de `localStorage`, roteiro manual de verificação, roteiros E2E executados (59 + 83 verificações, 0 falhas em local e produção), pipeline CI/Pages e linha do tempo completa de commits.
- **Seção 9 — Backlog priorizado e próximos passos:** itens P2/P3 registrados (modal próprio em exclusões de playlist/pagamento, focus trap restante, centralização da regra de visibilidade, rematrícula, entre outros).