/**
 * @fileoverview js/main.js
 * Entry point da aplicação Sprint (ES Modules, sem bundler).
 *
 * Inicializa Firebase, roteador e listeners globais.
 * Cada página pode importar este módulo ou inicializar sozinha.
 */

import { initRouter } from './router.js';
import { auth, db, firebaseDisponível } from './config/firebase.js';

import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

/**
 * Estado global reativo mínimo da aplicação.
 * @type {{ usuario: import('firebase/auth').User | null, role: string | null }}
 */
export const estado = {
  usuario: null,
  role: null,
};

/**
 * Lê o role do usuário no Firestore (coleção users, documento uid).
 * @param {string} uid
 * @returns {Promise<string|null>} role ('aluno' | 'professor' | null)
 */
async function obterRoleFirestore(uid) {
  try {
    if (!firebaseDisponível) return null;
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const dados = snap.data();
    return dados.role || null;
  } catch (_) {
    return null;
  }
}

/**
 * Inicializa a aplicação: escuta mudanças de auth, lê o role real do Firestore
 * e prepara o roteador.
 */
export async function initApp() {
  onAuthStateChanged(auth, async (usuario) => {
    estado.usuario = usuario;

    if (!usuario) {
      estado.role = null;
      return;
    }

    // Tenta ler o role real do Firestore
    const roleFirestore = await obterRoleFirestore(usuario.uid);
    if (roleFirestore) {
      estado.role = roleFirestore;
    } else {
      // Fallback: se Firebase não configurado, verifica localStorage de desenvolvimento
      try {
        const autenticado = localStorage.getItem('sprint_auth_dev');
        if (autenticado === 'true') {
          const usuarioDev = JSON.parse(localStorage.getItem('sprint_usuario_dev') || 'null');
          estado.role = usuarioDev ? usuarioDev.role : 'aluno';
        } else {
          estado.role = 'aluno';
        }
      } catch (_) {
        estado.role = 'aluno';
      }
    }
  });

  initRouter();
}

initApp();
