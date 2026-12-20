/**
 * @fileoverview js/services/progresso.service.js
 * Serviço de dados para as coleções `progresso`, `aulas` e `respostas` do Cloud Firestore.
 *
 * CONTRATO: todas as funções retornam { ok, data, error }
 *
 * SOFT DELETE / ARQUIVAMENTO:
 * - Nunca deletamos documentos de progresso. Usamos campos `ativo`, `arquivadoEm`
 *   e `concluidoEm` para preservar históricos (streak, metas, relatórios).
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
  increment,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// -------------------------------------------------------------------------
// Tipos
// -------------------------------------------------------------------------

/**
 * @typedef {object} ProgressoAula
 * @property {string} alunoId
 * @property {string} aulaId
 * @property {string} trilhaId
 * @property {number} tempoAssistidoSegundos
 * @property {number} duracaoTotalSegundos
 * @property {number} progressoPercentual
 * @property {boolean} concluida
 * @property {FirebaseFirestore.Timestamp|null} concluidoEm
 * @property {FirebaseFirestore.Timestamp} atualizadoEm
 * @property {boolean} ativo
 */

/**
 * @typedef {object} EstatisticasAluno
 * @property {number} streakDias
 * @property {number} aulasSemana
 * @property {number} metaSemana
 * @property {number} totalAulasConcluidas
 */

// -------------------------------------------------------------------------
// Buscar ou criar progresso de uma aula para um aluno
// -------------------------------------------------------------------------

/**
 * Obtém o progresso de uma aula específica para um aluno.
 * Se não existir, retorna null (não cria automaticamente).
 * @param {string} alunoId
 * @param {string} aulaId
 * @returns {Promise<{ok: boolean, data?: ProgressoAula | null, error?: {codigo, mensagem}}>}
 */
async function buscarProgressoAula(alunoId, aulaId) {
  try {
    const docId = `${alunoId}-${aulaId}`;
    const snap = await getDoc(doc(db, 'progresso', docId));

    if (!snap.exists()) {
      return { ok: true, data: null, error: null };
    }

    return { ok: true, data: { id: snap.id, ...snap.data() }, error: null };
  } catch (erro) {
    return {
      ok: false,
      data: null,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao buscar progresso.' },
    };
  }
}

// -------------------------------------------------------------------------
// Salvar/atualizar progresso de uma aula
// -------------------------------------------------------------------------

/**
 * Salva ou atualiza o progresso de uma aula para um aluno.
 * Usa upsert via setDoc com merge.
 * @param {string} alunoId
 * @param {string} aulaId
 * @param {string} trilhaId
 * @param {number} tempoAssistidoSegundos
 * @param {number} duracaoTotalSegundos
 * @param {boolean} concluida
 * @returns {Promise<{ok: boolean, data?: ProgressoAula, error?: {codigo, mensagem}}>}
 */
async function salvarProgressoAula(
  alunoId,
  aulaId,
  trilhaId,
  tempoAssistidoSegundos,
  duracaoTotalSegundos,
  concluida = false
) {
  try {
    if (!alunoId || !aulaId || !trilhaId) {
      return {
        ok: false,
        error: { codigo: 'campos-obrigatorios', mensagem: 'Campos obrigatórios ausentes.' },
      };
    }

    const docId = `${alunoId}-${aulaId}`;
    const progressoPercentual = duracaoTotalSegundos > 0
      ? Math.min(100, Math.round((tempoAssistidoSegundos / duracaoTotalSegundos) * 100))
      : 0;

    const dados = {
      alunoId,
      aulaId,
      trilhaId,
      tempoAssistidoSegundos,
      duracaoTotalSegundos,
      progressoPercentual,
      concluida,
      concluidoEm: concluida ? serverTimestamp() : null,
      atualizadoEm: serverTimestamp(),
      ativo: true,
    };

    await setDoc(doc(db, 'progresso', docId), dados, { merge: true });

    return { ok: true, data: { id: docId, ...dados }, error: null };
  } catch (erro) {
    return {
      ok: false,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao salvar progresso.' },
    };
  }
}

// -------------------------------------------------------------------------
// Listar progresso do aluno (últimas aulas / não concluídas)
// -------------------------------------------------------------------------

/**
 * Lista documentos de progresso ativos de um aluno.
 * @param {string} alunoId
 * @param {number} quantidadeMaxima
 * @returns {Promise<{ok: boolean, data?: ProgressoAula[], error?: {codigo, mensagem}}>}
 */
async function listarProgressoDoAluno(alunoId, quantidadeMaxima = 50) {
  try {
    const q = query(
      collection(db, 'progresso'),
      where('alunoId', '==', alunoId),
      where('ativo', '==', true),
      orderBy('atualizadoEm', 'desc'),
      limit(quantidadeMaxima)
    );

    const snap = await getDocs(q);

    const lista = snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));

    return { ok: true, data: lista, error: null };
  } catch (erro) {
    return {
      ok: false,
      data: null,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao listar progresso.' },
    };
  }
}

// -------------------------------------------------------------------------
// Estatísticas rápidas (streak, aulas semana, meta)
// -------------------------------------------------------------------------

/**
 * Calcula estatísticas rápidas do aluno com base no progresso.
 * Esta é uma leitura agregada simples. Para escala futura, considerar
 * um documento de estatísticas atualizado via Cloud Functions.
 * @param {string} alunoId
 * @returns {Promise<{ok: boolean, data?: EstatisticasAluno, error?: {codigo, mensagem}}>}
 */
async function calcularEstatisticasRapidas(alunoId) {
  try {
    const q = query(
      collection(db, 'progresso'),
      where('alunoId', '==', alunoId),
      where('ativo', '==', true),
      where('concluida', '==', true)
    );

    const snap = await getDocs(q);

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const inicioSemana = new Date(hoje);
    inicioSemana.setDate(hoje.getDate() - hoje.getDay()); // domingo
    inicioSemana.setHours(0, 0, 0, 0);

    let aulasSemana = 0;
    let totalConcluidas = 0;
    const datasConclusao = new Set();

    snap.docs.forEach((docSnap) => {
      const dados = docSnap.data();
      totalConcluidas++;

      if (dados.concluidoEm) {
        const data = dados.concluidoEm.toDate ? dados.concluidoEm.toDate() : new Date(dados.concluidoEm);
        data.setHours(0, 0, 0, 0);

        if (data >= inicioSemana && data <= hoje) {
          aulasSemana++;
        }

        datasConclusao.add(data.toISOString().split('T')[0]);
      }
    });

    // Streak simplificado: dias consecutivos com aula concluída até hoje
    let streakDias = 0;
    let dataCheck = new Date(hoje);
    while (datasConclusao.has(dataCheck.toISOString().split('T')[0])) {
      streakDias++;
      dataCheck.setDate(dataCheck.getDate() - 1);
    }

    return {
      ok: true,
      data: {
        streakDias,
        aulasSemana,
        metaSemana: 5, // padrão; futuro: vir de config do usuário
        totalAulasConcluidas: totalConcluidas,
      },
      error: null,
    };
  } catch (erro) {
    return {
      ok: false,
      data: null,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao calcular estatísticas.' },
    };
  }
}

// -------------------------------------------------------------------------
// Exportações
// -------------------------------------------------------------------------

export {
  buscarProgressoAula,
  salvarProgressoAula,
  listarProgressoDoAluno,
  calcularEstatisticasRapidas,
};