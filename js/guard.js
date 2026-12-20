/**
 * @fileoverview js/guard.js
 * Guard de rotas para páginas privadas da Sprint.
 *
 * Responsabilidades:
 * 1. Verificar se o usuário está autenticado.
 * 2. Verificar se o papel do usuário corresponde à página acessada.
 * 3. Redirecionar automaticamente:
 *    - Não logado em página privada → auth.html
 *    - Aluno em página do professor → dashboard.html
 *    - Professor em página do aluno → professor-dashboard.html
 *    - Logado acessando auth.html → redireciona para o dashboard adequado
 *
 * USO: importe e chame iniciarGuarda() nas páginas privadas.
 *   - dashboard.html:       iniciarGuarda('aluno')
 *   - professor-dashboard.html: iniciarGuarda('professor')
 */

import { auth, firebaseDisponível } from './config/firebase.js';

import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

// -------------------------------------------------------------------------
// Constantes de rota
// -------------------------------------------------------------------------

const PAGINA_LOGIN = 'auth.html';
const PAGINA_DASHBOARD_ALUNO = 'dashboard.html';
const PAGINA_DASHBOARD_PROFESSOR = 'professor-dashboard.html';
const PAGINA_INDEX = 'index.html';

const CAMINHO_ATUAL = window.location.pathname.split('/').pop() || PAGINA_INDEX;

// -------------------------------------------------------------------------
// Funções auxiliares
// -------------------------------------------------------------------------

function redirecionar(destino) {
  window.location.replace(destino);
}

function obterUsuarioDev() {
  try {
    const autenticado = localStorage.getItem('sprint_auth_dev');
    if (autenticado !== 'true') return null;
    return JSON.parse(localStorage.getItem('sprint_usuario_dev') || 'null');
  } catch (_) {
    return null;
  }
}

function obterUsuarioFirebase(usuario) {
  return {
    uid: usuario.uid,
    email: usuario.email,
    role: usuario.role || 'aluno',
  };
}

/**
 * Verifica se o usuário logado pode acessar a página solicitada.
 * @param {string} papelUsuario - 'aluno' | 'professor'
 * @param {string} papelEsperado - 'aluno' | 'professor'
 * @returns {string|null} destino correto se não puder acessar, null se puder
 */
function verificarAcesso(papelUsuario, papelEsperado) {
  if (papelUsuario === papelEsperado) return null; // pode acessar
  return papelUsuario === 'professor' ? PAGINA_DASHBOARD_PROFESSOR : PAGINA_DASHBOARD_ALUNO;
}

// -------------------------------------------------------------------------
// Guard principal
// -------------------------------------------------------------------------

async function iniciarGuarda(papelEsperado) {
  // --- PASSE 1: Usuário de desenvolvimento (localStorage) ---
  const usuarioDev = obterUsuarioDev();
  if (usuarioDev) {
    const destinoCorreto = verificarAcesso(usuarioDev.role, papelEsperado);
    if (destinoCorreto) {
      redirecionar(destinoCorreto);
      return;
    }
    // Acesso permitido
    return;
  }

  // --- PASSE 2: Firebase não disponível ---
  if (!firebaseDisponível) {
    if (CAMINHO_ATUAL !== PAGINA_LOGIN && CAMINHO_ATUAL !== PAGINA_INDEX) {
      redirecionar(PAGINA_LOGIN);
    }
    return;
  }

  // --- PASSE 3: Firebase disponível ---
  onAuthStateChanged(auth, (usuario) => {
    if (!usuario) {
      if (CAMINHO_ATUAL !== PAGINA_LOGIN && CAMINHO_ATUAL !== PAGINA_INDEX) {
        redirecionar(PAGINA_LOGIN);
      }
      return;
    }

    // Usuário logado acessa a página de login → redireciona para o dashboard adequado
    if (CAMINHO_ATUAL === PAGINA_LOGIN) {
      const destino = usuario.role === 'professor' ? PAGINA_DASHBOARD_PROFESSOR : PAGINA_DASHBOARD_ALUNO;
      redirecionar(destino);
      return;
    }

    // Verifica se o papel corresponde à página
    const destinoCorreto = verificarAcesso(usuario.role, papelEsperado);
    if (destinoCorreto) {
      redirecionar(destinoCorreto);
      return;
    }
    // Acesso permitido: nada a fazer, a página segue carregando.
  });
}

export { iniciarGuarda, PAGINA_DASHBOARD_ALUNO, PAGINA_DASHBOARD_PROFESSOR, PAGINA_LOGIN, PAGINA_INDEX };