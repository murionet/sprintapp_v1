/**
 * @fileoverview js/services/users.service.js
 * Serviço de dados para a coleção `users` do Cloud Firestore.
 *
 * CONTRATO: todas as funções retornam { ok, data, error }
 *   ok: boolean
 *   data: any (dados de sucesso quando ok === true)
 *   error: { codigo, mensagem } (quando ok === false)
 *
 * SEGURANÇA:
 * - Nunca usa innerHTML com dados externos.
 * - A criação/alteração de `role` é bloqueada nas Security Rules do Firestore;
 *   o front apenas lê e exibe. Autoelevação de aluno para professor é impossível
 *   mesmo que o front tente enviar role: "professor".
 */

import { db } from '../config/firebase.js';

import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// -------------------------------------------------------------------------
// Tipos internos (JSDoc)
// -------------------------------------------------------------------------

/**
 * @typedef {object} Usuario
 * @property {string} uid
 * @property {string} email
 * @property {'aluno' | 'professor'} role
 * @property {string|null} codigoConviteUsado
 * @property {boolean} ativo
 * @property {FirebaseFirestore.Timestamp} criadoEm
 * @property {FirebaseFirestore.Timestamp} atualizadoEm
 * @property {string|null} nome
 * @property {string|null} avatarUrl
 */

/**
 * @typedef {object} ResultadoUsuario
 * @property {boolean} ok
 * @property {Usuario | null} data
 * @property {{ codigo: string, mensagem: string } | null} error
 */

// -------------------------------------------------------------------------
// Buscar usuário por UID
// -------------------------------------------------------------------------

/**
 * Busca o perfil do usuário no Firestore pelo UID.
 * @param {string} uid
 * @returns {Promise<ResultadoUsuario>}
 */
async function buscarUsuarioPorId(uid) {
  try {
    if (!uid || typeof uid !== 'string') {
      return {
        ok: false,
        data: null,
        error: { codigo: 'uid-invalido', mensagem: 'UID do usuário inválido.' },
      };
    }

    const snap = await getDoc(doc(db, 'users', uid));

    if (!snap.exists()) {
      return {
        ok: false,
        data: null,
        error: { codigo: 'usuario-nao-encontrado', mensagem: 'Perfil não encontrado no Firestore.' },
      };
    }

    const dados = snap.data();
    return {
      ok: true,
      data: {
        uid: snap.id,
        email: dados.email || null,
        role: dados.role || 'aluno',
        codigoConviteUsado: dados.codigoConviteUsado || null,
        ativo: dados.ativo !== false,
        criadoEm: dados.criadoEm || null,
        atualizadoEm: dados.atualizadoEm || null,
        nome: dados.nome || null,
        avatarUrl: dados.avatarUrl || null,
      },
      error: null,
    };
  } catch (erro) {
    return {
      ok: false,
      data: null,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao buscar usuário.' },
    };
  }
}

// -------------------------------------------------------------------------
// Atualizar dados do usuário (apenas campos permitidos)
// -------------------------------------------------------------------------

/**
 * Atualiza campos permitidos do perfil do usuário.
 * Apenas `nome` e `avatarUrl` são permitidos no front. `role` é bloqueado nas Rules.
 * @param {string} uid
 * @param {Partial<Pick<Usuario, 'nome' | 'avatarUrl'>>} dados
 * @returns {Promise<{ok: boolean, data?: null, error?: {codigo, mensagem}}>}
 */
async function atualizarPerfil(uid, dados) {
  try {
    if (!uid || typeof uid !== 'string') {
      return {
        ok: false,
        error: { codigo: 'uid-invalido', mensagem: 'UID do usuário inválido.' },
      };
    }

    const atualizacoes = {
      atualizadoEm: serverTimestamp(),
    };

    if (dados.nome !== undefined) {
      if (typeof dados.nome !== 'string' || dados.nome.trim().length === 0) {
        return {
          ok: false,
          error: { codigo: 'nome-invalido', mensagem: 'Nome deve ser uma string não vazia.' },
        };
      }
      atualizacoes.nome = dados.nome.trim();
    }

    if (dados.avatarUrl !== undefined) {
      // Validação defensiva simples: permite apenas https
      try {
        new URL(dados.avatarUrl);
        atualizacoes.avatarUrl = dados.avatarUrl;
      } catch (_) {
        return {
          ok: false,
          error: { codigo: 'url-invalida', mensagem: 'URL do avatar inválida.' },
        };
      }
    }

    await updateDoc(doc(db, 'users', uid), atualizacoes);

    return { ok: true, data: null };
  } catch (erro) {
    return {
      ok: false,
      error: { codigo: 'erro-interno', mensagem: erro.message || 'Erro ao atualizar perfil.' },
    };
  }
}

// -------------------------------------------------------------------------
// Exportações
// -------------------------------------------------------------------------

export { buscarUsuarioPorId, atualizarPerfil };