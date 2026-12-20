/**
 * @fileoverview js/services/youtubeCache.service.js
 * Camada de cache do YouTube no Cloud Firestore (coleção `youtubeCache`).
 *
 * CONTRATO: todas as funções retornam { ok, data, error }
 *
 * OBJETIVO:
 * - Evitar chamadas repetidas à YouTube Data API v3 (economia de cota diária).
 * - Armazenar metadados de vídeos e playlists por TTL (time-to-live).
 * - Leitura: retorna do cache se válido (não expirado); senão, null.
 * - Escrita: salva/atualiza metadados buscados da API do YouTube.
 *
 * SEGURANÇA:
 * - Coleção somente leitura para usuários autenticados (Security Rules bloqueiam escrita direta do front).
 * - Escrita futura será feita via Cloud Function ou Admin SDK (backend).
 */

import { db } from '../config/firebase.js';

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// -------------------------------------------------------------------------
// Tipos
// -------------------------------------------------------------------------

/**
 * @typedef {object} YoutubeCacheEntry
 * @property {string} id - ID do documento (ex: 'video:dQw4w9WgXcQ' ou 'playlist:PLxx')
 * @property {string} tipo - 'video' | 'playlist' | 'search'
 * @property {object} dados - Dados brutos da YouTube Data API v3 (já parseados)
 * @property {FirebaseFirestore.Timestamp} criadoEm
 * @property {FirebaseFirestore.Timestamp} expiraEm - Quando o cache expira
 * @property {boolean} ativo
 */

/**
 * @typedef {object} ResultadoCache
 * @property {boolean} ok
 * @property {YoutubeCacheEntry | null} data
 * @property {{ codigo: string, mensagem: string } | null} error
 */

// -------------------------------------------------------------------------
// Constantes
// -------------------------------------------------------------------------

/**
 * TTL padrão de cache: 24 horas (em milissegundos).
 * YouTube metadados mudam pouco; 24h equilibra frescor e economia de cota.
 * @type {number}
 */
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Gera o ID do documento no Firestore para um item de cache.
 * @param {string} tipo - 'video' | 'playlist' | 'search'
 * @param {string} chave - ID do vídeo/playlist ou query de busca
 * @returns {string}
 */
function gerarIdCache(tipo, chave) {
  return `${tipo}:${chave.toLowerCase().replace(/\s+/g, '-')}`;
}

// -------------------------------------------------------------------------
// Ler do cache
// -------------------------------------------------------------------------

/**
 * Busca uma entrada no youtubeCache se existir e não estiver expirada.
 * @param {string} tipo - 'video' | 'playlist' | 'search'
 * @param {string} chave - Identificador do item
 * @returns {Promise<ResultadoCache>}
 */
async function lerCache(tipo, chave) {
  try {
    if (!tipo || !chave) {
      return {
        ok: false,
        data: null,
        error: { codigo: 'chave-invalida', mensagem: 'Tipo e chave são obrigatórios.' },
      };
    }

    const idDoc = gerarIdCache(tipo, chave);
    const snap = await getDoc(doc(db, 'youtubeCache', idDoc));

    if (!snap.exists()) {
      return { ok: true, data: null, error: null }; // cache miss (não é erro)
    }

    const dados = snap.data();

    // Verifica expiração
    const expiraEm = dados.expiraEm;
    if (expiraEm) {
      const dataExpiracao = expiraEm.toDate ? expiraEm.toDate() : new Date(expiraEm);
      if (new Date() > dataExpiracao) {
        return { ok: true, data: null, error: null }; // expirado → cache miss
      }
    }

    return { ok: true, data: { id: snap.id, ...dados }, error: null };
  } catch (erro) {
    return {
      ok: false,
      data: null,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao ler cache do YouTube.' },
    };
  }
}

// -------------------------------------------------------------------------
// Escrever no cache
// -------------------------------------------------------------------------

/**
 * Salva ou atualiza uma entrada no youtubeCache.
 * Normalmente chamado pelo serviço YouTube após buscar dados da API v3.
 * @param {string} tipo - 'video' | 'playlist' | 'search'
 * @param {string} chave - Identificador do item
 * @param {object} dados - Dados já parseados da API
 * @param {number} ttlMs - TTL personalizado em ms (padrão: 24h)
 * @returns {Promise<{ok: boolean, data?: null, error?: {codigo, mensagem}}>}
 */
async function escreverCache(tipo, chave, dados, ttlMs = CACHE_TTL_MS) {
  try {
    if (!tipo || !chave || !dados) {
      return {
        ok: false,
        error: { codigo: 'campos-obrigatorios', mensagem: 'Tipo, chave e dados são obrigatórios.' },
      };
    }

    const idDoc = gerarIdCache(tipo, chave);
    const expiraEm = new Date(Date.now() + ttlMs);

    await setDoc(
      doc(db, 'youtubeCache', idDoc),
      {
        tipo,
        chave,
        dados,
        criadoEm: serverTimestamp(),
        expiraEm,
        ativo: true,
      },
      { merge: true }
    );

    return { ok: true, data: null };
  } catch (erro) {
    return {
      ok: false,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao escrever cache do YouTube.' },
    };
  }
}

// -------------------------------------------------------------------------
// Invalidação (opcional)
// -------------------------------------------------------------------------

/**
 * Marca uma entrada como inativa (soft delete) sem remover do Firestore.
 * Útil quando dados do YouTube mudam e precisam ser re-fetchados.
 * @param {string} tipo
 * @param {string} chave
 * @returns {Promise<{ok: boolean, error?: {codigo, mensagem}}>}
 */
async function invalidarCache(tipo, chave) {
  try {
    const idDoc = gerarIdCache(tipo, chave);
    await updateDoc(doc(db, 'youtubeCache', idDoc), {
      ativo: false,
    });
    return { ok: true };
  } catch (erro) {
    return {
      ok: false,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao invalidar cache.' },
    };
  }
}

// -------------------------------------------------------------------------
// Exportações
// -------------------------------------------------------------------------

export {
  lerCache,
  escreverCache,
  invalidarCache,
  CACHE_TTL_MS,
  gerarIdCache,
};