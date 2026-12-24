# ASSESSMENT A — Revisão UI/UX (Comando `critique`, skill `impeccable`)

**Projeto:** Sprint App — plataforma de aulas para professores
**Alvos:** `professor-planos.html` (principal) e `professor-perfil.html` (principal)
**Referências v2:** `professor-dashboard.html`, `professor-playlists.html`, `professor-financeiro.html`
**Modo:** Operate (dashboard/app do professor — tarefas concretas)
**Status:** Primeira execução. Não há PRODUCT.md nem `.impeccable/`.

---

## 1. Design specificity verdict

**O trabalho NÃO parece autorado para este produto. É intercambiável de categoria.**

Justificativa: `professor-planos.html` e `professor-perfil.html` carregam a casca v2 (sidebar, topbar, classes `spr-prof-dashboard__*`) mas preenchem o interior com padrões genéricos de "formulário qualquer um": títulos duplicados (`<h1>` na topbar e outro `<h1>` idêntico dentro de `<main>`), ícones emoji (`📝`, `📋`, `👤`) como únicos identificadores de seção, estilos inline espalhados por ~30 atributos `style=`, avatar `P`, nome `Professor`, role `Professor` — dados de placeholder que não pertencem a um produto de aulas. Não há nada aqui que remeta a "planos de aula vinculados a aluno" ou "gestão de perfil de docente" além do texto das labels. As referências v2 (dashboard, playlists, financeiro) mostram o oposto: dados reais ("Julia Eduarda", "Docente • Inglês"), estados vazios orientados, modais com cabeçalho e botão fechar, regiões `aria-live` para erro/sucesso. Planos e Perfil parecem cópias locais de um template de formulário, não telas do Sprint. Uma equipe de outra categoria (saúde, imóveis, contabilidade) poderia usar o mesmo HTML trocando só as labels.

---

## 2. Nielsen's 10 heuristics (score 0–4)

| # | Heurística | Score | Justificativa curta | Findings (<4) |
|---|------------|-------|---------------------|---------------|
| 1 | Visibility of system status | 2 | Estado ativo do menu existe (`aria-current`), mas salvar/planejar dá zero feedback: sem loading, sem sucesso, sem erro. Usuário chuta se funcionou. | F1, F11 |
| 2 | Match between system and real world | 3 | Linguagem majoritariamente em português comum ("Planos de Aula", "Celular / WhatsApp", "Pix"), mas "Nome social" sem contexto e sidebar diz "Professor" (genérico, não real). | F3, F8 |
| 3 | User control and freedom | 2 | Botões Cancelar e link Voltar existem, mas não há desfazer, confirmação de descarte de formulário modificado, nem caminho para alterar o nome bloqueado. | F6, F15 |
| 4 | Consistency and standards | 2 | Planos/Perfil divergem das referências v2: cabeçalho duplicado, classes vs estilos inline, IDs de menu sufixados (`menu-dashboard-planos`), ausência da nota de rodapé da sidebar. | F2, F5, F9, F12 |
| 5 | Error prevention | 2 | Campos `required`, `<input type=date>`, `<input type=month>` ajudam, mas não há validação de intervalo ("Até" antes de "De"), não há fallback se o select de aluno não carregar, não há confirmação de cancelamento. | F10, F11, F15 |
| 6 | Recognition rather than recall | 3 | Labels visíveis nos campos, ícones com rótulo de texto na topbar, helper texts inline. Perde ponto por ícones emoji sem alternativa e sidebar sem dados reais do usuário. | F3, F14 |
| 7 | Flexibility and efficiency of use | 1 | Sem atalhos de teclado, sem Enter para submeter, sem Esc para cancelar/fechar, sem ações em lote, sem itens recentes. Alex não tem caminho rápido. | F13 |
| 8 | Aesthetic and minimalist design | 2 | Sistema de cores (papaya) consistente, mas estilos inline competem com o CSS, dois h1 por tela, emoji misturado com SVG, "Voltar" disfarçado de botão. | F2, F5, F14 |
| 9 | Help users recognize, diagnose, recover from errors | 1 | Nenhuma mensagem de erro visível nos formulários alvo. Sem `role="alert"`, sem texto próximo ao campo, sem preservação de trabalho ao falhar. | F1, F6, F14 |
|10 | Help and documentation | 1 | Apenas helper texts pontuais. Sem busca de ajuda, sem tooltips, sem onboarding, sem orientação em estados vazios. | F4, F8 |

**Média alvo:** ~1,9 de 4. Abaixo do aceitável para um dashboard em produção.

---

## 3. Cognitive load checklist (8 itens)

| # | Item | Resultado | Comentário |
|---|------|-----------|------------|
| 1 | Single focus | FAIL | Planos exibe formulário + lista + link "Voltar" competindo; Perfil exibe foto, nome, e-mail, celular, toggle, ações — tudo ao mesmo tempo, sem foco primário claro. |
| 2 | Chunking (≤4 itens por grupo) | PASS | Grupos de formulário respeitam o limite (aluno, título, descrição, período, ações). |
| 3 | Grouping (proximidade/borda/fundo) | FAIL | Os grupos usam apenas `<div>` com `spr-prof-dashboard__modal-grupo` (margin-bottom) sem borda/fundo que sinalize pertencimento; o grupo "Período" é um flex inline sem container visual. |
| 4 | Visual hierarchy | FAIL | Dois `<h1>` idênticos por tela; tudo tem o mesmo peso visual; nada guia o olhar para a ação principal. |
| 5 | One thing at a time | FAIL | Todos os campos ficam expostos de uma vez; não há progressão nem seções colapsáveis; Jordan não sabe por onde começar. |
| 6 | Minimal choices (≤4 por ponto de decisão) | PASS | Selects curtos; ações limitadas a Cancelar/Salvar. |
| 7 | Working memory (sem lembrar de tela anterior) | FAIL | O select "Aluno" de Planos só é preenchido por JS (comentário na linha 166); se vier do Dashboard, não há contexto de qual aluno foi selecionado antes. |
| 8 | Progressive disclosure | FAIL | Complexidade toda à vista: Perfil mostra foto, nome, nome social, e-mail, celular, toggle de privacidade de uma só vez; sem revelar conforme necessário. |

**Falhas: 6 de 8 → COGNITIVE LOAD: ALTO** (rubrica: 4+ falhas = alto, fix crítico necessário).

---

## 4. Emotional journey

**Peak-end rule:** O momento de pico deveria ser o clique em "Salvar Plano de Aula" / "Salvar Alterações". Hoje esse pico é uma parede: o botão muda de estado? Não se sabe. Não há toast, não há confirmação inline, não há alteração na lista. O usuário termina a interação em ansiedade ("salvou? não salvou?"). Segundo o peak-end rule, a memória da sessão será definida por esse final vazio, e não pelas partes que funcionam.

**Emotional valleys:**
1. **Estado vazio de "Planos Criados"** (`#cards-planos`, linha 211): apenas um comentário HTML `<!-- Cards preenchidos por JS -->`. Usuário vê espaço branco. Nenhum ícone, nenhum título de vazio, nenhum CTA. Vale de abandono.
2. **Sidebar genérica:** avatar `P`, nome `Professor`, role `Professor`. O usuário não se reconhece no próprio produto. Vale de identidade.
3. **Nome bloqueado** (Perfil, linha 173): input `readonly` com aviso "Nome não pode ser alterado (definido no cadastro)" — sem caminho, sem suporte, sem alternativa. Vale de impotência.

**Reassurance em momentos de alto risco:**
- Toggle "Meus alunos podem ver meu contato (e-mail e celular)" (Perfil, linhas 199–203): decisão de privacidade de alto risco sem nenhum texto de ajuda, ícone de informação ou reafirmação do que acontece ao marcar/desmarcar.
- Salvar dados do perfil e salvar plano de aula: ações de escrita sem confirmação de sucesso.
- Cancelar após preencher formulário (linhas 198 e 206): descarte silencioso, sem aviso de perda de dados.

---

## 5. Forças específicas (o que funciona e por quê)

1. **Casca de layout v2 consistente entre as 5 telas.** Sidebar fixa, topbar com menu + sair, área principal com container: planos e perfil herdam a estrutura das referências (dashboard, playlists, financeiro). Isso dá ao usuário um modelo mental de navegação que não precisa reaprender ao trocar de tela.
2. **Campos de formulário com labels explícitas e `required` em pontos críticos.** "Aluno", "Título da Aula", "E-mail", "Celular" têm label visível e validação nativa do navegador. Evita submissão de dados obrigatórios vazios e reduz erros de preenchimento.
3. **Helper texts contextuais em Planos.** O texto abaixo do intervalo de datas ("Escolha o intervalo da semana… O calendário do Dashboard marcará todos os dias do período") explica consequência de uma ação — isso é bom design de operação e reduz ligações de suporte.

---

## 6. Personas — walkthrough da ação primária com red flags

### Alex — Impatient Power User
**Ação primária:** criar um plano de aula e salvar em menos de 60 segundos.

**Red flags (elementos exatos):**
- Nenhum atalho de teclado: sem `Enter` para submeter `#form-plano-aula`, sem `Esc` para cancelar (linhas 198–199). Alex é forçado a usar o mouse.
- O select "Aluno" (`#plano-aluno`, linha 164) só é populado por JS. Sem indicador de carregamento, Alex clica e vê lista vazia — pensa que está quebrado, abandona.
- Nenhuma ação em lote: não há "duplicar plano", "salvar como rascunho" ou teclas de atalho para campos frequentes.
- Botão "Salvar Plano de Aula" (linha 199) não muda de estado ao clicar. Alex clica duas vezes por incerteza.

### Sam — Accessibility-Dependent User (teclado + leitor de tela)
**Ação primária:** atualizar e-mail e celular no perfil e salvar.

**Red flags (elementos exatos):**
- Input de foto oculto com `spr-sr-only` (linha 160) cujo rótulo é apenas o emoji `📷` (linha 162), sem texto acessível. Um leitor de anuncia "botão, sem rótulo" ou lê o emoji; Sam não sabe que ali envia foto.
- Nenhuma região `aria-live` / `role="alert"` nos formulários. Se o salvamento falhar, o leitor de tela não anuncia erro. Sam submete e não sabe por que nada acontece.
- Ícones emoji (`📝` linha 141, `📋` linha 208, `👤` linha 141 de perfil) são lidos como caracteres por leitores de tela, poluindo a navegação.
- Não há confirmação visual de foco (`:focus-visible`) garantida pelos estilos inline; Sam navega por abtação e não sabe onde está.

### Jordan — Confused First-Timer
**Ação primária:** criar o primeiro plano de aula vinculado a um aluno.

**Red flags (elementos exatos):**
- Seção "Planos Criados" (`#cards-planos`, linha 211) mostra nada além do comentário de JS. Jordan não sabe se precisa cadastrar aluno primeiro ou se algo falhou. Sem estado vazio, sem CTA, sem orientação.
- Dois `<h1>` "Planos de Aula" (linhas 119 e 140). Jordan não sabe qual é o título verdadeiro da página.
- Label "Selecione o aluno" com select vazio até o JS rodar (linha 166). Jordan interpreta como erro da plataforma.
- Link "← Voltar ao Dashboard" (linha 151) está estilizado como botão de ação secundária, confundindo navegação com ação do formulário.
- Após salvar, nenhuma mensagem de confirmação. Jordan recarrega a página para checar se o plano ficou.

---

## 7. Findings (F1 … F1n — sem agrupar, sem limite)

### F1 — P0 — Sem feedback de salvamento nos formulários
**Heurísticas:** 1 (Visibility of system status), 9 (Error recovery)
**Localização:** `professor-planos.html` — `#form-plano-aula` (linhas 161–201); `professor-perfil.html` — `#form-perfil-professor` (linhas 149–209)
**O que está errado:** Clicar em "Salvar Plano de Aula" ou "Salvar Alterações" não produz loading, não exibe mensagem de sucesso, não exibe erro, não altera nenhuma lista. Não existe região `role="alert"` nem `role="status"`. O usuário não sabe se a ação funcionou.
**Fix concreto:** Adicionar ao final de cada formulário um `<div role="status" class="...sucesso" spr-hidden>` e um `<div role="alert" class="...erro" spr-hidden>`. No botão submit, adicionar estado `spr-btn--carregando` (classe já existe em `components.css`) durante o submit, restaurar texto ao fim, e exibir a região correspondente com mensagem em português simples ("Plano salvo com sucesso" / "Não foi possível salvar. Tente novamente").

### F2 — P1 — Cabeçalho de página duplicado (dois h1 idênticos)
**Heurísticas:** 4 (Consistency), 8 (Aesthetic)
**Localização:** `professor-planos.html` — h1 topbar (linha 119) e h1 seção (linha 140); `professor-perfil.html` — h1 topbar (linha 119) e h1 seção (linha 140)
**O que está errado:** Cada tela exibe o mesmo `<h1>` duas vezes (topbar e dentro de `<main>`), com o mesmo subtítulo repetido (linhas 120–123 e 144–146). Quebra hierarquia visual; o usuário não sabe qual é o título real.
**Fix concreto:** Remover o bloco de header duplicado dentro de `<main>` (linhas 139–147). Manter apenas a topbar como título da página. Se necessário, usar `<h2>` para seções internas.

### F3 — P1 — Sidebar com identidade genérica "Professor"
**Heurísticas:** 1 (Visibility of system status), 2 (Match system/real world)
**Localização:** `professor-planos.html` linhas 33–37; `professor-perfil.html` linhas 33–37
**O que está errado:** Avatar exibe letra `P`, nome exibe `Professor`, role exibe `Professor`. As referências v2 exibem dados reais ("Julia Eduarda", "Docente • Inglês", avatar `JE`). Além disso, falta o `<p class="spr-prof-dashboard__menu-nota">Sprint · Plataforma de aulas</p>` presente nas referências (linha 89 do dashboard).
**Fix concreto:** Injetar nome real do professor logado, iniciais no avatar e role real (ex.: "Docente • Inglês"). Adicionar a nota de rodapé da sidebar para fechar o bloco de marca.

### F4 — P1 — Lista de planos sem estado vazio
**Heurísticas:** 10 (Help and documentation), 8 (Aesthetic)
**Localização:** `professor-planos.html` — `#cards-planos` (linha 211)
**O que está errado:** A seção "Planos Criados" contém apenas o comentário `<!-- Cards preenchidos por JS -->`. Não há markup de estado vazio com ícone, título, descrição e CTA, ao contrário de playlists (`#play-lista-vazio`, linha 264) e financeiro (`#fin-historico-vazio`, linha 310).
**Fix concreto:** Adicionar bloco de estado vazio (`spr-prof-dashboard__estado-vazio` ou padrão das referências) com ícone, título "Nenhum plano de aula ainda", descrição orientando a preencher o formulário acima, e link/botão para o formulário.

### F5 — P2 — Estilos inline em vez de classes do design system v2
**Heurísticas:** 4 (Consistency)
**Localização:** `professor-planos.html` (~30 atributos `style=`); `professor-perfil.html` (~20 atributos `style=`)
**O que está errado:** Planos e Perfil usam estilos inline para `max-width`, `margin`, `padding`, `font-size`, `color`, `display:flex`, `gap`, em vez das classes CSS que dashboard/playlists/financeiro usam (`spr-prof-dashboard__secao`, `spr-play-card`, `spr-fin-card`, etc.). Isso rompe o sistema de design, impede temas consistentes e gera divergência visual entre telas.
**Fix concreto:** Migrar todos os `style=` para classes do `professor-dashboard.css` / `components.css`, criando classes utilitárias se necessário. Zero `style=` nos HTMLs alvo.

### F6 — P2 — Nome bloqueado sem caminho de alteração
**Heurísticas:** 3 (User control), 9 (Error recovery)
**Localização:** `professor-perfil.html` — input `#perfil-nome` (linha 173) e aviso (linhas 174–176)
**O que está errado:** O campo Nome Completo é `readonly` com aviso "Nome não pode ser alterado (definido no cadastro)". Não há link para suporte, não há explicação de como solicitar mudança, não há motivo visível. Jordan fica preso; Sam não entende por que o campo não digita.
**Fix concreto:** Manter o campo desabilitado, mas adicionar um link "Como alterar meu nome?" ou um botão secundário "Solicitar alteração" que abra um canal de suporte, com texto claro sobre o motivo (cadastro institucional).

### F7 — P2 — Upload de foto sem nome acessível (Sam)
**Heurísticas:** 9 (Error recovery), acessibilidade
**Localização:** `professor-perfil.html` — input `#perfil-foto-input` (linha 160) e label (linhas 161–163)
**O que está errado:** O input de arquivo está oculto com `spr-sr-only` e o label que o aciona exibe apenas o emoji `📷`, sem texto acessível nem `aria-label`. Usuário de leitor de tela não sabe que aquele controle envia foto de perfil.
**Fix concreto:** Substituir o emoji por um `<span class="spr-sr-only">Enviar foto de perfil</span>` ou adicionar `aria-label="Enviar foto de perfil"` ao label/trigger, mantendo o emoji apenas decorativo com `aria-hidden="true"`.

### F8 — P1 — Toggle de privacidade sem reassurance ou ajuda
**Heurísticas:** 2 (Match system/real world), 5 (Error prevention)
**Localização:** `professor-perfil.html` — toggle `#perfil-visivel-alunos` (linhas 199–203)
**O que está errado:** Toggle de alto risco ("Meus alunos podem ver meu contato (e-mail e celular)") sem texto de ajuda, sem ícone de informação, sem explicação de quem vê os dados e em que contexto. Decisão de privacidade tomada às cegas.
**Fix concreto:** Adicionar `<span class="spr-prof-dashboard__modal-ajuda">` abaixo do toggle explicando: "Seu e-mail e celular ficam visíveis apenas para alunos vinculados a você. Desmarque para ocultar de todos."

### F9 — P2 — Link "Voltar" disfarçado de botão de ação
**Heurísticas:** 4 (Consistency)
**Localização:** `professor-planos.html` — linha 151 (`<a>` com classes `spr-prof-dashboard__modal-btn spr-prof-dashboard__modal-btn--secundario`)
**O que está errado:** Um elemento de navegação (`<a href="professor-dashboard.html">`) usa classes de botão de formulário secundário. Mistura navegação com ação, confundindo Jordan e quebrando a convenção de que botão = ação na página atual.
**Fix concreto:** Estilizar o "Voltar ao Dashboard" como link de navegação padrão (sem classes de botão) ou mover para um local de navegação claro, fora do fluxo de ações do formulário.

### F10 — P2 — Sem validação de intervalo de datas ("Até" antes de "De")
**Heurísticas:** 5 (Error prevention)
**Localização:** `professor-planos.html` — `#plano-data-inicio` (linha 185) e `#plano-data-fim` (linha 189)
**O que está errado:** Dois inputs `type=date` independentes, sem vínculo. O usuário pode selecionar "Até" anterior a "De", e o formulário ainda assim é submetido (o helper apenas explica o calendário, não impede o erro).
**Fix concreto:** Definir `min` do campo "Até" com o valor de "De" via JS e `max` do campo "De" com o valor de "Até", além de mensagem de erro inline se o intervalo for inválido no submit.

### F11 — P2 — Select "Aluno" vazio sem fallback ou estado de carregamento
**Heurísticas:** 1 (Visibility of system status), 9 (Error recovery)
**Localização:** `professor-planos.html` — `#plano-aluno` (linha 164) e comentário (linha 166)
**O que está errado:** O select começa com uma única opção placeholder e o comentário diz "Opções preenchidas por JS". Se o JS falhar ou demorar, o usuário vê lista vazia, sem spinner, sem mensagem, sem alternativa.
**Fix concreto:** Adicionar estado de carregamento no select (ou spinner próximo) enquanto o JS carrega, e mensagem de estado vazio ("Não foi possível carregar alunos. Verifique sua conexão") se a lista permanecer vazia após o carregamento.

### F12 — P3 — IDs de menu inconsistentes entre páginas
**Heurísticas:** 4 (Consistency)
**Localização:** `professor-planos.html` (linhas 44, 53, 62, 72, 81 — IDs sufixados `-planos`); `professor-perfil.html` (sufixos `-perfil`); dashboard/playlists/financeiro usam IDs sem sufixo (`menu-dashboard`, `menu-playlists`…)
**O que está errado:** Cada página alvo sufixa os IDs dos itens de menu (`menu-dashboard-planos`, `menu-playlists-planos`, etc.), enquanto as referências v2 usam IDs fixos. Quebra testes automatizados e qualquer JS compartilhado que busque por ID.
**Fix concreto:** Padronizar IDs sem sufixo de página em todas as telas v2 (`menu-dashboard`, `menu-playlists`, `menu-planos`, `menu-financeiro`, `menu-perfil`).

### F13 — P2 — Sem atalhos de teclado nem aceleradores (Alex)
**Heurísticas:** 7 (Flexibility and efficiency)
**Localização:** `professor-planos.html` e `professor-perfil.html` — formulários inteiros
**O que está errado:** Não há `Enter` para submeter formulário, não há `Esc` para cancelar/fechar, não há acesskeys, não há navegação por atalhos entre seções. Alex não pode completar a tarefa com eficiência.
**Fix concreto:** Adicionar listener de `keydown` nos formulários: `Enter` submete (quando não está em textarea), `Esc` foca o botão Cancelar ou limpa o formulário, com indicação visual dica de atalho.

### F14 — P1 — Ícones emoji sem alternativa acessível
**Heurísticas:** 6 (Recognition), 9 (acessibilidade/Sam)
**Localização:** `professor-planos.html` — `📝` (linha 141), `📋` (linha 208); `professor-perfil.html` — `👤` (linha 141)
**O que está errado:** Emojis usados como único identificador de seção são lidos como caracteres por leitores de tela ("emoji documento", "emoji lista", "emoji pessoa"), adicionando ruído sem significado semântico.
**Fix concreto:** Substituir por SVG com `aria-hidden="true"` e um `<span class="spr-sr-only">` com o texto da seção, ou manter o emoji com `aria-hidden="true"` e adicionar texto visível descritivo ao lado.

### F15 — P2 — Botão Cancelar sem confirmação de descarte
**Heurísticas:** 3 (User control), 5 (Error prevention)
**Localização:** `professor-planos.html` — `#btn-plano-cancelar` (linha 198); `professor-perfil.html` — `#btn-perfil-cancelar` (linha 206)
**O que está errado:** Após preencher campos, clicar em Cancelar descarta tudo silenciosamente, sem aviso de perda de dados. Não há `onsubmit` de confirmação nem `beforeunload` para proteção.
**Fix concreto:** Adicionar detecção de formulário modificado (`dirty` state); se houver alterações não salvas, exibir confirmação ("As alterações não salvas serão perdidas. Deseja mesmo cancelar?") antes de permitir o cancelamento ou navegação.

---

## 8. Perguntas provocativas (para a equipe/produto)

1. Por que `professor-planos.html` e `professor-perfil.html` duplicam o `<h1>` da topbar dentro de `<main>`, se as referências v2 não fazem isso?
2. Quem é responsável por preencher o select de alunos via JS, e qual é o plano de contingência quando esse script falhar ou atrasar?
3. Por que a sidebar ainda exibe dados de placeholder ("Professor", avatar "P") enquanto as outras telas v2 exibem dados reais? Isso está em produção ou é mock?
4. Onde estão os toasts/alertas de sucesso e erro? Nenhum dos dois formulários alvo tem região `aria-live` — isso foi esquecido ou é intencional?
5. Por que estilos inline substituem as classes do design system em exatamente as duas telas que foram "padronizadas com v2"? Quem aprovou esse desvio?
6. O toggle de visibilidade de contato (privacidade) foi revisado por alguém de LGPD/proteção de dados? Não há texto de ajuda nem confirmação antes de expor e-mail e celular dos alunos.
7. Existe um dono do sistema de design (CSS) que possa impedir que novos HTMLs entrem com `style=` espalhado?
8. Qual é a métrica de sucesso de "salvar plano de aula" se o usuário não recebe confirmação de que salvou?

---

**Fim do Assessment A. Pronto para síntese com Assessment B.**