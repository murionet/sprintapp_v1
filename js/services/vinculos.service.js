/**
 * @fileoverview js/services/vinculos.service.js
 * Serviço de dados para a coleção `vinculos` do Cloud Firestore.
 *
 * CONTRATO: todas as funções retornam { ok, data, error }
 *
 * SEGURANÇA:
 * - Um aluno só pode criar vínculos para si mesmo (uid do auth).
 * - A listagem pública de todos os vínculos é bloqueada nas Security Rules;
 *   o front só consulta vínculos do aluno logado.
 */

import { db } from '../config/firebase.js';

import {
  collection,
  query,
  where,
  getDocs,
  setDoc,
  doc,
  deleteDoc,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// -------------------------------------------------------------------------
// Tipos
// -------------------------------------------------------------------------

/**
 * @typedef {object} Vinculo
 * @property {string} alunoId
 * @property {string} professorId
 * @property {string} modalidade
 * @property {string} codigoConvite
 * @property {boolean} ativo
 * @property {FirebaseFirestore.Timestamp} criadoEm
 * @property {FirebaseFirestore.Timestamp} atualizadoEm
 */

/**
 * @typedef {object} ResultadoVinculos
 * @property {boolean} ok
 * @property {Vinculo[] | null} data
 * @property {{ codigo: string, mensagem: string } | null} error
 */

// -------------------------------------------------------------------------
// Listar vínculos ativos de um aluno
// -------------------------------------------------------------------------

/**
 * Lista todos os vínculos ativos de um aluno (seus professores/modalidades).
 * @param {string} alunoId
 * @returns {Promise<ResultadoVinculos>}
 */
async function listarVinculosDoAluno(alunoId) {
  try {
    if (!alunoId || typeof alunoId !== 'string') {
      return {
        ok: false,
        data: null,
        error: { codigo: 'aluno-invalido', mensagem: 'ID do aluno inválido.' },
      };
    }

    const q = query(
      collection(db, 'vinculos'),
      where('alunoId', '==', alunoId),
      where('ativo', '==', true)
    );

    const snap = await getDocs(q);

    const vinculos = snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));

    return { ok: true, data: vinculos, error: null };
  } catch (erro) {
    return {
      ok: false,
      data: null,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao listar vínculos.' },
    };
  }
}

// -------------------------------------------------------------------------
// Criar vínculo (chamado após validação de código de convite)
// -------------------------------------------------------------------------

/**
 * Cria um vínculo aluno-professor-modalidade.
 * O ID do documento segue o padrão: {alunoId}-{professorId}-{modalidade}
 * para evitar duplicidade natural.
 * @param {string} alunoId
 * @param {string} professorId
 * @param {string} modalidade
 * @param {string} codigoConvite
 * @returns {Promise<{ok: boolean, data?: Vinculo, error?: {codigo, mensagem}}>}
 */
async function criarVinculo(alunoId, professorId, modalidade, codigoConvite) {
  try {
    if (!alunoId || !professorId || !modalidade) {
      return {
        ok: false,
        error: { codigo: 'campos-obrigatorios', mensagem: 'Todos os campos são obrigatórios.' },
      };
    }

    const docId = `${alunoId}-${professorId}-${modalidade}`;

    // Verifica se já existe (defesa em profundidade; Rules também bloqueiam)
    const existente = await getDoc(doc(db, 'vinculos', docId));
    if (existente.exists()) {
      return {
        ok: false,
        error: { codigo: 'vinculo-existente', mensagem: 'Vínculo já existe.' },
      };
    }

    const vinculo = {
      alunoId,
      professorId,
      modalidade,
      codigoConvite: codigoConvite || null,
      ativo: true,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };

    await setDoc(doc(db, 'vinculos', docId), vinculo);

    return { ok: true, data: { id: docId, ...vinculo } };
  } catch (erro) {
    return {
      ok: false,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao criar vínculo.' },
    };
  }
}

// -------------------------------------------------------------------------
// Desativar vínculo (soft delete)
// -------------------------------------------------------------------------

/**
 * Desativa um vínculo (soft delete) para não quebrar históricos de progresso.
 * @param {string} alunoId
 * @param {string} professorId
 * @param {string} modalidade
 * @returns {Promise<{ok: boolean, data?: null, error?: {codigo, mensagem}}>}
 */
async function desativarVinculo(alunoId, professorId, modalidade) {
  try {
    const docId = `${alunoId}-${professorId}-${modalidade}`;

    await updateDoc(doc(db, 'vinculos', docId), {
      ativo: false,
      atualizadoEm: new Date().toISOString(),
    });

    return { ok: true, data: null };
  } catch (erro) {
    return {
      ok: false,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao desativar vínculo.' },
    };
  }
}

// -------------------------------------------------------------------------
// Exportações
// -------------------------------------------------------------------------

export { listarVinculosDoAluno, criarVinculo, desativarVinculo };