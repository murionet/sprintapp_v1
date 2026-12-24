# Migração de Planos e Perfil para Layout v2 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Padronizar `professor-planos.html` e `professor-perfil.html` no mesmo layout v2 já usado por `professor-dashboard.html`, `professor-playlists.html` e `professor-financeiro.html`, corrigindo links quebrados (`href="#"`), adicionando botão de fechar menu na sidebar e removendo estilos inline, sem alterar nomes de arquivo nem IDs consumidos pelo JavaScript.

**Architecture:** Duas tarefas independentes (uma por arquivo HTML). Cada tarefa reescreve o HTML do arquivo-alvo copiando a estrutura v2 (sidebar fixa com botão fechar, overlay, topbar com `spr-prof-dashboard__topbar`, main com `spr-prof-dashboard__conteudo`) e preservando todos os `id` que o JS correspondente consome via `getElementById`. Nenhuma alteração nos arquivos JS nem CSS é necessária para esta primeira fase.

**Tech Stack:** HTML5, CSS (classes existentes em `css/professor-dashboard.css`, `css/components.css`, `css/base.css`), JavaScript existente (não modificado nesta fase).

**Spec:** Auditoria prévia dos 5 arquivos HTML + 5 arquivos JS + `js/guard.js` (contexto da conversa).

## Global Constraints

- Nomes de arquivo inalterados: `professor-planos.html`, `professor-perfil.html` (outros arquivos JS fazem `window.location.href` para esses nomes).
- Todos os `id` consumidos por `getElementById` nos JS correspondentes devem permanecer com os mesmos nomes e estarem presentes no HTML.
- Guard `iniciarGuarda('professor')` permanece inalterado no rodapé de cada arquivo.
- Estrutura v2 espelha exatamente `professor-dashboard.html` (mesmas classes BEM `spr-prof-dashboard__*`, mesma ordem de elementos: sidebar → overlay → principal → topbar → main → modais).
- Nenhum estilo `style="..."` inline no HTML migratório; uso exclusivo de classes CSS.
- Logo aponta para `professor-dashboard.html` (não `href="#"`).
- Botão "Sair" usa SVG padronizado + texto "Sair" (não emoji `🚪`).
- Botão de abrir menu usa hambúrguer SVG padronizado (não `☰ Menu`).
- Sidebar inclui botão `btn-fechar-menu` com SVG de fechar (não existe atualmente em planos/perfil).
- Classe do body: `spr-bg-base spr-prof-dashboard spr-prof-dashboard--v2` (adicionar `--v2`).
- IDs do `<main>` mantidos: `conteudo-prof-planos` e `conteudo-prof-perfil` (JS não consulta esses IDs, mas mantém para consistência).

## Review Focus

| Input / condição | Comportamento esperado | Task owner |
|---|---|---|
| `getElementById` falhar em qualquer ID do JS (planos.js / perfil.js) | Erro de runtime, tela não funciona | Tarefa 1 e 2 (verificação de IDs) |
| Uso em mobile, sidebar aberta | Botão de fechar menu visível e funcional | Tarefa 1 e 2 (botão fechar) |
| Clique no logo | Navega para `professor-dashboard.html` | Tarefa 1 e 2 (href corrigido) |
| Clique em "Sair" | Executa logout (via JS existente) | Tarefa 1 e 2 (botão sair preservado) |
| Guard de role executado | Bloqueia acesso sem role professor | Inalterado (guard.js não modificado) |

---

### Task 1: Migrar professor-planos.html para layout v2

**Files:**
- Modify: `professor-planos.html`

**Interfaces:**
- Consumes: IDs esperados por `js/professor-planos.js` (`btn-sair-prof-planos`, `btn-abrir-menu-planos`, `btn-menu-sair-planos`, `sidebar-prof-planos`, `overlay-menu-planos`, `form-plano-aula`, `plano-aluno`, `cards-planos`, `plano-titulo`, `plano-descricao`, `plano-data-inicio`, `plano-data-fim`, `btn-plano-cancelar`, `btn-plano-salvar`).
- Produces: HTML v2 com todos os IDs acima preservados, nenhuma regressão de navegação.

- [ ] **Step 1: Listar todos os IDs consultados por professor-planos.js**

  Ler `js/professor-planos.js` e extrair toda chamada `getElementById('...')`. Confirmar contra o HTML atual para garantir que nenhum será perdido.

- [ ] **Step 2: Reescrever professor-planos.html com estrutura v2**

  Substituir todo o conteúdo do `<body>` pela estrutura v2 (sidebar com botão fechar, overlay, principal com topbar e main), reutilizando o conteúdo do formulário de plano e da lista de planos, mas com classes CSS v2 e sem estilos inline. Manter o guard script e o import de `js/professor-planos.js` inalterados.

- [ ] **Step 3: Verificar que todos os IDs do JS estão presentes no HTML**

  Fazer grep de cada ID da Step 1 dentro do novo `professor-planos.html`. Todos devem aparecer exatamente uma vez.

- [ ] **Step 4: Verificar navegabilidade (links)**

  Confirmar: logo → `professor-dashboard.html`; botão voltar → `professor-dashboard.html`; botão sair mantido com ID `btn-sair-prof-planos`.

- [ ] **Step 5: Abrir no navegador e validar visualmente**

  Abrir `professor-planos.html` no navegador. Confirmar: sidebar renderiza, botão fechar existe, topbar usa `spr-prof-dashboard__topbar`, sem estilos inline visíveis, sem erros no console.

- [ ] **Step 6: Commit**

```bash
git add professor-planos.html
git commit -m "feat(professor): migra planos de aula para layout v2"
```

---

### Task 2: Migrar professor-perfil.html para layout v2

**Files:**
- Modify: `professor-perfil.html`

**Interfaces:**
- Consumes: IDs esperados por `js/professor-perfil.js` (`btn-sair-prof-perfil`, `btn-abrir-menu-perfil`, `btn-menu-sair-perfil`, `sidebar-prof-perfil`, `overlay-menu-perfil`, `form-perfil-professor`, `perfil-nome`, `perfil-nome-social`, `perfil-email`, `perfil-celular`, `perfil-visivel-alunos`, `perfil-foto-input`, `perfil-foto-preview`, `btn-perfil-salvar`).
- Produces: HTML v2 com todos os IDs acima preservados, nenhuma regressão de navegação.

- [ ] **Step 1: Listar todos os IDs consultados por professor-perfil.js**

  Ler `js/professor-perfil.js` e extrair toda chamada `getElementById('...')`. Confirmar contra o HTML atual para garantir que nenhum será perdido.

- [ ] **Step 2: Reescrever professor-perfil.html com estrutura v2**

  Substituir todo o conteúdo do `<body>` pela estrutura v2 (sidebar com botão fechar, overlay, principal com topbar e main), reutilizando o conteúdo do formulário de perfil (foto, nome, nome social, email, celular, toggle, botoes), mas com classes CSS v2 e sem estilos inline. Manter o guard script e o import de `js/professor-perfil.js` inalterados.

- [ ] **Step 3: Verificar que todos os IDs do JS estão presentes no HTML**

  Fazer grep de cada ID da Step 1 dentro do novo `professor-perfil.html`. Todos devem aparecer exatamente uma vez.

- [ ] **Step 4: Verificar navegabilidade (links)**

  Confirmar: logo → `professor-dashboard.html`; botão sair mantido com ID `btn-sair-prof-perfil`; link de dashboard funcional.

- [ ] **Step 5: Abrir no navegador e validar visualmente**

  Abrir `professor-perfil.html` no navegador. Confirmar: sidebar renderiza, botão fechar existe, topbar usa `spr-prof-dashboard__topbar`, preview de foto funciona, sem estilos inline visíveis, sem erros no console.

- [ ] **Step 6: Commit**

```bash
git add professor-perfil.html
git commit -m "feat(professor): migra perfil para layout v2"
```

---

## Self-Review

1. **Spec coverage:** Todas as inconsistências da auditoria (layout legado, href="#" do logo, ausência de botão fechar, estilos inline, emoji nos botoes) são cobertas pelas Tasks 1 e 2.
2. **Step scan:** Cada step permite escrever exatamente uma coisa razoável; nenhum step carrega mais do que isso.
3. **Type consistency:** IDs são strings; não há assinaturas de função cruzando tasks. Os IDs da Task 1 e Task 2 são distintos (sufixos -planos / -perfil), sem colisão.
4. **Review Focus:** Cada item da tabela tem um task owner definido (Tarefa 1 ou 2).
5. **Proportion:** O plano tem 2 tasks principais com steps granulares; não é um transcript do código.

**Plan complete and saved to `docs/superpowers/plans/2026-12-23-migracao-planos-perfil-v2.md`. Please review the plan. Does it capture what you want?**

Se aprovado, executo nativamente (esta sessão), task por task, com verificação após cada uma.