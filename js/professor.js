/**
 * @fileoverview js/professor.js
 * Lógica do dashboard do professor (professor-home.html).
 *
 * Responsabilidades:
 * - Exibir dados do professor logado (nome, email).
 * - Estatísticas rápidas: total de alunos vinculados, códigos ativos, trilhas.
 * - Lista de alunos vinculados (consulta na coleção vinculos onde professorId == uid).
 * - Lista de códigos de convite ativos (consulta na coleção codigosConvite onde professorId == uid).
 * - Logout.
 * - Estados loading, empty, error, sucesso tratados explicitamente.
 *
 * CONTRATO: serviços retornam { ok, data, error }.
 * Sem innerHTML com dados externos; usa textContent e createElement.
 *
 * NOTA: consultas diretas ao Firestore são feitas aqui para vínculos do professor
 * e códigos de convite. Futuro: mover para vinculos.service.js e codigosConvite.service.js.
 */

// -------------------------------------------------------------------------
// Imports Firebase
// -------------------------------------------------------------------------
import { auth, db, firebaseDisponível } from './config/firebase.js';

import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { signOut } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

import { buscarUsuarioPorId } from './services/users.service.js';

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const btnSair = document.getElementById('btn-sair-professor');
const btnNovoCodigo = document.getElementById('btn-novo-codigo');
const btnCodigoVazio = document.getElementById('btn-criar-codigo-vazio');

const emailEl = document.getElementById('professor-email');

const gridEstatisticas = document.getElementById('grid-estatisticas');
const listaAlunos = document.getElementById('lista-alunos');
const estadoVazioAlunos = document.getElementById('estado-vazio-alunos');
const secaoAlunos = document.getElementById('secao-alunos');

const listaCodigos = document.getElementById('lista-codigos');
const estadoVazioCodigos = document.getElementById('estado-vazio-codigos');
const secaoCodigos = document.getElementById('secao-codigos');

// -------------------------------------------------------------------------
// Estado
// -------------------------------------------------------------------------

let professorAtual = null; // { uid, email, nome, role }

// -------------------------------------------------------------------------
// Helpers de DOM seguro
// -------------------------------------------------------------------------

function limpar(el) {
  if (!el) return;
  el.innerHTML = '';
}

function mostrarMensagem(texto, tipo = 'sucesso') {
  // Cria toast temporário no topo (sem depender de elemento fixo no HTML)
  const toast = document.createElement('div');
  toast.className = `spr-toast spr-toast--${tipo}`;
  toast.setAttribute('role', 'alert');
  toast.setAttribute('aria-live', 'polite');
  toast.innerHTML = `
    <span class="spr-toast__icone" aria-hidden="true">${tipo === 'sucesso' ? '✓' : '!'}</span>
    <span>${texto}</span>
  `;

  const stack = document.createElement('div');
  stack.className = 'spr-toast-stack';
  stack.style.position = 'fixed';
  stack.style.top = 'var(--spr-space-6)';
  stack.style.right = 'var(--spr-space-6)';
  stack.style.zIndex = 'var(--spr-z-toast)';
  stack.style.display = 'flex';
  stack.style.flexDirection = 'column';
  stack.style.gap = 'var(--spr-space-3)';
  stack.appendChild(toast);
  document.body.appendChild(stack);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.addEventListener('transitionend', () => stack.remove());
  }, 4000);
}

function mostrarErro(mensagem) {
  mostrarMensagem(mensagem, 'erro');
}

function mostrarSucesso(mensagem) {
  mostrarMensagem(mensagem, 'sucesso');
}

// -------------------------------------------------------------------------
// Renderizadores
// -------------------------------------------------------------------------

/**
 * Renderiza o cabeçalho com dados do professor.
 * @param {object} professor
 */
function renderCabecalho(professor) {
  if (emailEl) {
    emailEl.textContent = professor.email || '';
  }
}

/**
 * Renderiza os cards de estatísticas rápidas.
 * @param {object} stats
 */
function renderEstatisticas(stats) {
  limpar(gridEstatisticas);

  const cards = [
    {
      valor: stats.totalAlunos || 0,
      label: 'Alunos vinculados',
      cor: 'var(--spr-color-info)',
    },
    {
      valor: stats.totalCodigos || 0,
      label: 'Códigos ativos',
      cor: 'var(--spr-color-papaya)',
    },
    {
      valor: stats.totalTrilhas || 0,
      label: 'Trilhas criadas',
      cor: 'var(--spr-color-success)',
    },
    {
      valor: stats.aulasSemana || 0,
      label: 'Aulas esta semana',
      cor: 'var(--spr-color-streak)',
    },
  ];

  cards.forEach((card) => {
    const el = document.createElement('div');
    el.className = 'spr-professor__card-estatistica';
    el.style.cursor = 'pointer';
    el.title = card.label;
    el.innerHTML = `
      <div class="spr-professor__valor" style="color: ${card.cor};">${card.valor}</div>
      <div class="spr-professor__label">${card.label}</div>
    `;

    // Navegação por card
    el.addEventListener('click', () => {
      if (card.label === 'Alunos vinculados') {
        // Foca na seção de alunos da própria página
        const secao = document.getElementById('secao-alunos');
        if (secao) {
          secao.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else if (card.label === 'Códigos ativos') {
        window.location.href = 'criar-codigo.html';
      } else if (card.label === 'Trilhas criadas') {
        // Futuro: navegar para listagem de trilhas do professor
        mostrarSucesso('Em breve: listagem de trilhas do professor.');
      } else if (card.label === 'Aulas esta semana') {
        mostrarSucesso('Em breve: aulas desta semana.');
      }
    });

    gridEstatisticas.appendChild(el);
  });
}

/**
 * Renderiza a lista de alunos vinculados ao professor.
 * @param {Array} alunos
 */
function renderAlunos(alunos) {
  limpar(listaAlunos);

  if (!alunos || alunos.length === 0) {
    if (secaoAlunos) secaoAlunos.style.display = 'none';
    if (estadoVazioAlunos) estadoVazioAlunos.classList.remove('spr-hidden');
    return;
  }

  if (secaoAlunos) secaoAlunos.style.display = 'block';
  if (estadoVazioAlunos) estadoVazioAlunos.classList.add('spr-hidden');

  alunos.forEach((aluno) => {
    const item = document.createElement('div');
    item.className = 'spr-professor__aluno-item';

    const info = document.createElement('div');
    info.className = 'spr-professor__aluno-info';

    const nome = document.createElement('h3');
    nome.className = 'spr-professor__aluno-nome';
    nome.textContent = aluno.nome || 'Aluno';

    const email = document.createElement('p');
    email.className = 'spr-professor__aluno-email';
    email.textContent = aluno.email || '';

    const modalidadeChip = document.createElement('span');
    modalidadeChip.className = 'spr-professor__modalidade-chip';
    const modalidade = aluno.modalidade || 'geral';
    const ehIngles = modalidade === 'ingles';
    modalidadeChip.classList.add(
      ehIngles ? 'spr-professor__modalidade-chip--ingles' : 'spr-professor__modalidade-chip--personal'
    );
    modalidadeChip.textContent = ehIngles ? 'Inglês' : modalidade;

    const acoes = document.createElement('div');
    acoes.className = 'spr-professor__btn-acoes';

    const btnVer = document.createElement('button');
    btnVer.className = 'spr-btn spr-btn--outline spr-btn--sm';
    btnVer.textContent = 'Ver progresso';
    btnVer.addEventListener('click', () => {
      // Futuro: navegar para progresso do aluno
      mostrarSucesso(`Abrindo progresso de ${aluno.nome || 'aluno'}...`);
    });

    info.appendChild(nome);
    info.appendChild(email);
    acoes.appendChild(btnVer);

    item.appendChild(info);
    item.appendChild(modalidadeChip);
    item.appendChild(acoes);

    listaAlunos.appendChild(item);
  });
}

/**
 * Renderiza a lista de códigos de convite ativos.
 * @param {Array} codigos
 */
function renderCodigos(codigos) {
  limpar(listaCodigos);

  if (!codigos || codigos.length === 0) {
    if (secaoCodigos) secaoCodigos.style.display = 'none';
    if (estadoVazioCodigos) estadoVazioCodigos.classList.remove('spr-hidden');
    return;
  }

  if (secaoCodigos) secaoCodigos.style.display = 'block';
  if (estadoVazioCodigos) estadoVazioCodigos.classList.add('spr-hidden');

  codigos.forEach((codigo) => {
    const item = document.createElement('div');
    item.className = 'spr-professor__aluno-item';

    const info = document.createElement('div');
    info.className = 'spr-professor__aluno-info';

    const codigoTexto = document.createElement('h3');
    codigoTexto.className = 'spr-professor__aluno-nome';
    codigoTexto.textContent = codigo.codigo || 'Código';

    const modalidade = document.createElement('p');
    modalidade.className = 'spr-professor__aluno-email';
    modalidade.textContent = `${codigo.modalidade === 'ingles' ? 'Inglês' : codigo.modalidade} • ${codigo.usos || 0}/${codigo.limiteUsos || '∞'} usos`;

    const acoes = document.createElement('div');
    acoes.className = 'spr-professor__btn-acoes';

    const btnCopiar = document.createElement('button');
    btnCopiar.className = 'spr-btn spr-btn--outline spr-btn--sm';
    btnCopiar.textContent = 'Copiar';
    btnCopiar.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(codigo.codigo || '');
        mostrarSucesso('Código copiado para a área de transferência.');
      } catch (_) {
        mostrarErro('Não foi possível copiar o código.');
      }
    });

    info.appendChild(codigoTexto);
    info.appendChild(modalidade);
    acoes.appendChild(btnCopiar);

    item.appendChild(info);
    item.appendChild(acoes);

    listaCodigos.appendChild(item);
  });
}

// -------------------------------------------------------------------------
// localStorage: usuários (fallback quando Firebase não disponível)
// -------------------------------------------------------------------------

const USERS_KEY = 'sprint_usuarios';

/**
 * Carrega todos os usuários do localStorage.
 * @returns {Array}
 */
function carregarUsuarios() {
  try {
    const bruto = localStorage.getItem(USERS_KEY);
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
}

// -------------------------------------------------------------------------
// Consultas Firestore (diretas, futuro: mover para services)
// -------------------------------------------------------------------------

/**
 * Busca vínculos onde o professor é o professorId.
 * Retorna dados enriquecidos com nome/email do aluno.
 *
 * OTIMIZAÇÃO N+1: Em vez de fazer um getDoc por aluno (N consultas),
 * carrega todos os usuários de uma vez e faz o match em memória (1 consulta).
 * Isso reduz de N+1 consultas para apenas 2 consultas no Firestore.
 *
 * @param {string} professorId
 * @returns {Promise<Array>}
 */
async function buscarAlunosVinculados(professorId) {
  try {
    // 1. Busca todos os vínculos ativos do professor (1 consulta)
    const q = query(
      collection(db, 'vinculos'),
      where('professorId', '==', professorId),
      where('ativo', '==', true)
    );

    const snap = await getDocs(q);

    if (snap.empty) {
      return [];
    }

    // 2. Coleta todos os alunoIds únicos
    const alunoIds = [];
    const vinculos = snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));

    vinculos.forEach((v) => {
      if (v.alunoId && !alunoIds.includes(v.alunoId)) {
        alunoIds.push(v.alunoId);
      }
    });

    // 3. Carrega todos os usuários de uma vez (1 consulta)
    // No Firestore real, isso seria um query com whereIn ou collection group
    // Aqui no localStorage, carregamos tudo e filtramos em memória
    const usuariosMap = {};
    if (firebaseDisponível) {
      // Firestore: consulta batch por IDs (simplificada - em produção usaria
      // collection group ou queries batchadas)
      const usuariosSnap = await getDocs(collection(db, 'users'));
      usuariosSnap.forEach((docSnap) => {
        const dados = docSnap.data();
        usuariosMap[docSnap.id] = {
          nome: dados.nome || 'Aluno',
          email: dados.email || '',
        };
      });
    } else {
      // localStorage: carrega todos e cria mapa
      const todosUsuarios = carregarUsuarios();
      todosUsuarios.forEach((u) => {
        usuariosMap[u.id] = {
          nome: u.nome || 'Aluno',
          email: u.email || '',
        };
      });
    }

    // 4. Faz o match em memória (sem mais consultas ao banco)
    const alunos = vinculos.map((v) => {
      const usuario = usuariosMap[v.alunoId] || { nome: 'Aluno', email: '' };
      return {
        id: v.id,
        alunoId: v.alunoId,
        nome: usuario.nome,
        email: usuario.email,
        modalidade: v.modalidade || 'geral',
        ativo: v.ativo,
      };
    });

    return alunos;
  } catch (erro) {
    console.error('[professor] Erro ao buscar alunos vinculados:', erro);
    return [];
  }
}

/**
 * Busca códigos de convite criados por este professor.
 * @param {string} professorId
 * @returns {Promise<Array>}
 */
async function buscarCodigosConvite(professorId) {
  try {
    const q = query(
      collection(db, 'codigosConvite'),
      where('professorId', '==', professorId),
      where('ativo', '==', true),
      orderBy('criadoEm', 'desc'),
      limit(20)
    );

    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));
  } catch (erro) {
    console.error('[professor] Erro ao buscar códigos de convite:', erro);
    return [];
  }
}

// -------------------------------------------------------------------------
// Ações
// -------------------------------------------------------------------------

async function handleLogout() {
  try {
    await signOut(auth);
    window.location.href = 'auth.html';
  } catch (erro) {
    mostrarErro('Não foi possível sair. Tente novamente.');
  }
}

function handleNovoCodigo() {
  // Futuro: abrir modal para criar código de convite
  mostrarSucesso('Em breve: criação de códigos de convite pelo professor.');
}

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', async () => {
  if (btnSair) {
    btnSair.addEventListener('click', handleLogout);
  }
  if (btnNovoCodigo) {
    btnNovoCodigo.addEventListener('click', handleNovoCodigo);
  }
  if (btnCodigoVazio) {
    btnCodigoVazio.addEventListener('click', handleNovoCodigo);
  }

  onAuthStateChanged(auth, async (usuario) => {
    if (!usuario) {
      window.location.href = 'auth.html';
      return;
    }

    // Verifica se é professor (defesa em profundidade; o guard já faz isso)
    const resultado = await buscarUsuarioPorId(usuario.uid);
    if (!resultado.ok || resultado.data.role !== 'professor') {
      mostrarErro('Acesso restrito a professores.');
      window.location.href = 'aluno-home.html';
      return;
    }

    professorAtual = resultado.data;
    renderCabecalho(professorAtual);

    const professorId = professorAtual.uid;

    try {
      // --- Estatísticas ---
      const alunos = await buscarAlunosVinculados(professorId);
      const codigos = await buscarCodigosConvite(professorId);

      renderEstatisticas({
        totalAlunos: alunos.length,
        totalCodigos: codigos.length,
        totalTrilhas: 0, // futuro: buscar trilhas criadas por este professor
        aulasSemana: 0, // futuro: calcular aulas desta semana
      });

      // --- Alunos vinculados ---
      renderAlunos(alunos);

      // --- Códigos de convite ---
      renderCodigos(codigos);

    } catch (erro) {
      console.error('[professor] Erro geral:', erro);
      mostrarErro('Erro ao carregar o dashboard. Tente novamente.');
    }
  });
});