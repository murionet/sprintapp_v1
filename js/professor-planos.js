/**
 * @fileoverview js/professor-planos.js
 * Lógica da página de Planos de Aula (professor-planos.html).
 *
 * Responsabilidades:
 * - Carregar alunos cadastrados no dropdown.
 * - Criar plano de aula vinculado a um aluno.
 * - Listar planos existentes.
 *
 * ARQUITETURA:
 * - localStorage como banco simulado.
 */

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const btnSair = document.getElementById('btn-sair-prof-planos');
const btnAbrirMenu = document.getElementById('btn-abrir-menu-planos');
const btnMenuSair = document.getElementById('btn-menu-sair-planos');
const sidebar = document.getElementById('sidebar-prof-planos');
const overlayMenu = document.getElementById('overlay-menu-planos');

const formPlano = document.getElementById('form-plano-aula');
const selectAluno = document.getElementById('plano-aluno');
const cardsPlanos = document.getElementById('cards-planos');

// -------------------------------------------------------------------------
// localStorage
// -------------------------------------------------------------------------

const USERS_KEY = 'sprint_usuarios';
const ALUNOS_KEY = 'sprint_alunos';
const PLANOS_KEY = 'sprint_planos_aula';

function carregarUsuarios() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); } catch (_) { return []; }
}
function carregarAlunos() {
  try { return JSON.parse(localStorage.getItem(ALUNOS_KEY) || '[]'); } catch (_) { return []; }
}
function salvarAlunos(alunos) {
  try { localStorage.setItem(ALUNOS_KEY, JSON.stringify(alunos)); } catch (_) { }
}
function carregarPlanos() {
  try { return JSON.parse(localStorage.getItem(PLANOS_KEY) || '[]'); } catch (_) { return []; }
}
function salvarPlanos(planos) {
  try { localStorage.setItem(PLANOS_KEY, JSON.stringify(planos)); } catch (_) { }
}
function obterUsuarioLogado() {
  try {
    if (localStorage.getItem('sprint_auth_dev') !== 'true') return null;
    return JSON.parse(localStorage.getItem('sprint_usuario_dev') || 'null');
  } catch (_) { return null; }
}

// -------------------------------------------------------------------------
// Renderizadores
// -------------------------------------------------------------------------

function carregarAlunosNoDropdown() {
  if (!selectAluno) return;
  const usuario = obterUsuarioLogado();
  if (!usuario) return;

  const alunos = carregarAlunos().filter((a) => a.professorId === usuario.uid && a.ativo);
  selectAluno.innerHTML = '<option value="">Selecione o aluno</option>';

  alunos.forEach((aluno) => {
    const nomeExibicao = aluno.nomeSocial || aluno.nome;
    const option = document.createElement('option');
    option.value = aluno.id;
    option.textContent = `${nomeExibicao} (${aluno.telefone || 'sem telefone'})`;
    selectAluno.appendChild(option);
  });
}

function renderPlanos() {
  if (!cardsPlanos) return;
  cardsPlanos.innerHTML = '';

  const usuario = obterUsuarioLogado();
  if (!usuario) return;

  const planos = carregarPlanos().filter((p) => p.professorId === usuario.uid && p.ativo);
  const alunos = carregarAlunos();
  const alunosMap = {};
  alunos.forEach((a) => { alunosMap[a.id] = a; });

  if (planos.length === 0) {
    cardsPlanos.innerHTML = `
      <div class="spr-prof-dashboard__card-aluno">
        <div class="spr-prof-dashboard__card-aluno-conteudo" style="text-align: center; padding: var(--spr-space-6);">
          <span style="font-size: 3rem; opacity: 0.5; display: block; margin-bottom: var(--spr-space-3);">📝</span>
          <p style="color: var(--spr-color-text-tertiary); margin: 0;">Nenhum plano de aula criado ainda.</p>
        </div>
      </div>
    `;
    return;
  }

  planos.forEach((plano) => {
    const aluno = alunosMap[plano.alunoId];
    const nomeAluno = aluno ? (aluno.nomeSocial || aluno.nome) : 'Aluno desconhecido';

    const card = document.createElement('div');
    card.className = 'spr-prof-dashboard__card-aluno';
    card.innerHTML = `
      <div class="spr-prof-dashboard__card-aluno-topo">
        <h3 class="spr-prof-dashboard__card-aluno-nome">${plano.titulo}</h3>
        <span style="font-size: var(--spr-text-xs); color: var(--spr-color-info); font-weight: var(--spr-font-weight-body-semibold);">📅</span>
      </div>
      <p class="spr-prof-dashboard__card-aluno-meta">Aluno: ${nomeAluno}</p>
      <p class="spr-prof-dashboard__card-aluno-meta">${plano.data} • ${plano.descricao || 'Sem descrição'}</p>
      <div class="spr-prof-dashboard__card-aluno-acoes">
        <button class="spr-prof-dashboard__card-aluno-btn" aria-label="Ver detalhes de ${plano.titulo}">Ver</button>
        <button class="spr-prof-dashboard__card-aluno-btn" aria-label="Excluir ${plano.titulo}">Excluir</button>
      </div>
    `;

    card.querySelector('[aria-label="Ver"]').addEventListener('click', (e) => {
      e.stopPropagation();
      alert(`Plano: ${plano.titulo}\nAluno: ${nomeAluno}\nData: ${plano.data}\nVídeo: ${plano.video || 'Não informado'}\n\n${plano.descricao}`);
    });

    card.querySelector('[aria-label="Excluir"]').addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm('Deseja realmente excluir este plano de aula?')) {
        const planos = carregarPlanos().filter((p) => p.id !== plano.id);
        salvarPlanos(planos);
        renderPlanos();
      }
    });

    cardsPlanos.appendChild(card);
  });
}

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  // --- Sair ---
  if (btnSair) {
    btnSair.addEventListener('click', () => {
      localStorage.removeItem('sprint_auth_dev');
      localStorage.removeItem('sprint_usuario_dev');
      window.location.href = 'auth.html';
    });
  }
  if (btnMenuSair) {
    btnMenuSair.addEventListener('click', () => {
      localStorage.removeItem('sprint_auth_dev');
      localStorage.removeItem('sprint_usuario_dev');
      window.location.href = 'auth.html';
    });
  }

  // --- Menu lateral (mobile) ---
  if (btnAbrirMenu && sidebar && overlayMenu) {
    btnAbrirMenu.addEventListener('click', () => {
      sidebar.classList.add('spr-prof-dashboard__sidebar--aberto');
      overlayMenu.classList.add('spr-prof-dashboard__overlay--aberto');
    });
    overlayMenu.addEventListener('click', () => {
      sidebar.classList.remove('spr-prof-dashboard__sidebar--aberto');
      overlayMenu.classList.remove('spr-prof-dashboard__overlay--aberto');
    });
  }

  // --- Navegação menu ---
  const menuItens = document.querySelectorAll('.spr-prof-dashboard__menu-item');
  menuItens.forEach((item) => {
    item.addEventListener('click', () => {
      menuItens.forEach((m) => m.classList.remove('spr-prof-dashboard__menu-item--ativo'));
      item.classList.add('spr-prof-dashboard__menu-item--ativo');
      const tela = item.getAttribute('data-tela');
      if (tela === 'dashboard') window.location.href = 'professor-dashboard.html';
      else if (tela === 'playlists') window.location.href = 'professor-playlists.html';
      else if (tela === 'financeiro') window.location.href = 'professor-financeiro.html';
      else if (tela === 'perfil') window.location.href = 'professor-perfil.html';
    });
  });

  // --- Formulário plano de aula ---
  if (formPlano) {
    formPlano.addEventListener('submit', (e) => {
      e.preventDefault();

      const usuario = obterUsuarioLogado();
      if (!usuario) {
        alert('Usuário não autenticado.');
        return;
      }

      const alunoId = selectAluno.value;
      const titulo = document.getElementById('plano-titulo').value.trim();
      const descricao = document.getElementById('plano-descricao').value.trim();
      const video = document.getElementById('plano-video').value.trim();
      const data = document.getElementById('plano-data').value;

      if (!alunoId || !titulo || !descricao || !video || !data) {
        alert('Preencha todos os campos.');
        return;
      }

      const planos = carregarPlanos();
      planos.push({
        id: `plano_${Date.now()}`,
        professorId: usuario.uid,
        alunoId,
        titulo,
        descricao,
        video,
        data,
        criadoEm: new Date().toISOString(),
        ativo: true,
      });
      salvarPlanos(planos);

      formPlano.reset();
      renderPlanos();
      alert('Plano de aula salvo com sucesso!');
    });
  }

  // --- Carrega dados ---
  const usuario = obterUsuarioLogado();
  if (!usuario) {
    window.location.href = 'auth.html';
    return;
  }

  carregarAlunosNoDropdown();
  renderPlanos();
});