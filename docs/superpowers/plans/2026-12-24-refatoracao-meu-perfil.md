# Refatoração "Meu Perfil" — Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans (native). Steps use checkbox (`- [ ]`).

**Goal:** Refatorar `professor-perfil.html` (avatar com iniciais dinâmicas, layout 2 colunas, nome read-only estilizado, botão "Salvar" inteligente) mantendo paleta escura+laranja e as funcionalidades existentes (salvar, feedback, foto, privacidade).

**Architecture:** Layout `.spr-perfil-layout` (grid resumo|form no desktop, 1 coluna no mobile). Avatar em CSS puro com iniciais de `nomeSocial || nome` (atualiza ao vivo); foto gerenciada via JS (`fotoPerfilAtual`) com "Remover foto". Formulário com grade de 2 colunas + toggle + bloco Segurança ("Alterar senha" → mensagem "em breve"). Botão Salvar desabilitado até haver mudanças.

**Tech Stack:** HTML5, CSS BEM `spr-perfil-*` + tokens `--pd-*`, JS vanilla. Sem framework de testes.

**Spec:** Aprovado em conversa (opção "Sim, pode construir" + "Alterar senha → mensagem em breve").

## Global Constraints

- Arquivos: `professor-perfil.html`, `css/professor-formularios.css`, `js/professor-perfil.js`.
- Paleta escura+laranja; zero estilos inline novos; salvamento/feedback/foto/privacidade intactos.
- GitNexus: `impact` antes de editar; `detect-changes` antes de commitar.
- Compatibilidade: campos `perfil-nome`, `perfil-nome-social`, `perfil-email`, `perfil-celular`, `perfil-visivel-alunos`, `perfil-foto-input`, `perfil-foto-preview`, `btn-perfil-salvar`, `btn-perfil-cancelar`, feedbacks — IDs preservados.

## Tasks

### Task 1: HTML — layout 2 colunas + resumo + grade de campos + Segurança
- [ ] 1.1 Envolver o conteúdo num `.spr-perfil-layout` (grid 2 colunas).
- [ ] 1.2 Coluna esquerda `.spr-perfil-resumo`: avatar (`.spr-perfil-avatar` com img `perfil-foto-preview` + span `perfil-foto-iniciais`), nome (`perfil-resumo-nome`), cargo (`perfil-resumo-cargo`), label "Alterar foto" (para `perfil-foto-input`) + botão `btn-remover-foto` (spr-hidden).
- [ ] 1.3 Coluna direita `<form>`: grade `.spr-perfil-grid-campos` (Nome read-only | Nome Social; E-mail | Celular), toggle, bloco Segurança (`btn-alterar-senha`), feedback, ações.
- [ ] 1.4 Nome read-only: wrapper `.spr-perfil-campo-readonly` com ícone cadeado + link "Como alterar meu nome?" compacto.
- [ ] 1.5 `btn-perfil-salvar` começa com `disabled` + classe opaca.

### Task 2: CSS — layout, resumo, avatar, grade, read-only, segurança
- [ ] 2.1 `.spr-perfil-layout` (grid `minmax(0,300px) minmax(0,1fr)`; 1 coluna ≤900px).
- [ ] 2.2 `.spr-perfil-resumo` (card), `.spr-perfil-avatar` (maior, circular), `.spr-perfil-foto-iniciais` (laranja), `.spr-perfil-foto` (object-fit cover).
- [ ] 2.3 `.spr-perfil-grid-campos` (2 colunas; 1 no mobile), `.spr-perfil-campo-readonly` (fundo escuro, borda sutil, cursor default, cadeado), `.spr-perfil-link-nome` (compacto).
- [ ] 2.4 `.spr-perfil-seguranca` (bloco discreto), `.spr-perfil-btn-foto` / `.spr-perfil-btn-remover`.
- [ ] 2.5 `.spr-prof-dashboard__modal-btn--primario:disabled` opaco (ou `.spr-btn-desabilitado`).

### Task 3: JS — iniciais dinâmicas, foto (upload/remover), botão inteligente, segurança
- [ ] 3.1 Estado `fotoPerfilAtual` (dataURL|null); `atualizarAvatarPerfil()` (mostra foto ou iniciais de `nomeSocial||nome`); atualiza `perfil-resumo-nome`/`cargo`.
- [ ] 3.2 Iniciais ao vivo: listener `input` no `perfil-nome-social` → `atualizarAvatarPerfil()`.
- [ ] 3.3 Upload: seta `fotoPerfilAtual`, mostra foto, marca sujo + habilita Salvar, mostra "Remover foto".
- [ ] 3.4 Remover foto: `fotoPerfilAtual = null`, mostra iniciais, marca sujo + habilita Salvar, esconde "Remover foto".
- [ ] 3.5 Botão inteligente: `btnPerfilSalvar.disabled = true` inicial; habilita em qualquer mudança (input/foto); desabilita após salvar com sucesso; reabilita em erro.
- [ ] 3.6 Submit: grava `usuarios[idx].foto = fotoPerfilAtual || null`; mantém feedback/loading.
- [ ] 3.7 "Alterar senha": clique → mensagem discreta ("em breve") via feedback ou toast inline.
- [ ] 3.8 Cancelar/reset: desabilita Salvar de novo + atualiza avatar.

### Task 4: Verificação
- [ ] 4.1 `node --check js/professor-perfil.js`.
- [ ] 4.2 Varredura de classes (novas `spr-perfil-*` definidas; 0 órfãs minhas).
- [ ] 4.3 `detect-changes --scope all` → risco.
- [ ] 4.4 Validação manual no navegador (usuário).

## Self-Review
1. **Spec coverage:** iniciais dinâmicas, layout 2 colunas, nome read-only, botão inteligente, Segurança/"em breve" — todos nas tasks.
2. **Type consistency:** IDs preservados; `fotoPerfilAtual` consistente entre upload/remover/save.
3. **Review Focus:** compatibilidade de dados (foto, nomeSocial) e botão inteligente cobertos.
4. **Proportion:** proporcional a um refactor de tela única.