# Modal de Detalhe de Aula no Calendário — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ao clicar (ou Enter/Espaço) num dia do calendário do dashboard que tem plano de aula agendado, abrir um modal informativo listando todos os planos daquele dia (Aluno · Título · Período · Objetivo).

**Architecture:** Helper novo `obterPlanosDoDia(dia, mes, ano)` filtra `carregarPlanos()` por período; `renderCalendario` passa a tornar os dias com aula clicáveis/tecláveis e a abrir um modal estático novo (`modal-detalhe-aula`) que segue o padrão do `modal-cadastro-aluno`. Nome do aluno resolvido via `carregarAlunos()` (padrão `nomeSocial || nome`, fallback "Aluno desconhecido"). Sem estilos inline.

**Tech Stack:** HTML5, CSS (classes BEM `spr-prof-dashboard__*`, tokens `--pd-*`/`--spr-*`), JavaScript vanilla existente (localStorage). Sem framework de testes — verificação é estática (`node --check`, varredura de classes) + manual no navegador.

**Spec:** `docs/superpowers/specs/2026-12-24-modal-detalhe-aula-calendario-design.md`

## Global Constraints

- Arquivos tocados: apenas `professor-dashboard.html`, `js/professor-dashboard.js`, `css/professor-dashboard.css`.
- Nada de `style=` inline (lição da quebra anterior).
- Não refatorar `obterDiasComAula` nem a marcação visual existente do dia.
- Resolver nome do aluno com `carregarAlunos()` + `nomeSocial || nome || 'Aluno'`; fallback "Aluno desconhecido".
- Modal só leitura (botão Fechar); sem editar/excluir.
- GitNexus: `impact` antes de editar símbolos; `detect-changes` antes de commitar.
- Acessibilidade: dia com aula operável por teclado (tabindex, role, Enter/Espaço) + aria-label.

## Review Focus

| Input / condição | Comportamento esperado | Task owner |
|---|---|---|
| Dia com aula clicado | Abre modal listando os planos do dia | Task 2 |
| Dia com múltiplos planos | Modal lista todos, um bloco por plano | Task 1/2 |
| Dia SEM aula clicado | Nada acontece (sem modal) | Task 2 |
| Aluno do plano removido | Mostra "Aluno desconhecido", não quebra | Task 2 |
| Navegação por teclado (Enter/Espaço no dia) | Abre o modal | Task 2 |
| Esc / ✕ / clique no fundo | Fecha o modal | Task 2 |
| Plano legado com campo `data` (sem periodoInicio) | Período exibido corretamente | Task 2 |

---

### Task 1: Adicionar o modal estático `modal-detalhe-aula` ao HTML

**Files:**
- Modify: `professor-dashboard.html`

**Interfaces:**
- Produces: elementos com os IDs que o JS da Task 2 vai consumir:
  - `#modal-detalhe-aula` (backdrop, `role="dialog"`, `aria-modal="true"`, `aria-labelledby`)
  - `#modal-detalhe-aula-titulo` (h2 do cabeçalho)
  - `#btn-fechar-modal-aula` (botão ✕ do cabeçalho)
  - `#modal-detalhe-aula-conteudo` (container da lista de planos, preenchido por JS)
  - `#btn-modal-aula-fechar` (botão "Fechar" na área de ações)

- [ ] **Step 1: Inspecionar o modal existente**

  Ler o bloco `#modal-cadastro-aluno` em `professor-dashboard.html` (linhas ~260-329) e anotar a estrutura de classes: `spr-prof-dashboard__modal-backdrop`, `__modal`, `__modal-cabecalho`, `__modal-titulo`, `__modal-fechar`, `__modal-conteudo`, `__modal-acoes`, `__modal-btn`.

- [ ] **Step 2: Inserir o novo modal antes do guard script**

  Adicionar, logo antes do comentário `<!-- Guard: exige role professor -->`, um novo backdrop `#modal-detalhe-aula` com a mesma casca do `modal-cadastro-aluno`, mas com:
  - cabeçalho: `h2#modal-detalhe-aula-titulo` ("Aulas agendadas") + `button#btn-fechar-modal-aula` (✕, `aria-label="Fechar"`).
  - conteúdo: `div#modal-detalhe-aula-conteudo` (vazio; JS preenche com a lista de planos).
  - ações: `button#btn-modal-aula-fechar` ("Fechar", classe `__modal-btn--secundario`).
  - classes iniciais: `spr-hidden` no backdrop (igual aos outros modais).

- [ ] **Step 3: Verificar que não há estilos inline no novo bloco**

  Grep `style=` no trecho novo do `professor-dashboard.html` → esperado: 0 ocorrências.

- [ ] **Step 4: Commit**

```bash
git add professor-dashboard.html
git commit -m "feat(professor): adiciona modal estático de detalhe de aula no dashboard"
```

---

### Task 2: Helper `obterPlanosDoDia` + interação do calendário + abrir/fechar modal

**Files:**
- Modify: `js/professor-dashboard.js`

**Interfaces:**
- Consumes (do Task 1): IDs `#modal-detalhe-aula`, `#modal-detalhe-aula-titulo`, `#btn-fechar-modal-aula`, `#modal-detalhe-aula-conteudo`, `#btn-modal-aula-fechar`.
- Consumes (existentes): `carregarPlanos()`, `carregarAlunos()`, `obterUsuarioLogado()`, `diasDoPlanoNoMes()`, `mesAtual`, `anoAtual`, `calendarioGrade`, `escaparHtml()`.
- Produces: `obterPlanosDoDia(dia, mes, ano) -> Array` (planos do professor logado, ativo, que cobrem o dia); funções de abrir/fechar o modal; listener de clique/teclado nos dias com aula.

- [ ] **Step 1: Rodar impact antes de editar (GitNexus)**

  Run: `node .gitnexus/run.cjs impact "renderCalendario" --direction upstream --repo .` e o mesmo para `obterDiasComAula`. Reportar callers/processos e risco. Se `UNKNOWN`, confirmar com grep de texto antes de prosseguir.

- [ ] **Step 2: Seletores DOM do modal**

  Adicionar, junto aos outros `getElementById` do topo do arquivo, as constantes para os IDs do Task 1 (`modalDetalheAula`, `modalDetalheAulaTitulo`, `btnFecharModalAula`, `modalDetalheAulaConteudo`, `btnModalAulaFechar`).

- [ ] **Step 3: Implementar `obterPlanosDoDia(dia, mes, ano)`**

  Nova função perto de `obterDiasComAula`:
  ```js
  function obterPlanosDoDia(dia, mes, ano) {
    const usuario = obterUsuarioLogado();
    if (!usuario) return [];
    return carregarPlanos().filter((plano) =>
      plano && plano.professorId === usuario.uid && plano.ativo !== false &&
      diasDoPlanoNoMes(plano, mes, ano).includes(dia)
    );
  }
  ```
  (Reusa `diasDoPlanoNoMes`, que já trata plano legado `data` e recorta ao mês.)

- [ ] **Step 4: Resolver nome do aluno**

  Helper `nomeAlunoPorId(alunoId)`:
  ```js
  function nomeAlunoPorId(alunoId) {
    const aluno = carregarAlunos().find((a) => a && a.id === alunoId);
    if (!aluno) return 'Aluno desconhecido';
    return aluno.nomeSocial || aluno.nome || 'Aluno';
  }
  ```

- [ ] **Step 5: Renderizar a lista de planos no modal**

  Função `abrirModalAula(dia)` que:
  - chama `obterPlanosDoDia(dia, mesAtual, anoAtual)`;
  - se vazio, retorna (não abre);
  - monta em `#modal-detalhe-aula-conteudo` um bloco por plano usando `escaparHtml()` para todo dado dinâmico, com classes do design system (Task 3): aluno, título, período (formatar `periodoInicio`/`periodoFim` em dd/mm/aaaa, reaproveitando lógica similar à do `professor-planos.js`), objetivo;
  - atualiza `#modal-detalhe-aula-titulo` (ex.: "Aulas agendadas — 15 de dezembro");
  - remove `spr-hidden` do backdrop e foca o botão Fechar.

- [ ] **Step 6: Fechar o modal**

  Função `fecharModalAula()` que adiciona `spr-hidden`. Ligar a: `#btn-fechar-modal-aula`, `#btn-modal-aula-fechar`, clique no backdrop (fora do `.spr-prof-dashboard__modal`), e tecla `Esc` (document-level keydown, só quando o modal está aberto).

- [ ] **Step 7: Tornar os dias com aula interativos em `renderCalendario`**

  No laço que cria `elDia`, quando `temAula`:
  - `elDia.classList.add('spr-prof-dashboard__calendario-dia--clicavel')` (classe nova da Task 3, para cursor pointer);
  - `elDia.setAttribute('role', 'button')`;
  - `elDia.setAttribute('tabindex', '0')`;
  - atualizar `aria-label` para incluir "pressione Enter para ver detalhes";
  - `elDia.addEventListener('click', () => abrirModalAula(dia))`;
  - `elDia.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirModalAula(dia); } })`.
  - Dias SEM aula permanecem `<div role="gridcell">` sem listener (nada acontece ao clicar).

- [ ] **Step 8: Verificar sintaxe**

  Run: `node --check js/professor-dashboard.js` → esperado: sem erros.

- [ ] **Step 9: Commit**

```bash
git add js/professor-dashboard.js
git commit -m "feat(professor): abre modal com planos do dia ao clicar no calendario"
```

---

### Task 3: Estilização das classes do modal de detalhe (sem inline)

**Files:**
- Modify: `css/professor-dashboard.css`

**Interfaces:**
- Produces: classes usadas pelo Task 2 para montar a lista de planos, reutilizando `__modal-*` existentes e adicionando apenas o necessário para os blocos de plano:
  - `.spr-prof-dashboard__aula-lista` (container da lista, flex column com gap)
  - `.spr-prof-dashboard__aula-bloco` (cartão de um plano: superfície, borda, raio, padding)
  - `.spr-prof-dashboard__aula-campo` (linha campo: rótulo + valor)
  - `.spr-prof-dashboard__aula-rotulo` (rótulo: aluno/título/período/objetivo)
  - `.spr-prof-dashboard__aula-valor` (valor do campo)
  - `.spr-prof-dashboard__calendario-dia--clicavel` (cursor pointer + hover sutil)

- [ ] **Step 1: Definir as classes acima**

  Adicionar ao final de `css/professor-dashboard.css` (ou numa seção "Modal de detalhe de aula"), usando tokens `--pd-*`/`--spr-*`. Reaproveitar aparência de `__card-aluno` para `__aula-bloco`. Cursor `pointer` e hover em `__calendario-dia--clicavel`.

- [ ] **Step 2: Verificar balanceamento de chaves**

  Run script de contagem `{` vs `}` no `professor-dashboard.css` → esperado: balanceado.

- [ ] **Step 3: Commit**

```bash
git add css/professor-dashboard.css
git commit -m "feat(professor): estilos do modal de detalhe de aula e dia clicavel"
```

---

### Task 4: Verificação final

**Files:** (nenhum — verificação)

- [ ] **Step 1: Varredura de classes órfãs**

  Reusar o script de varredura (classes `spr-*` usadas no HTML+JS vs. definidas no CSS) garantindo que as novas classes (`__aula-*`, `__calendario-dia--clicavel`) têm definição. Esperado: 0 órfãs (exceto no-ops conhecidos como `layout--v2`).

- [ ] **Step 2: `detect-changes` antes do push (GitNexus)**

  Run: `node .gitnexus/run.cjs detect-changes --scope all --repo .` e reportar risco/símbolos.

- [ ] **Step 3: Validação manual no navegador (usuário)**

  Sem browser tool no ambiente. Pedir ao usuário para abrir `professor-dashboard.html` e confirmar:
  - dia com aula reage ao clique e ao Enter/Espaço;
  - modal abre listando os planos do dia (aluno, título, período, objetivo);
  - dia sem aula não abre nada;
  - Esc/✕/fundo fecham;
  - múltiplos planos no mesmo dia aparecem todos.

---

## Self-Review

1. **Spec coverage:** lista todos os planos do dia (A), campos aluno/título/período/objetivo, modal informativo só leitura, acessibilidade, sem inline — todos cobertos pelas Tasks 1-3.
2. **Step scan:** cada step permite escrever uma coisa razoável; nenhum carrega mais que isso.
3. **Type consistency:** IDs do Task 1 batem com os consumidos no Task 2; nomes de função consistentes (`obterPlanosDoDia`, `nomeAlunoPorId`, `abrirModalAula`, `fecharModalAula`); classes do Task 2 batem com as definidas no Task 3.
4. **Review Focus:** cada linha da tabela tem task owner.
5. **Proportion:** plano proporcional a uma mudança pequena (3 tasks de código + 1 de verificação).

**Plan complete and saved to `docs/superpowers/plans/2026-12-24-modal-detalhe-aula-calendario.md`.**