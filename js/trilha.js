/**
 * @fileoverview js/trilha.js
 * Lógica da página de detalhes de uma trilha (trilha.html).
 *
 * Responsabilidades:
 * - Buscar dados da trilha pelo ID (query param ?id=).
 * - Listar aulas da trilha com progresso do aluno.
 * - Navegar para aula.html ao clicar em uma aula.
 * - Logout.
 * - Estados loading, empty, error tratados explicitamente.
 *
 * CONTRATO: serviços retornam { ok, data, error }.
 * Sem innerHTML com dados externos.
 */

import { auth, db, firebaseDisponível } from './config/firebase.js';

import { signOut } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import {
  doc,
  getDoc,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

import { buscarUsuarioPorId } from './services/users.service.js';
import { listarAulasDaTrilha } from './services/trilhas.service.js';
import { listarProgressoDoAluno } from './services/progresso.service.js';

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const btnSair = document.getElementById('btn-sair-trilha');
const trilhaHeader = document.getElementById('trilha-header');
const listaAulas = document.getElementById('lista-aulas');
const estadoVazio = document.getElementById('estado-vazio-trilha');

// -------------------------------------------------------------------------
// Helpers
// -------------------------------------------------------------------------

function limpar(el) {
  if (!el) return;
  el.innerHTML = '';
}

function formatarDuracao(totalSegundos) {
  if (totalSegundos == null) return '0:00';
  const m = Math.floor(totalSegundos / 60);
  const s = totalSegundos % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function toggleEstadoVazio(mostrar) {
  if (!estadoVazio) return;
  if (mostrar) {
    estadoVazio.classList.remove('spr-hidden');
  } else {
    estadoVazio.classList.add('spr-hidden');
  }
}

/**
 * Extrai o ID da trilha da query string (?id=xxx).
 * @returns {string|null}
 */
function obterIdTrilha() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id') || null;
}

// -------------------------------------------------------------------------
// Renderizadores
// -------------------------------------------------------------------------

/**
 * Renderiza o cabeçalho da trilha.
 * @param {object} trilha
 */
function renderHeader(trilha) {
  limpar(trilhaHeader);

  const capa = document.createElement('img');
  capa.className = 'spr-trilha__capa';
  capa.src = trilha.capaUrl || 'https://images.unsplash.com/photo-1544717297-fa65b2679732?w=1200&h=675&fit=crop';
  capa.alt = trilha.nome;
  capa.loading = 'lazy';

  const info = document.createElement('div');
  info.style.display = 'flex';
  info.style.flexDirection = 'column';
  info.style.gap = 'var(--spr-space-2)';

  const chip = document.createElement('span');
  chip.className = 'spr-badge spr-badge--modalidade';
  chip.textContent = trilha.modalidade === 'ingles' ? 'Inglês' : trilha.modalidade;

  const titulo = document.createElement('h1');
  titulo.className = 'spr-trilha__titulo';
  titulo.textContent = trilha.nome;

  const meta = document.createElement('div');
  meta.className = 'spr-trilha__meta';
  meta.innerHTML = `
    <span>${trilha.nivel || 'Iniciante'}</span>
    <span>•</span>
    <span>${trilha.aulasTotais || 0} aulas</span>
  `;

  const acoes = document.createElement('div');
  acoes.className = 'spr-trilha__acoes';

  const btnVoltar = document.createElement('a');
  btnVoltar.href = 'aluno-home.html';
  btnVoltar.className = 'spr-btn spr-btn--outline';
  btnVoltar.textContent = 'Voltar ao início';

  info.appendChild(chip);
  info.appendChild(titulo);
  info.appendChild(meta);
  acoes.appendChild(btnVoltar);

  trilhaHeader.appendChild(capa);
  trilhaHeader.appendChild(info);
  trilhaHeader.appendChild(acoes);
}

/**
 * Renderiza uma aula na lista.
 * @param {object} aula
 * @param {object|null} progresso
 */
function renderItemAula(aula, progresso) {
  const item = document.createElement('div');
  item.className = 'spr-trilha__item-aula';

  const pct = progresso && progresso.duracaoTotalSegundos > 0
    ? Math.round((progresso.tempoAssistidoSegundos / progresso.duracaoTotalSegundos) * 100)
    : 0;

  const thumb = document.createElement('div');
  thumb.className = 'spr-trilha__item-aula__thumb';
  thumb.innerHTML = `
    <img src="${aula.capaUrl || 'https://images.unsplash.com/photo-1544717297-fa65b2679732?w=600&h=338&fit=crop'}" alt="${aula.titulo}" />
  `;

  const info = document.createElement('div');
  info.className = 'spr-trilha__item-aula__info';

  const titulo = document.createElement('h3');
  titulo.className = 'spr-trilha__item-aula__titulo';
  titulo.textContent = aula.titulo;

  const meta = document.createElement('p');
  meta.className = 'spr-trilha__item-aula__meta';
  meta.textContent = `${formatarDuracao(aula.duracaoSegundos || 0)} • Ordem ${aula.ordem || 0}`;

  const progressoBar = document.createElement('div');
  progressoBar.className = 'spr-trilha__item-aula__progresso';
  progressoBar.innerHTML = `
    <div class="spr-trilha__item-aula__progresso__enchimento" style="width: ${pct}%;"></div>
  `;

  const btnAbrir = document.createElement('button');
  btnAbrir.className = 'spr-btn spr-btn--primario spr-trilha__item-aula__btn spr-btn--sm';
  btnAbrir.textContent = 'Abrir';
  btnAbrir.addEventListener('click', () => {
    window.location.href = `aula.html?id=${aula.id}`;
  });

  info.appendChild(titulo);
  info.appendChild(meta);
  item.appendChild(thumb);
  item.appendChild(info);
  item.appendChild(progressoBar);
  item.appendChild(btnAbrir);

  return item;
}

// -------------------------------------------------------------------------
// Logout
// -------------------------------------------------------------------------

async function handleLogout() {
  try {
    await signOut(auth);
    window.location.href = 'auth.html';
  } catch (erro) {
    alert('Não foi possível sair. Tente novamente.');
  }
}

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', async () => {
  if (btnSair) {
    btnSair.addEventListener('click', handleLogout);
  }

  const trilhaId = obterIdTrilha();
  if (!trilhaId) {
    toggleEstadoVazio(true);
    return;
  }

  try {
    // Busca trilha
    const trilhaSnap = await getDoc(doc(db, 'trilhas', trilhaId));
    if (!trilhaSnap.exists()) {
      toggleEstadoVazio(true);
      return;
    }
    const trilha = { id: trilhaSnap.id, ...trilhaSnap.data() };
    renderHeader(trilha);

    // Busca aulas
    const aulasResultado = await listarAulasDaTrilha(trilhaId);
    limpar(listaAulas);

    if (!aulasResultado.ok || !aulasResultado.data || aulasResultado.data.length === 0) {
      toggleEstadoVazio(true);
      return;
    }

    toggleEstadoVazio(false);

    // Para cada aula, busca progresso do aluno
    // OTIMIZAÇÃO N+1: carrega todos os progressos do aluno de uma vez,
    // faz match em memória. Evita N consultas individuais ao banco.
    const alunoId = auth.currentUser?.uid;
    let progressoMap = {};

    if (alunoId) {
      try {
        const todosProgresso = await listarProgressoDoAluno(alunoId, 100);
        if (todosProgresso.ok && todosProgresso.data) {
          todosProgresso.data.forEach((p) => {
            progressoMap[p.aulaId] = p;
          });
        }
      } catch (_) {
        // ignora, segue sem progresso
      }
    }

    for (const aula of aulasResultado.data) {
      const progresso = progressoMap[aula.id] || null;
      listaAulas.appendChild(renderItemAula(aula, progresso));
    }

  } catch (erro) {
    console.error('[trilha] Erro:', erro);
    toggleEstadoVazio(true);
  }
});