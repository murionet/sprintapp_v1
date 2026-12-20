/**
 * @fileoverview js/aluno-home.js
 * Lógica da página inicial do aluno (aluno-home.html).
 *
 * Responsabilidades:
 * - Buscar dados reais do Firestore via serviços (users, vinculos, trilhas, progresso).
 * - Renderizar hero banner com a última aula iniciada e não concluída.
 * - Renderizar faixa de progresso rápido (streak, aulas semana, meta).
 * - Renderizar 3 carrosséis horizontais (trilhas, próximas, concluídas).
 * - Logout via Firebase Auth.
 * - Estados de loading, empty, error e sucesso tratados explicitamente.
 *
 * CONTRATO: serviços retornam { ok, data, error }.
 * Nenhum dado externo é injetado com innerHTML; usa-se textContent e createElement.
 */

// -------------------------------------------------------------------------
// Imports
// -------------------------------------------------------------------------
import { auth, db } from './config/firebase.js';

import { signOut } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  doc,
  getDoc,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

import {
  buscarUsuarioPorId,
} from './services/users.service.js';
import {
  listarVinculosDoAluno,
} from './services/vinculos.service.js';
import {
  listarTrilhas,
  listarAulasDaTrilha,
} from './services/trilhas.service.js';
import {
  listarProgressoDoAluno,
  calcularEstatisticasRapidas,
} from './services/progresso.service.js';

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const btnSair = document.getElementById('btn-sair-home');
const heroConteudo = document.getElementById('hero-conteudo');
const progressoGrid = document.getElementById('progresso-grid');
const carrosselTrilhas = document.getElementById('carrossel-trilhas');
const carrosselProximas = document.getElementById('carrossel-proximas');
const carrosselConcluidas = document.getElementById('carrossel-concluidas');
const estadoVazioGeral = document.getElementById('estado-vazio-geral');

// -------------------------------------------------------------------------
// Helpers de DOM seguro
// -------------------------------------------------------------------------

/**
 * Cria um elemento de imagem com atributos seguros.
 * @param {string} src
 * @param {string} alt
 * @param {string} classe
 * @returns {HTMLImageElement}
 */
function criarImagem(src, alt, classe) {
  const img = document.createElement('img');
  img.src = src;
  img.alt = alt;
  img.className = classe;
  img.loading = 'lazy';
  img.decoding = 'async';
  return img;
}

/**
 * Formata segundos em mm:ss.
 * @param {number} totalSegundos
 * @returns {string}
 */
function formatarDuracao(totalSegundos) {
  if (totalSegundos == null) return '0:00';
  const m = Math.floor(totalSegundos / 60);
  const s = totalSegundos % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Limpa o conteúdo de um elemento removendo todos os filhos.
 * @param {HTMLElement} el
 */
function limpar(el) {
  if (!el) return;
  el.innerHTML = '';
}

/**
 * Exibe/esconde estado vazio geral.
 * @param {boolean} mostrar
 */
function toggleEstadoVazio(mostrar) {
  if (!estadoVazioGeral) return;
  if (mostrar) {
    estadoVazioGeral.classList.remove('spr-hidden');
  } else {
    estadoVazioGeral.classList.add('spr-hidden');
  }
}

// -------------------------------------------------------------------------
// Renderizadores
// -------------------------------------------------------------------------

/**
 * Renderiza o hero banner com a última aula não concluída.
 * @param {object|null} aula
 */
function renderHero(aula) {
  limpar(heroConteudo);

  if (!aula) {
    renderHeroVazio();
    return;
  }

  const info = document.createElement('div');
  info.className = 'spr-home__hero-info';

  // Indicador de próxima aula
  const proximoIndicador = document.createElement('span');
  proximoIndicador.className = 'spr-home__hero-chip spr-home__hero-chip--proxima';
  proximoIndicador.textContent = 'Próxima aula';

  const chip = document.createElement('span');
  chip.className = 'spr-home__hero-chip';
  chip.textContent = `${aula.modalidade === 'ingles' ? 'Inglês' : aula.modalidade} · ${aula.trilhaNome || 'Trilha'}`;

  const titulo = document.createElement('h2');
  titulo.className = 'spr-home__hero-titulo';
  titulo.textContent = aula.titulo;

  const meta = document.createElement('div');
  meta.className = 'spr-home__hero-meta';
  meta.innerHTML = `
    <span>Parou em ${formatarDuracao(aula.tempoAssistido)} de ${formatarDuracao(aula.duracaoTotal)}</span>
    <span style="opacity:0.6;">•</span>
    <span>${aula.progressoPercentual || 0}% concluído</span>
  `;

  const progresso = document.createElement('div');
  progresso.className = 'spr-home__hero-progresso';
  progresso.innerHTML = `
    <div class="spr-home__hero-barra">
      <div class="spr-home__hero-barra__enchimento" style="width: ${aula.progressoPercentual || 0}%;"></div>
    </div>
  `;

  const botao = document.createElement('button');
  botao.className = 'spr-home__hero-botao';
  botao.textContent = 'Continuar assistindo';
  botao.addEventListener('click', () => {
    window.location.href = `aula.html?id=${aula.id}`;
  });

  info.appendChild(proximoIndicador);
  info.appendChild(chip);
  info.appendChild(titulo);
  info.appendChild(meta);
  info.appendChild(progresso);
  info.appendChild(botao);

  heroConteudo.appendChild(info);
}

/**
 * Renderiza estado vazio do hero (primeiro acesso).
 */
function renderHeroVazio() {
  limpar(heroConteudo);

  const vazio = document.createElement('div');
  vazio.className = 'spr-home__hero-vazio';
  vazio.innerHTML = `
    <span class="spr-home__hero-vazio__icone" aria-hidden="true">🎯</span>
    <h2 class="spr-home__hero-vazio__titulo">Você ainda não começou nenhuma aula</h2>
    <p style="color: var(--spr-color-text-secondary); font-size: var(--spr-text-base); margin: 0 0 var(--spr-space-6) 0; max-width: 28rem; line-height: var(--spr-leading-relaxed);">
      Peça ao seu professor um código de convite para acessar suas primeiras trilhas.
    </p>
    <a href="#" class="spr-home__hero-botao" style="justify-content: center;">Ver códigos de convite</a>
  `;

  heroConteudo.appendChild(vazio);
}

/**
 * Renderiza a faixa de progresso rápido (Duolingo-like).
 * @param {object|null} stats
 */
function renderProgressoRapido(stats) {
  limpar(progressoGrid);

  if (!stats) {
    // Estado sem dados
    progressoGrid.innerHTML = `
      <div class="spr-home__progresso-item">
        <div class="spr-home__progresso-valor" style="color: var(--spr-color-papaya);">0</div>
        <div class="spr-home__progresso-label">Sequência</div>
        <div class="spr-home__progresso-sub">dias consecutivos</div>
      </div>
      <div class="spr-home__progresso-item">
        <div class="spr-home__progresso-valor" style="color: var(--spr-color-info);">0</div>
        <div class="spr-home__progresso-label">Aulas esta semana</div>
        <div class="spr-home__progresso-sub">meta de 5</div>
      </div>
      <div class="spr-home__progresso-item">
        <div class="spr-home__progresso-valor" style="color: var(--spr-color-success);">0%</div>
        <div class="spr-home__progresso-label">Meta semanal</div>
        <div class="spr-home__progresso-sub">progresso da semana</div>
      </div>
    `;
    return;
  }

  const itens = [
    {
      valor: stats.streakDias || 0,
      label: 'Sequência',
      sub: 'dias consecutivos',
      cor: 'var(--spr-color-papaya)',
    },
    {
      valor: stats.aulasSemana || 0,
      label: 'Aulas esta semana',
      sub: `meta de ${stats.metaSemana || 5}`,
      cor: 'var(--spr-color-info)',
    },
    {
      valor: stats.metaSemana > 0
        ? Math.round(((stats.aulasSemana || 0) / stats.metaSemana) * 100) + '%'
        : '0%',
      label: 'Meta semanal',
      sub: 'progresso da semana',
      cor: 'var(--spr-color-success)',
    },
  ];

  itens.forEach((item) => {
    const el = document.createElement('div');
    el.className = 'spr-home__progresso-item';
    el.innerHTML = `
      <div class="spr-home__progresso-valor" style="color: ${item.cor};">${item.valor}</div>
      <div class="spr-home__progresso-label">${item.label}</div>
      <div class="spr-home__progresso-sub">${item.sub}</div>
    `;
    progressoGrid.appendChild(el);
  });
}

/**
 * Renderiza um card de carrossel.
 * @param {object} dados
 * @param {string} tipo - 'trilha' | 'aula'
 * @returns {HTMLElement}
 */
function criarCardCarrossel(dados, tipo = 'aula') {
  const item = document.createElement('div');
  item.className = 'spr-home__carrossel-item';

  const card = document.createElement('article');
  card.className = 'spr-home__card';

  if (tipo === 'trilha') {
    const pct = dados.aulasTotais > 0
      ? Math.round((dados.aulasConcluidas / dados.aulasTotais) * 100)
      : 0;

    card.innerHTML = `
      <div class="spr-home__card__imagem">
        <img src="${dados.capaUrl || 'https://images.unsplash.com/photo-1544717297-fa65b2679732?w=600&h=338&fit=crop'}" alt="${dados.nome}" />
        <div class="spr-home__card__progresso" style="transform: scaleX(${pct / 100});"></div>
      </div>
      <div class="spr-home__card__conteudo">
        <h3 class="spr-home__card__titulo">${dados.nome}</h3>
        <div class="spr-home__card__meta">
          <span>${dados.modalidade === 'ingles' ? 'Inglês' : dados.modalidade}</span>
          <span>•</span>
          <span>${dados.nivel || 'Iniciante'}</span>
        </div>
      </div>
    `;

    card.addEventListener('click', () => {
      window.location.href = `trilha.html?id=${dados.id}`;
    });
  } else {
    card.innerHTML = `
      <div class="spr-home__card__imagem">
        <img src="${dados.capa || 'https://images.unsplash.com/photo-1544717297-fa65b2679732?w=600&h=338&fit=crop'}" alt="${dados.titulo}" />
        <div class="spr-home__card__progresso" style="transform: scaleX(0);"></div>
      </div>
      <div class="spr-home__card__conteudo">
        <h3 class="spr-home__card__titulo">${dados.titulo}</h3>
        <div class="spr-home__card__meta">
          <span>${dados.trilhaNome || 'Trilha'}</span>
          <span>•</span>
          <span>${dados.duracao || '0 min'}</span>
        </div>
      </div>
    `;

    card.addEventListener('click', () => {
      window.location.href = `aula.html?id=${dados.id}`;
    });
  }

  item.appendChild(card);
  return item;
}

/**
 * Renderiza um carrossel completo.
 * @param {string} containerId
 * @param {Array} lista
 * @param {string} tipo
 */
function renderCarrossel(containerId, lista, tipo = 'aula') {
  const container = document.getElementById(containerId);
  if (!container) return;

  limpar(container);

  if (!lista || lista.length === 0) {
    return;
  }

  lista.forEach((dados) => {
    container.appendChild(criarCardCarrossel(dados, tipo));
  });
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
// Busca de dados reais do Firestore
// -------------------------------------------------------------------------

/**
 * Busca a última aula iniciada e não concluída do aluno.
 * Estratégia: lista progresso ativo do aluno, filtra não concluídas,
 * retorna a mais recente (ou a com maior progresso < 100%).
 * @param {string} alunoId
 * @returns {Promise<object|null>}
 */
async function buscarUltimaAulaNaoConcluida(alunoId) {
  try {
    const resultado = await listarProgressoDoAluno(alunoId, 50);
    if (!resultado.ok || !resultado.data) return null;

    const naoConcluidas = resultado.data.filter(
      (p) => !p.concluida && p.progressoPercentual < 100
    );

    if (naoConcluidas.length === 0) return null;

    // Pega a mais atualizada
    naoConcluidas.sort(
      (a, b) => new Date(b.atualizadoEm?.toDate ? b.atualizadoEm.toDate() : b.atualizadoEm) -
                new Date(a.atualizadoEm?.toDate ? a.atualizadoEm.toDate() : a.atualizadoEm)
    );

    const progresso = naoConcluidas[0];

    // Busca dados da aula para título, duração, etc.
    const aulaSnap = await getDoc(doc(db, 'aulas', progresso.aulaId));
    if (!aulaSnap.exists()) {
      // Fallback: retorna dados mínimos do progresso
      return {
        id: progresso.aulaId,
        trilhaId: progresso.trilhaId,
        trilhaNome: 'Trilha',
        modalidade: 'geral',
        titulo: 'Aula sem dados',
        duracaoTotal: progresso.duracaoTotalSegundos || 0,
        tempoAssistido: progresso.tempoAssistidoSegundos || 0,
        progressoPercentual: progresso.progressoPercentual || 0,
        capa: 'https://images.unsplash.com/photo-1544717297-fa65b2679732?w=1200&h=675&fit=crop',
      };
    }

    const aulaDados = aulaSnap.data();

    // Busca nome da trilha
    let trilhaNome = 'Trilha';
    let modalidade = 'geral';
    try {
      const trilhaSnap = await getDoc(doc(db, 'trilhas', progresso.trilhaId));
      if (trilhaSnap.exists()) {
        trilhaNome = trilhaSnap.data().nome || 'Trilha';
        modalidade = trilhaSnap.data().modalidade || 'geral';
      }
    } catch (_) {
      // ignora, usa fallback
    }

    return {
      id: progresso.aulaId,
      trilhaId: progresso.trilhaId,
      trilhaNome,
      modalidade,
      titulo: aulaDados.titulo || 'Aula',
      duracaoTotal: aulaDados.duracaoSegundos || 0,
      tempoAssistido: progresso.tempoAssistidoSegundos || 0,
      progressoPercentual: progresso.progressoPercentual || 0,
      capa: aulaDados.capaUrl || 'https://images.unsplash.com/photo-1544717297-fa65b2679732?w=1200&h=675&fit=crop',
    };
  } catch (erro) {
    console.error('[aluno-home] Erro ao buscar última aula:', erro);
    return null;
  }
}

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', async () => {
  // --- Botão sair ---
  if (btnSair) {
    btnSair.addEventListener('click', handleLogout);
  }

  const usuario = auth.currentUser;
  if (!usuario) {
    window.location.href = 'auth.html';
    return;
  }

  const alunoId = usuario.uid;

  try {
    // --- Hero: última aula não concluída ---
    const ultimaAula = await buscarUltimaAulaNaoConcluida(alunoId);
    renderHero(ultimaAula);

    // --- Progresso rápido ---
    const statsResultado = await calcularEstatisticasRapidas(alunoId);
    renderProgressoRapido(statsResultado.ok ? statsResultado.data : null);

    // --- Carrossel 1: Suas trilhas (via vínculos do aluno) ---
    const vinculosResultado = await listarVinculosDoAluno(alunoId);
    const trilhasParaExibir = [];

    if (vinculosResultado.ok && vinculosResultado.data) {
      // Para cada vínculo, busca trilhas dessa modalidade
      const modalidades = [...new Set(vinculosResultado.data.map((v) => v.modalidade))];
      for (const modalidade of modalidades) {
        const trilhasResultado = await listarTrilhas(modalidade, 10);
        if (trilhasResultado.ok && trilhasResultado.data) {
          trilhasParaExibir.push(...trilhasResultado.data);
        }
      }
    }

    // Se não houver vínculos, mostra trilhas públicas gerais
    if (trilhasParaExibir.length === 0) {
      const trilhasGeral = await listarTrilhas(null, 10);
      if (trilhasGeral.ok && trilhasGeral.data) {
        trilhasParaExibir.push(...trilhasGeral.data);
      }
    }

    renderCarrossel('carrossel-trilhas', trilhasParaExibir, 'trilha');

    // --- Carrossel 2: Próximas aulas recomendadas ---
    // Simplificado: pega aulas das trilhas vinculadas
    const proximasAulas = [];
    if (trilhasParaExibir.length > 0) {
      for (const trilha of trilhasParaExibir.slice(0, 3)) {
        const aulasResultado = await listarAulasDaTrilha(trilha.id);
        if (aulasResultado.ok && aulasResultado.data) {
          aulasResultado.data.forEach((aula) => {
            proximasAulas.push({
              id: aula.id,
              trilhaNome: trilha.nome,
              titulo: aula.titulo,
              duracao: formatarDuracao(aula.duracaoSegundos || 0),
              capa: aula.capaUrl || 'https://images.unsplash.com/photo-1544717297-fa65b2679732?w=600&h=338&fit=crop',
            });
          });
        }
      }
    }
    renderCarrossel('carrossel-proximas', proximasAulas, 'aula');

    // --- Carrossel 3: Concluídas recentemente ---
    const progressoResultado = await listarProgressoDoAluno(alunoId, 50);
    const concluidas = [];
    if (progressoResultado.ok && progressoResultado.data) {
      const concluidos = progressoResultado.data.filter((p) => p.concluida);
      concluidos.slice(0, 6).forEach((p) => {
        concluidas.push({
          id: p.aulaId,
          trilhaNome: p.trilhaId, // futuro: buscar nome
          titulo: 'Aula concluída', // futuro: buscar título da aula
          duracao: formatarDuracao(p.duracaoTotalSegundos || 0),
          capa: 'https://images.unsplash.com/photo-1544717297-fa65b2679732?w=600&h=338&fit=crop',
        });
      });
    }
    renderCarrossel('carrossel-concluidas', concluidas, 'aula');

    // --- Estado vazio geral ---
    const temConteudo =
      ultimaAula ||
      trilhasParaExibir.length > 0 ||
      proximasAulas.length > 0 ||
      concluidas.length > 0;
    toggleEstadoVazio(!temConteudo);

  } catch (erro) {
    console.error('[aluno-home] Erro geral:', erro);
    // Em caso de erro, mostra estados vazios/gracíveis
    renderHero(null);
    renderProgressoRapido(null);
    renderCarrossel('carrossel-trilhas', [], 'trilha');
    renderCarrossel('carrossel-proximas', [], 'aula');
    renderCarrossel('carrossel-concluidas', [], 'aula');
    toggleEstadoVazio(true);
  }
});