/**
 * @fileoverview js/services/trilhas.service.js
 * Serviço de dados para as coleções `trilhas` e `aulas` do Cloud Firestore.
 *
 * CONTRATO: todas as funções retornam { ok, data, error }
 *
 * ARQUITETURA AGNÓSTICA AO NICHO:
 * - `modalidade` é um campo string (ex: 'ingles', 'personal_trainer', 'musica').
 * - Os rótulos dinâmicos vêm de `configModalidade` (Partes 1/2), não do serviço.
 */

import { db } from '../config/firebase.js';

import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  getDoc,
  doc,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// -------------------------------------------------------------------------
// Tipos
// -------------------------------------------------------------------------

/**
 * @typedef {object} Trilha
 * @property {string} id
 * @property {string} nome
 * @property {string} modalidade
 * @property {string} nivel
 * @property {number} aulasTotais
 * @property {number} aulasConcluidas
 * @property {string} capaUrl
 * @property {boolean} ativo
 * @property {FirebaseFirestore.Timestamp} criadoEm
 */

/**
 * @typedef {object} Aula
 * @property {string} id
 * @property {string} trilhaId
 * @property {string} trilhaNome
 * @property {string} titulo
 * @property {string} descricao
 * @property {number} duracaoSegundos
 * @property {string} youtubeVideoId
 * @property {number} ordem
 * @property {boolean} ativo
 * @property {FirebaseFirestore.Timestamp} criadoEm
 */

// -------------------------------------------------------------------------
// Listar trilhas ativas (opcionalmente filtrado por modalidade)
// -------------------------------------------------------------------------

/**
 * Lista trilhas ativas. Se `modalidade` for informado, filtra por ela.
 * @param {string | null} modalidade
 * @param {number} quantidadeMaxima
 * @returns {Promise<{ok: boolean, data?: Trilha[], error?: {codigo, mensagem}}>}
 */
async function listarTrilhas(modalidade = null, quantidadeMaxima = 20) {
  try {
    let q = query(
      collection(db, 'trilhas'),
      where('ativo', '==', true),
      orderBy('criadoEm', 'desc'),
      limit(quantidadeMaxima)
    );

    if (modalidade) {
      q = query(
        collection(db, 'trilhas'),
        where('ativo', '==', true),
        where('modalidade', '==', modalidade),
        orderBy('criadoEm', 'desc'),
        limit(quantidadeMaxima)
      );
    }

    const snap = await getDocs(q);

    const trilhas = snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));

    return { ok: true, data: trilhas, error: null };
  } catch (erro) {
    return {
      ok: false,
      data: null,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao listar trilhas.' },
    };
  }
}

// -------------------------------------------------------------------------
// Buscar trilha por ID
// -------------------------------------------------------------------------

/**
 * Busca uma trilha pelo ID.
 * @param {string} trilhaId
 * @returns {Promise<{ok: boolean, data?: Trilha, error?: {codigo, mensagem}}>}
 */
async function buscarTrilhaPorId(trilhaId) {
  try {
    const snap = await getDoc(doc(db, 'trilhas', trilhaId));
    if (!snap.exists()) {
      return {
        ok: false,
        data: null,
        error: { codigo: 'trilha-nao-encontrada', mensagem: 'Trilha não encontrada.' },
      };
    }
    return { ok: true, data: { id: snap.id, ...snap.data() }, error: null };
  } catch (erro) {
    return {
      ok: false,
      data: null,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao buscar trilha.' },
    };
  }
}

// -------------------------------------------------------------------------
// Listar aulas de uma trilha
// -------------------------------------------------------------------------

/**
 * Lista aulas ativas de uma trilha, ordenadas por `ordem`.
 * @param {string} trilhaId
 * @returns {Promise<{ok: boolean, data?: Aula[], error?: {codigo, mensagem}}>}
 */
async function listarAulasDaTrilha(trilhaId) {
  try {
    if (!trilhaId) {
      return {
        ok: false,
        data: null,
        error: { codigo: 'trilha-invalida', mensagem: 'ID da trilha inválido.' },
      };
    }

    const q = query(
      collection(db, 'aulas'),
      where('trilhaId', '==', trilhaId),
      where('ativo', '==', true),
      orderBy('ordem', 'asc')
    );

    const snap = await getDocs(q);

    const aulas = snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));

    return { ok: true, data: aulas, error: null };
  } catch (erro) {
    return {
      ok: false,
      data: null,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao listar aulas.' },
    };
  }
}

// -------------------------------------------------------------------------
// Exportações
// -------------------------------------------------------------------------

export { listarTrilhas, buscarTrilhaPorId, listarAulasDaTrilha };