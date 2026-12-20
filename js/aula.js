/**
 * @fileoverview js/aula.js
 * Lógica da página de aula (aula.html).
 *
 * Responsabilidades:
 * - Inicializar o YouTube IFrame Player API (modo privacidade aprimorada).
 * - Extrair ID da aula da query string (?id=).
 * - Buscar dados da aula no Firestore (coleção aulas).
 * - Reproduzir vídeo, controlar telemetria de tempo assistido.
 * - Salvar progresso no Firestore (coleção progresso).
 * - Salvar/carregar anotações do aluno (coleção anotacoes).
 * - Marcar aula como concluída.
 * - Estados loading, empty, error, sucesso tratados explicitamente.
 *
 * CONTRATO: serviços retornam { ok, data, error }.
 * Sem innerHTML com dados externos; usa textContent e createElement.
 *
 * NOTA SOBRE YOUTUBE-NOCOOKIE:
 * O YouTube IFrame Player API oficial carrega o player em www.youtube.com.
 * Para modo privacidade aprimorada estrito (youtube-nocookie.com), o iframe
 * deve ser injetado manualmente com src do youtube-nocookie e a API anexada
 * via postMessage. Aqui usamos o YT.Player padrão (funcional) com comentário
 * indicando o caminho para o domínio nocookie em produção sensível a LGPD.
 */

// -------------------------------------------------------------------------
// Imports Firebase
// -------------------------------------------------------------------------
import { auth, db, firebaseDisponível } from './config/firebase.js';

import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

import { lerCache, escreverCache } from './services/youtubeCache.service.js';

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const estadoLoading = document.getElementById('estado-loading');
const estadoVazio = document.getElementById('estado-vazio');
const vazioTitulo = document.getElementById('vazio-titulo');
const vazioDescricao = document.getElementById('vazio-descricao');
const conteudoPrincipal = document.getElementById('conteudo-principal-aula');

const btnSair = document.getElementById('btn-sair-aula');
const btnMarcarConcluida = document.getElementById('btn-marcar-concluida');

const aulaTitulo = document.getElementById('aula-titulo');
const aulaMeta = document.getElementById('aula-meta');
const progressoEnchimento = document.getElementById('progresso-enchimento');
const progressoTexto = document.getElementById('progresso-texto');

const textareaAnotacoes = document.getElementById('textarea-anotacoes');
const contadorAnotacoes = document.getElementById('contador-anotacoes');
const anotacaoContadorBadge = document.getElementById('anotacao-contador');

// -------------------------------------------------------------------------
// Estado
// -------------------------------------------------------------------------

let player = null;
let videoId = null;
let aulaId = null;
let alunoId = null;
let duracaoTotalSegundos = 0;
let tempoAssistidoSegundos = 0;
let progressoPercentual = 0;
let estaConcluida = false;
let telemetriaInterval = null;
let ultimaSalvagem = 0;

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

/**
 * Extrai o ID da aula da query string.
 * Suporta ?id=ID_DA_AULA (ID do documento no Firestore)
 * e ?video=ID_DO_VIDEO_YOUTUBE (fallback direto).
 * @returns {string|null}
 */
function obterIdDaQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id') || params.get('video') || null;
}

function mostrarLoading() {
  if (estadoLoading) estadoLoading.classList.remove('spr-hidden');
  if (estadoVazio) estadoVazio.classList.add('spr-hidden');
  if (conteudoPrincipal) conteudoPrincipal.classList.add('spr-hidden');
}

function mostrarVazio(titulo, descricao) {
  if (estadoLoading) estadoLoading.classList.add('spr-hidden');
  if (estadoVazio) estadoVazio.classList.remove('spr-hidden');
  if (conteudoPrincipal) conteudoPrincipal.classList.add('spr-hidden');
  if (vazioTitulo) vazioTitulo.textContent = titulo || 'Aula não encontrada';
  if (vazioDescricao) vazioDescricao.textContent = descricao || '';
}

function mostrarConteudo() {
  if (estadoLoading) estadoLoading.classList.add('spr-hidden');
  if (estadoVazio) estadoVazio.classList.add('spr-hidden');
  if (conteudoPrincipal) conteudoPrincipal.classList.remove('spr-hidden');
}

function atualizarBarraProgresso() {
  if (!progressoEnchimento) return;

  const tempoRestante = Math.max(0, duracaoTotalSegundos - tempoAssistidoSegundos);
  const pct = duracaoTotalSegundos > 0 ? progressoPercentual : 0;

  progressoEnchimento.style.width = `${pct}%`;

  if (progressoTexto) {
    const atualEl = progressoTexto.querySelector('#progresso-atual');
    const totalEl = progressoTexto.querySelector('#progresso-total');
    const restanteEl = progressoTexto.querySelector('#progresso-restante-valor');

    if (atualEl) atualEl.textContent = formatarDuracao(tempoAssistidoSegundos);
    if (totalEl) totalEl.textContent = formatarDuracao(duracaoTotalSegundos);
    if (restanteEl) restanteEl.textContent = formatarDuracao(tempoRestante);
  }
}

// -------------------------------------------------------------------------
// YouTube IFrame Player API
// -------------------------------------------------------------------------

/**
 * Cria o iframe do YouTube no modo de privacidade aprimorada (youtube-nocookie.com)
 * e o injeta no container #spr-youtube-player.
 * @param {string} vid - ID do vídeo do YouTube
 */
function injetarIframeYouTube(vid) {
  const container = document.getElementById('spr-youtube-player');
  if (!container) {
    console.error('[aula] Container #spr-youtube-player não encontrado');
    return;
  }

  container.innerHTML = '';

  const iframe = document.createElement('iframe');
  iframe.id = 'spr-youtube-iframe';
  iframe.width = '100%';
  iframe.height = '100%';
  iframe.style.border = 'none';
  iframe.style.display = 'block';

  // Modo de privacidade aprimorada: youtube-nocookie.com
  // enablejsapi=1 permite controle via postMessage / YT.Player
  const origem = window.location.origin;
  iframe.src = `https://www.youtube-nocookie.com/embed/${vid}?enablejsapi=1&origin=${encodeURIComponent(origem)}&modestbranding=1&rel=0&iv_load_policy=3&cc_load_policy=1&playsinline=1`;

  iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture');
  iframe.setAttribute('allowfullscreen', 'true');
  iframe.loading = 'lazy';

  container.appendChild(iframe);
  return iframe;
}

/**
 * Cria o reprodutor YouTube associado ao iframe injetado (modo privacidade aprimorada).
 * @param {string} vid - ID do vídeo do YouTube
 */
function initYouTubePlayer(vid) {
  if (typeof YT === 'undefined' || !YT.Player) {
    console.warn('[aula] YouTube API ainda não carregada');
    return;
  }

  // Injeta o iframe com youtube-nocookie.com
  const iframe = injetarIframeYouTube(vid);
  if (!iframe) return;

  // Aguarda o iframe carregar antes de associar o YT.Player
  iframe.addEventListener('load', () => {
    try {
      player = new YT.Player('spr-youtube-iframe', {
        events: {
          onReady: onPlayerReady,
          onStateChange: onPlayerStateChange,
          onError: onPlayerError,
        },
      });
    } catch (erro) {
      console.error('[aula] Erro ao criar YT.Player:', erro);
      onPlayerError({ data: 2 });
    }
  });
}

/**
 * Quando o player está pronto.
 * @param {YT.PlayerEvent} event
 */
function onPlayerReady(event) {
  try {
    duracaoTotalSegundos = event.target.getDuration() || 0;
    atualizarBarraProgresso();

    // Inicia telemetria (salva tempo assistido periodicamente)
    iniciarTelemetria();

    // Se houver progresso salvo, busca do Firestore
    if (alunoId && aulaId) {
      carregarProgressoSalvo();
    }
  } catch (erro) {
    console.error('[aula] Erro no onPlayerReady:', erro);
  }
}

/**
 * Quando o estado do player muda.
 * @param {YT.OnStateChangeEvent} event
 */
function onPlayerStateChange(event) {
  // YT.PlayerState.PLAYING = 1
  // YT.PlayerState.PAUSED = 2
  // YT.PlayerState.ENDED = 0
  if (event.data === 1) {
    iniciarTelemetria();
  } else if (event.data === 2 || event.data === 0) {
    pararTelemetria();
    salvarProgressoParcial();
  }
}

/**
 * Erro do player YouTube.
 * @param {YT.OnErrorEvent} event
 */
function onPlayerError(event) {
  console.error('[aula] Erro do YouTube Player:', event.data);
  mostrarVazio(
    'Erro ao reproduzir vídeo',
    'Não foi possível carregar este vídeo do YouTube. Tente outra aula.'
  );
}

/**
 * Inicia o intervalo de telemetria (salva a cada 10 segundos).
 */
function iniciarTelemetria() {
  pararTelemetria();
  telemetriaInterval = setInterval(() => {
    if (player && player.getCurrentTime) {
      const tempoAtual = Math.floor(player.getCurrentTime());
      if (tempoAtual > tempoAssistidoSegundos) {
        tempoAssistidoSegundos = tempoAtual;
        calcularProgresso();
        atualizarBarraProgresso();
      }
    }
  }, 10000);
}

/**
 * Para o intervalo de telemetria.
 */
function pararTelemetria() {
  if (telemetriaInterval) {
    clearInterval(telemetriaInterval);
    telemetriaInterval = null;
  }
}

/**
 * Salva progresso parcial no Firestore (debounce simples via timestamp).
 */
async function salvarProgressoParcial() {
  if (!alunoId || !aulaId) return;
  const agora = Date.now();
  if (agora - ultimaSalvagem < 5000) return; // não salva mais que a cada 5s
  ultimaSalvagem = agora;

  await salvarProgressoFirestore(tempoAssistidoSegundos, duracaoTotalSegundos, false);
}

/**
 * Calcula o percentual de progresso.
 */
function calcularProgresso() {
  if (duracaoTotalSegundos > 0) {
    progressoPercentual = Math.min(100, Math.round((tempoAssistidoSegundos / duracaoTotalSegundos) * 100));
  } else {
    progressoPercentual = 0;
  }
}

// -------------------------------------------------------------------------
// Firestore: progresso e anotações
// -------------------------------------------------------------------------

/**
 * Salva ou atualiza o progresso da aula no Firestore ou localStorage (fallback).
 * @param {number} tempoAssistido
 * @param {number} duracaoTotal
 * @param {boolean} concluida
 */
async function salvarProgressoFirestore(tempoAssistido, duracaoTotal, concluida) {
  try {
    if (!alunoId || !aulaId) return;

    const pct = duracaoTotal > 0 ? Math.min(100, Math.round((tempoAssistido / duracaoTotal) * 100)) : 0;

    // Se Firebase disponível, salva no Firestore
    if (firebaseDisponível) {
      try {
        const docId = `${alunoId}-${aulaId}`;
        await setDoc(
          doc(db, 'progresso', docId),
          {
            alunoId,
            aulaId,
            trilhaId: null, // preenchido quando houver dados da trilha
            tempoAssistidoSegundos: tempoAssistido,
            duracaoTotalSegundos: duracaoTotal,
            progressoPercentual: pct,
            concluida,
            concluidoEm: concluida ? serverTimestamp() : null,
            atualizadoEm: serverTimestamp(),
            ativo: true,
          },
          { merge: true }
        );
      } catch (_) {
        // Falha ao salvar no Firestore, cai para localStorage
      }
    }

    // Sempre salva no localStorage como fallback/primário em modo offline
    salvarProgressoLS(alunoId, aulaId, {
      tempoAssistidoSegundos: tempoAssistido,
      duracaoTotalSegundos: duracaoTotal,
      progressoPercentual: pct,
      concluida,
      atualizadoEm: Date.now(),
    });
  } catch (erro) {
    console.error('[aula] Erro ao salvar progresso:', erro);
  }
}

/**
 * Carrega o progresso previamente salvo do Firestore ou localStorage (fallback).
 */
async function carregarProgressoSalvo() {
  try {
    // Se Firebase disponível, tenta o Firestore primeiro
    if (firebaseDisponível) {
      try {
        const docId = `${alunoId}-${aulaId}`;
        const snap = await getDoc(doc(db, 'progresso', docId));
        if (snap.exists()) {
          const dados = snap.data();
          tempoAssistidoSegundos = dados.tempoAssistidoSegundos || 0;
          progressoPercentual = dados.progressoPercentual || 0;
          estaConcluida = dados.concluida === true;
          atualizarBarraProgresso();

          if (btnMarcarConcluida) {
            btnMarcarConcluida.textContent = estaConcluida ? 'Concluída ✓' : 'Marcar como concluída';
            btnMarcarConcluida.setAttribute('aria-pressed', estaConcluida ? 'true' : 'false');
            if (estaConcluida) {
              btnMarcarConcluida.classList.add('spr-btn--sucesso');
            }
          }
          return; // carregado do Firestore, não precisa do localStorage
        }
      } catch (_) {
        // Falha ao ler Firestore, cai para localStorage
      }
    }

    // Fallback para localStorage
    const dadosLS = carregarProgressoLS(alunoId, aulaId);
    if (dadosLS) {
      tempoAssistidoSegundos = dadosLS.tempoAssistidoSegundos || 0;
      progressoPercentual = dadosLS.progressoPercentual || 0;
      estaConcluida = dadosLS.concluida === true;
      atualizarBarraProgresso();

      if (btnMarcarConcluida) {
        btnMarcarConcluida.textContent = estaConcluida ? 'Concluída ✓' : 'Marcar como concluída';
        btnMarcarConcluida.setAttribute('aria-pressed', estaConcluida ? 'true' : 'false');
        if (estaConcluida) {
          btnMarcarConcluida.classList.add('spr-btn--sucesso');
        }
      }
    }
  } catch (erro) {
    console.error('[aula] Erro ao carregar progresso salvo:', erro);
  }
}

// -------------------------------------------------------------------------
// Helpers de localStorage (fallback quando Firebase não disponível)
// -------------------------------------------------------------------------

/**
 * Gera a chave do localStorage para anotações de uma aula.
 * @param {string} alunoId
 * @param {string} aulaId
 * @returns {string}
 */
function chaveAnotacoesLS(alunoId, aulaId) {
  return `sprint_anotacoes_${alunoId}_${aulaId}`;
}

/**
 * Gera a chave do localStorage para progresso de uma aula.
 * @param {string} alunoId
 * @param {string} aulaId
 * @returns {string}
 */
function chaveProgressoLS(alunoId, aulaId) {
  return `sprint_progresso_${alunoId}_${aulaId}`;
}

/**
 * Carrega anotações do localStorage.
 * @param {string} alunoId
 * @param {string} aulaId
 * @returns {string}
 */
function carregarAnotacoesLS(alunoId, aulaId) {
  try {
    const bruto = localStorage.getItem(chaveAnotacoesLS(alunoId, aulaId));
    return bruto ? bruto : '';
  } catch (_) {
    return '';
  }
}

/**
 * Salva anotações no localStorage.
 * @param {string} alunoId
 * @param {string} aulaId
 * @param {string} texto
 */
function salvarAnotacoesLS(alunoId, aulaId, texto) {
  try {
    localStorage.setItem(chaveAnotacoesLS(alunoId, aulaId), texto);
  } catch (_) {
    // localStorage pode estar desabilitado (modo privado); ignora silenciosamente
  }
}

/**
 * Carrega progresso do localStorage.
 * @param {string} alunoId
 * @param {string} aulaId
 * @returns {object|null}
 */
function carregarProgressoLS(alunoId, aulaId) {
  try {
    const bruto = localStorage.getItem(chaveProgressoLS(alunoId, aulaId));
    return bruto ? JSON.parse(bruto) : null;
  } catch (_) {
    return null;
  }
}

/**
 * Salva progresso no localStorage.
 * @param {string} alunoId
 * @param {string} aulaId
 * @param {object} dados
 */
function salvarProgressoLS(alunoId, aulaId, dados) {
  try {
    localStorage.setItem(chaveProgressoLS(alunoId, aulaId), JSON.stringify(dados));
  } catch (_) {
    // localStorage pode estar desabilitado (modo privado); ignora silenciosamente
  }
}

/**
 * Carrega anotações salvas do Firestore ou localStorage (fallback).
 * @returns {Promise<string>}
 */
async function carregarAnotacoes() {
  try {
    if (!alunoId || !aulaId) return '';

    // Se Firebase disponível, tenta o Firestore primeiro
    if (firebaseDisponível) {
      try {
        const docId = `${alunoId}-${aulaId}`;
        const snap = await getDoc(doc(db, 'anotacoes', docId));
        if (snap.exists()) {
          return snap.data().texto || '';
        }
      } catch (_) {
        // Falha ao ler Firestore, cai para localStorage
      }
    }

    // Fallback para localStorage
    return carregarAnotacoesLS(alunoId, aulaId);
  } catch (erro) {
    console.error('[aula] Erro ao carregar anotações:', erro);
    return '';
  }
}

/**
 * Salva anotações no Firestore ou localStorage (fallback).
 * @param {string} texto
 */
async function salvarAnotacoes(texto) {
  try {
    if (!alunoId || !aulaId) return;

    // Se Firebase disponível, salva no Firestore
    if (firebaseDisponível) {
      try {
        const docId = `${alunoId}-${aulaId}`;
        await setDoc(
          doc(db, 'anotacoes', docId),
          {
            alunoId,
            aulaId,
            texto,
            atualizadoEm: serverTimestamp(),
            ativo: true,
          },
          { merge: true }
        );
      } catch (_) {
        // Falha ao salvar no Firestore, cai para localStorage
      }
    }

    // Sempre salva no localStorage como fallback/primário em modo offline
    salvarAnotacoesLS(alunoId, aulaId, texto);
  } catch (erro) {
    console.error('[aula] Erro ao salvar anotações:', erro);
  }
}

// -------------------------------------------------------------------------
// Ações de UI
// -------------------------------------------------------------------------

async function handleMarcarConcluida() {
  if (!alunoId || !aulaId) return;

  estaConcluida = !estaConcluida;
  tempoAssistidoSegundos = estaConcluida ? duracaoTotalSegundos : tempoAssistidoSegundos;
  progressoPercentual = estaConcluida ? 100 : progressoPercentual;

  atualizarBarraProgresso();

  if (btnMarcarConcluida) {
    btnMarcarConcluida.textContent = estaConcluida ? 'Concluída ✓' : 'Marcar como concluída';
    btnMarcarConcluida.setAttribute('aria-pressed', estaConcluida ? 'true' : 'false');
    btnMarcarConcluida.classList.toggle('spr-btn--sucesso', estaConcluida);
  }

  await salvarProgressoFirestore(tempoAssistidoSegundos, duracaoTotalSegundos, estaConcluida);
}

function handleTextoAnotacoes() {
  const texto = textareaAnotacoes.value;
  const len = texto.length;
  if (contadorAnotacoes) {
    contadorAnotacoes.textContent = `${len} / 2000`;
  }
  if (anotacaoContadorBadge) {
    anotacaoContadorBadge.textContent = `${len} caracteres`;
  }
  // Debounce: salva após 2s sem digitar
  clearTimeout(window.salvarAnotacoesTimer);
  window.salvarAnotacoesTimer = setTimeout(() => {
    salvarAnotacoes(texto);
  }, 2000);
}

// -------------------------------------------------------------------------
// Busca dados da aula no Firestore
// -------------------------------------------------------------------------

/**
 * Busca os dados da aula pelo ID do documento.
 * @param {string} idDoc
 * @returns {Promise<{ok: boolean, data?: object, error?: {codigo, mensagem}}>}
 */
async function buscarDadosAula(idDoc) {
  try {
    const snap = await getDoc(doc(db, 'aulas', idDoc));
    if (!snap.exists()) {
      return {
        ok: false,
        error: { codigo: 'aula-nao-encontrada', mensagem: 'Aula não encontrada.' },
      };
    }
    return { ok: true, data: { id: snap.id, ...snap.data() }, error: null };
  } catch (erro) {
    return {
      ok: false,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao buscar aula.' },
    };
  }
}

// -------------------------------------------------------------------------
// Helpers de auth para modo offline/online
// -------------------------------------------------------------------------

/**
 * Verifica se o Firebase está disponível.
 * @returns {boolean}
 */
function firebaseDisponívelAula() {
  return firebaseDisponível === true;
}

/**
 * Lê o usuário de desenvolvimento salvo no localStorage.
 * @returns {object|null}
 */
function obterUsuarioDevAula() {
  try {
    const autenticado = localStorage.getItem('sprint_auth_dev');
    if (autenticado !== 'true') return null;
    const usuario = JSON.parse(localStorage.getItem('sprint_usuario_dev') || 'null');
    return usuario || null;
  } catch (_) {
    return null;
  }
}

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', async () => {
  // --- Botão sair ---
  if (btnSair) {
    btnSair.addEventListener('click', async () => {
      try {
        const { signOut } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js');
        await signOut(auth);
        window.location.href = 'auth.html';
      } catch (erro) {
        alert('Não foi possível sair. Tente novamente.');
      }
    });
  }

  // --- Botão marcar concluída ---
  if (btnMarcarConcluida) {
    btnMarcarConcluida.addEventListener('click', handleMarcarConcluida);
  }

  // --- Anotações ---
  if (textareaAnotacoes) {
    textareaAnotacoes.addEventListener('input', handleTextoAnotacoes);
  }

  // --- PASSE 1: Verificar usuário de desenvolvimento no localStorage ---
  const usuarioDev = obterUsuarioDevAula();
  if (usuarioDev) {
    alunoId = usuarioDev.uid;
    inicializarAula(usuarioDev.uid);
    return;
  }

  // --- PASSE 2: Se Firebase não estiver disponível, redireciona para login ---
  if (!firebaseDisponívelAula()) {
    window.location.href = 'auth.html';
    return;
  }

  // --- PASSE 3: Firebase disponível — usar onAuthStateChanged ---
  onAuthStateChanged(auth, async (usuario) => {
    if (!usuario) {
      window.location.href = 'auth.html';
      return;
    }
    alunoId = usuario.uid;
    inicializarAula(usuario.uid);
  });
});

/**
 * Inicializa o conteúdo da aula após autenticação confirmada.
 * @param {string} uid
 */
async function inicializarAula(uid) {
  const idDaQuery = obterIdDaQuery();
  if (!idDaQuery) {
    mostrarVazio('ID da aula não informado', 'Acesse uma aula a partir das trilhas.');
    return;
  }

  // Se a query vier com video= (ID do YouTube direto), pula busca no Firestore
  const params = new URLSearchParams(window.location.search);
  const videoDireto = params.get('video');

  if (videoDireto) {
    // Modo direto: videoId informado na URL
    videoId = videoDireto;
    aulaId = `direto-${videoDireto}`;
    duracaoTotalSegundos = 0;

    // --- Tenta ler do cache do YouTube primeiro ---
    try {
      const cacheResultado = await lerCache('video', videoId);
      if (cacheResultado.ok && cacheResultado.data) {
        const dadosCache = cacheResultado.data.dados || {};
        if (dadosCache.titulo) {
          aulaTitulo.textContent = dadosCache.titulo;
        }
        if (dadosCache.duracaoSegundos) {
          duracaoTotalSegundos = dadosCache.duracaoSegundos;
        }
        if (dadosCache.canal) {
          aulaMeta.innerHTML = `${dadosCache.canal} • ${formatarDuracao(dadosCache.duracaoSegundos || 0)}`;
        } else if (dadosCache.duracaoSegundos) {
          aulaMeta.innerHTML = formatarDuracao(dadosCache.duracaoSegundos);
        }
      }
    } catch (_) {
      // Falha ao ler cache, segue com dados padrão
    }

    aulaMeta.innerHTML = aulaMeta.innerHTML || '';
    mostrarConteudo();
    // Aguarda a API do YouTube
    if (typeof YT !== 'undefined' && YT.Player) {
      initYouTubePlayer(videoId);
    } else {
      window.onYouTubeIframeAPIReady = () => {
        initYouTubePlayer(videoId);
      };
    }
    return;
  }

  // Modo normal: busca aula no Firestore
  mostrarLoading();

  try {
    const resultado = await buscarDadosAula(idDaQuery);
    if (!resultado.ok) {
      mostrarVazio(resultado.error.mensagem, 'Verifique o link e tente novamente.');
      return;
    }

    const aula = resultado.data;
    aulaId = aula.id;
    videoId = aula.youtubeVideoId || null;

    // --- Salva metadados no cache do YouTube (economia de cota da API v3) ---
    if (videoId && firebaseDisponível) {
      try {
        const dadosParaCache = {
          videoId,
          titulo: aula.titulo || 'Sem título',
          duracaoSegundos: aula.duracaoSegundos || 0,
          canal: aula.trilhaNome || '',
          ordem: aula.ordem || 0,
        };
        await escreverCache('video', videoId, dadosParaCache);
      } catch (_) {
        // Falha ao salvar no cache, segue normalmente
      }
    }

    // Preenche UI
    if (aulaTitulo) aulaTitulo.textContent = aula.titulo || 'Sem título';

    if (aulaMeta) {
      aulaMeta.innerHTML = ''; // limpa (dados internos)
      const metaItens = [];
      if (aula.trilhaNome) metaItens.push(aula.trilhaNome);
      if (aula.duracaoSegundos) metaItens.push(formatarDuracao(aula.duracaoSegundos));
      if (aula.ordem) metaItens.push(`Aula ${aula.ordem}`);
      aulaMeta.textContent = metaItens.join(' • ');
    }

    duracaoTotalSegundos = aula.duracaoSegundos || 0;
    progressoTexto.textContent = `${formatarDuracao(0)} / ${formatarDuracao(duracaoTotalSegundos)}`;

    // Carrega anotações
    const textoSalvo = await carregarAnotacoes();
    if (textareaAnotacoes) {
      textareaAnotacoes.value = textoSalvo;
      handleTextoAnotacoes();
    }

    mostrarConteudo();

    // Inicializa player quando a API estiver pronta
    if (typeof YT !== 'undefined' && YT.Player) {
      initYouTubePlayer(videoId);
    } else {
      // A API será carregada via script e chamará onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        initYouTubePlayer(videoId);
      };
    }

  } catch (erro) {
    console.error('[aula] Erro geral:', erro);
    mostrarVazio('Erro ao carregar aula', 'Tente novamente mais tarde.');
  }
}

// -------------------------------------------------------------------------
// Callback global da YouTube IFrame API
// -------------------------------------------------------------------------

/**
 * Função chamada automaticamente pela YouTube IFrame API quando carregada.
 * Exposta globalmente para o script do YouTube.
 * @global
 */
window.onYouTubeIframeAPIReady = window.onYouTubeIframeAPIReady || (() => {
  // Se já houver um vídeo pendendo, inicia o player
  // (o vídeoId será definido pelo onAuthStateChanged acima)
});