# Sprint — Plataforma de Aulas

Aplicação web para gestão de aulas particulares, conectando professores e alunos. O professor acompanha alunos, planos de aula, pagamentos, playlists e perfil em um painel único; o aluno acessa suas aulas, trilhas de estudo e progresso.

**Demo online:** https://murionet.github.io/sprintapp_v1/  
**Repositório:** https://github.com/murionet/sprintapp_v1

> Aplicação estática (HTML, CSS e JavaScript puros), sem etapa de build. O deploy é feito automaticamente no GitHub Pages a cada push na branch `main`.

---

## Funcionalidades

### Professor
- **Dashboard:** visão geral com KPIs, próximas aulas, lista de alunos e calendário mensal com marcação de planos de aula.
- **Matrículas:** cadastro, edição e exclusão de alunos vinculados ao professor (exclusão com confirmação e soft delete de vínculo, planos e playlists, removendo o aluno de todas as telas — Dashboard, Planos, Playlists e Financeiro).
- **Detalhe da aula:** clique em um dia do calendário para ver os planos daquele dia em um modal acessível.
- **Planos de aula:** criação de planos por aluno com período em dia único ou intervalo, selecionados em calendário visual próprio.
- **Financeiro:** registro de pagamentos com seletor visual de data, competência mensal, histórico e comprovantes em IndexedDB.
- **Playlists:** organização de playlists de vídeos por aluno.
- **Perfil:** dados do professor, avatar com iniciais dinâmicas e preferências.

### Aluno e acesso
- Autenticação e cadastro (Firebase Auth quando configurado; modo local de desenvolvimento com `localStorage` quando não configurado).
- Códigos de convite para vínculo entre professor e aluno.
- Área do aluno com aulas, trilhas de estudo, progresso e perfil.

### Qualidade de interface
- Layout responsivo com sidebar, topbar e modais acessíveis (focus trap, retorno de foco, fechamento por `Esc`/clique fora).
- Componente compartilhado de seletor de data (`js/seletor-data.js` + `css/seletor-data.css`) com navegação por teclado e sem bugs de fuso horário.
- Feedback de ações via toast.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Front-end | HTML5, CSS3 (BEM + design tokens), JavaScript ES Modules (vanilla) |
| Persistência local | `localStorage` e `IndexedDB` |
| Back-end opcional | Firebase Auth + Cloud Firestore (SDK modular via CDN) |
| Deploy | GitHub Pages (branch `main`, raiz do projeto, `.nojekyll`) |
| CI | GitHub Actions (validação de sintaxe dos módulos JavaScript) |

Sem frameworks, bundlers ou dependências npm — basta servir os arquivos estáticos.

---

## Estrutura do projeto

```text
.
├── index.html                  # Tela de carregamento → redireciona para auth.html
├── auth.html / cadastro.html   # Autenticação e criação de conta
├── professor-*.html            # Telas do professor (dashboard, planos, financeiro, playlists, perfil)
├── aluno-home.html / aula.html / trilha.html / perfil.html / configuracoes.html
├── css/                        # Tokens, base, componentes e estilos por tela
├── js/
│   ├── professor-*.js          # Lógica das telas do professor
│   ├── seletor-data.js         # Seletor de data compartilhado
│   ├── guard.js / router.js    # Proteção de rotas e navegação
│   ├── config/firebase.js      # Configuração do Firebase (placeholders)
│   └── services/               # Serviços de domínio (alunos, vínculos, trilhas etc.)
├── docs/
│   ├── reviews/                # Avaliações de UI/UX
│   └── superpowers/            # Planos e especificações de engenharia
├── relatorios/                 # Relatório de auditoria e refinamento (MD + HTML)
├── .github/workflows/          # CI de validação estática
├── firestore.rules             # Regras de segurança do Firestore
├── firebase.json               # Configuração de hosting/emuladores Firebase
├── env.template                # Modelo de variáveis de ambiente
└── .nojekyll                   # Publicação direta dos arquivos estáticos no Pages
```

---

## Rodando localmente

Não há dependências para instalar. Sirva a raiz do projeto com qualquer servidor HTTP estático:

```bash
# Opção 1 — Python
python -m http.server 8080

# Opção 2 — Node.js
npx serve .
```

Depois abra `http://localhost:8080`. O `index.html` redireciona para `auth.html`.

> Abrir os arquivos diretamente com `file://` não funciona porque o projeto usa ES Modules (`import`/`export`), que exigem HTTP.

### Modo local (sem Firebase)

As chaves em `js/config/firebase.js` são placeholders. Nesse estado, o app roda em **modo offline/local**:
- autenticação de desenvolvimento via `localStorage` (`sprint_auth_dev`, `sprint_usuario_dev`);
- dados de alunos, vínculos, planos, pagamentos, progresso e playlists em chaves `sprint_*` do `localStorage`;
- comprovantes de pagamento no IndexedDB `sprint_financeiro_db` (store `comprovantes`).

Para ativar o Firebase real, preencha `firebaseConfig` em `js/config/firebase.js` (referência em `env.template`) e autorize o domínio de produção no Firebase Console. As chaves do SDK web são públicas por natureza; as regras de acesso ficam em `firestore.rules`.

---

## Deploy (GitHub Pages)

- **URL:** https://murionet.github.io/sprintapp_v1/
- **Origem:** branch `main`, diretório raiz (`/`), com `.nojekyll`.
- **Fluxo:** todo push na `main` dispara automaticamente o deploy do GitHub Pages.

```bash
git checkout main
git pull origin main
# ... alterações ...
git add .
git commit -m "feat(escopo): descrição da alteração"
git push origin main
```

---

## Qualidade e documentação

- **CI:** `.github/workflows/ci.yml` executa `node --input-type=module --check` em todos os módulos JavaScript a cada push/PR na `main`.
- **Auditoria das telas do professor:** [relatorios/auditoria-professor-sprint.md](relatorios/auditoria-professor-sprint.md) · [versão HTML](relatorios/auditoria-professor-sprint.html)
- **Avaliação de UI/UX:** [docs/reviews/ASSESSMENT-A.md](docs/reviews/ASSESSMENT-A.md)
- **Planos de engenharia:** [docs/superpowers/plans](docs/superpowers/plans)
- **Especificações:** [docs/superpowers/specs](docs/superpowers/specs)

### Checklist antes de abrir um PR
1. `node --input-type=module --check < arquivo.js` sem erros em todos os JS alterados.
2. Fluxo testado em navegador (idealmente em viewport desktop e mobile).
3. Sem caminhos absolutos (`/css/...`): o Pages publica o projeto no subcaminho `/sprintapp_v1/`.
4. Sem dados sensíveis ou arquivos locais (`env`, `.env`, `.gitnexus/`, `.superpowers/`).
