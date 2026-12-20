/**
 * @fileoverview js/services/codigosConvite.service.js
 * Serviço de dados para a coleção `codigosConvite` do Cloud Firestore.
 *
 * CONTRATO: todas as funções retornam { ok, data, error }
 *
 * SEGURANÇA:
 * - Somente professores podem criar/atualizar códigos próprios (bloqueado nas Security Rules).
 * - Alunos podem ler um código específico por ID (para validar), mas NÃO podem listar todos.
 * - O front valida defensivamente, mas a segurança final está nas Security Rules do Firestore.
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
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// -------------------------------------------------------------------------
// Tipos
// -------------------------------------------------------------------------

/**
 * @typedef {object} CodigoConvite
 * @property {string} id - ID do documento (geralmente o próprio código, ex: ABC-1234)
 * @property {string} professorId - UID do professor criador
 * @property {string} codigo - Código alfanumérico (ex: ING-2024-001)
 * @property {string} modalidade - Modalidade da trilha (ex: 'ingles', 'personal_trainer')
 * @property {boolean} ativo - Se o código pode ser usado
 * @property {number} usos - Quantas vezes já foi utilizado
 * @property {number|null} limiteUsos - Limite máximo de usos (null = ilimitado)
 * @property {FirebaseFirestore.Timestamp|null} expiraEm - Data de expiração
 * @property {FirebaseFirestore.Timestamp} criadoEm
 * @property {FirebaseFirestore.Timestamp} atualizadoEm
 */

/**
 * @typedef {object} ResultadoCodigoConvite
 * @property {boolean} ok
 * @property {CodigoConvite | null} data
 * @property {{ codigo: string, mensagem: string } | null} error
 */

/**
 * @typedef {object} ResultadoListaCodigos
 * @property {boolean} ok
 * @property {CodigoConvite[] | null} data
 * @property {{ codigo: string, mensagem: string } | null} error
 */

// -------------------------------------------------------------------------
// Criar código de convite (professor)
// -------------------------------------------------------------------------

/**
 * Cria um novo código de convite associado a um professor.
 * @param {string} professorId - UID do professor (do Firebase Auth)
 * @param {string} codigo - Código alfanumérico (ex: ING-2024-001)
 * @param {string} modalidade - Modalidade da trilha
 * @param {object} opcoes - Opções adicionais
 * @param {number|null} opcoes.limiteUsos - Limite de usos (null = ilimitado)
 * @param {FirebaseFirestore.Timestamp|null} opcoes.expiraEm - Data de expiração
 * @returns {Promise<{ok: boolean, data?: CodigoConvite, error?: {codigo, mensagem}}>}
 */
async function criarCodigoConvite(professorId, codigo, modalidade, opcoes = {}) {
  try {
    if (!professorId || typeof professorId !== 'string') {
      return {
        ok: false,
        error: { codigo: 'professor-invalido', mensagem: 'ID do professor inválido.' },
      };
    }

    if (!codigo || typeof codigo !== 'string' || codigo.trim().length === 0) {
      return {
        ok: false,
        error: { codigo: 'codigo-invalido', mensagem: 'O código de convite é obrigatório.' },
      };
    }

    if (!modalidade || typeof modalidade !== 'string') {
      return {
        ok: false,
        error: { codigo: 'modalidade-invalida', mensagem: 'Modalidade é obrigatória.' },
      };
    }

    const codigoLimpo = codigo.trim().toUpperCase();

    // Verifica se já existe um código com este ID (defesa em profundidade)
    const existente = await getDoc(doc(db, 'codigosConvite', codigoLimpo));
    if (existente.exists()) {
      return {
        ok: false,
        error: { codigo: 'codigo-duplicado', mensagem: 'Este código de convite já existe.' },
      };
    }

    const dados = {
      professorId,
      codigo: codigoLimpo,
      modalidade,
      ativo: true,
      usos: 0,
      limiteUsos: opcoes.limiteUsos || null,
      expiraEm: opcoes.expiraEm || null,
      criadoEm: serverTimestamp(),
      atualizadoEm: serverTimestamp(),
    };

    await setDoc(doc(db, 'codigosConvite', codigoLimpo), dados);

    return { ok: true, data: { id: codigoLimpo, ...dados }, error: null };
  } catch (erro) {
    return {
      ok: false,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao criar código de convite.' },
    };
  }
}

// -------------------------------------------------------------------------
// Listar códigos de convite de um professor
// -------------------------------------------------------------------------

/**
 * Lista códigos de convite ativos de um professor específico.
 * @param {string} professorId - UID do professor
 * @param {number} quantidadeMaxima - Máximo de resultados
 * @returns {Promise<ResultadoListaCodigos>}
 */
async function listarCodigosConviteDoProfessor(professorId, quantidadeMaxima = 20) {
  try {
    if (!professorId || typeof professorId !== 'string') {
      return {
        ok: false,
        data: null,
        error: { codigo: 'professor-invalido', mensagem: 'ID do professor inválido.' },
      };
    }

    const q = query(
      collection(db, 'codigosConvite'),
      where('professorId', '==', professorId),
      where('ativo', '==', true),
      orderBy('criadoEm', 'desc'),
      limit(quantidadeMaxima)
    );

    const snap = await getDocs(q);

    const codigos = snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));

    return { ok: true, data: codigos, error: null };
  } catch (erro) {
    return {
      ok: false,
      data: null,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao listar códigos de convite.' },
    };
  }
}

// -------------------------------------------------------------------------
// Buscar código de convite por ID (validação de aluno)
// -------------------------------------------------------------------------

/**
 * Busca um código de convite pelo seu ID (código alfanumérico).
 * Usado por alunos para validar o código antes de criar um vínculo.
 * @param {string} codigo - Código alfanumérico
 * @returns {Promise<ResultadoCodigoConvite>}
 */
async function buscarCodigoConvitePorId(codigo) {
  try {
    if (!codigo || typeof codigo !== 'string') {
      return {
        ok: false,
        data: null,
        error: { codigo: 'codigo-invalido', mensagem: 'Código de convite inválido.' },
      };
    }

    const codigoLimpo = codigo.trim().toUpperCase();
    const snap = await getDoc(doc(db, 'codigosConvite', codigoLimpo));

    if (!snap.exists()) {
      return {
        ok: false,
        data: null,
        error: { codigo: 'codigo-nao-encontrado', mensagem: 'Código de convite não encontrado.' },
      };
    }

    const dados = snap.data();

    return {
      ok: true,
      data: { id: snap.id, ...dados },
      error: null,
    };
  } catch (erro) {
    return {
      ok: false,
      data: null,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao buscar código de convite.' },
    };
  }
}

// -------------------------------------------------------------------------
// Desativar código de convite (soft delete)
// -------------------------------------------------------------------------

/**
 * Desativa um código de convite (não pode mais ser usado para novos vínculos).
 * Apenas o professor criador pode desativar.
 * @param {string} codigo - Código alfanumérico
 * @param {string} professorId - UID do professor (verificação nas Rules)
 * @returns {Promise<{ok: boolean, data?: null, error?: {codigo, mensagem}}>}
 */
async function desativarCodigoConvite(codigo, professorId) {
  try {
    if (!codigo || !professorId) {
      return {
        ok: false,
        error: { codigo: 'campos-obrigatorios', mensagem: 'Campos obrigatórios ausentes.' },
      };
    }

    const codigoLimpo = codigo.trim().toUpperCase();

    // Verifica se pertence ao professor (defesa em profundidade; Rules também bloqueiam)
    const snap = await getDoc(doc(db, 'codigosConvite', codigoLimpo));
    if (!snap.exists()) {
      return {
        ok: false,
        error: { codigo: 'codigo-nao-encontrado', mensagem: 'Código de convite não encontrado.' },
      };
    }

    const dados = snap.data();
    if (dados.professorId !== professorId) {
      return {
        ok: false,
        error: { codigo: 'nao-autorizado', mensagem: 'Você não é o criador deste código.' },
      };
    }

    await updateDoc(doc(db, 'codigosConvite', codigoLimpo), {
      ativo: false,
      atualizadoEm: serverTimestamp(),
    });

    return { ok: true, data: null };
  } catch (erro) {
    return {
      ok: false,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao desativar código de convite.' },
    };
  }
}

// -------------------------------------------------------------------------
// Exportações
// -------------------------------------------------------------------------

export {
  criarCodigoConvite,
  listarCodigosConviteDoProfessor,
  buscarCodigoConvitePorId,
  desativarCodigoConvite,
};