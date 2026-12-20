/**
 * @fileoverview js/router.js
 * Roteador SPA leve (history API) para o Sprint.
 * Sem dependências externas. Gerencia navegação entre páginas HTML
 * preservando o estado de autenticação.
 *
 * Uso:
 *   import { router } from './router.js';
 *   router.navigate('/aluno-home.html');
 */

const rotas = new Map();

/**
 * Registra uma rota e seu callback de renderização.
 * @param {string} caminho
 * @param {Function} callback
 */
export function registrarRota(caminho, callback) {
  rotas.set(caminho, callback);
}

/**
 * Navega para um caminho usando history.pushState.
 * @param {string} caminho
 */
export function navegar(caminho) {
  window.history.pushState({}, '', caminho);
  dispatchRota(caminho);
}

/**
 * Dispara o callback da rota atual.
 * @param {string} caminho
 */
function dispatchRota(caminho) {
  const callback = rotas.get(caminho);
  if (callback) {
    callback();
  } else {
    // Fallback para 404 se não houver rota registrada
    console.warn(`[router] Rota não registrada: ${caminho}`);
  }
}

/**
 * Inicializa o roteador ouvindo popstate e carga inicial.
 */
export function initRouter() {
  window.addEventListener('popstate', () => {
    dispatchRota(window.location.pathname.split('/').pop() || 'index.html');
  });

  // Dispara rota inicial
  const inicial = window.location.pathname.split('/').pop() || 'index.html';
  dispatchRota(inicial);
}

export const router = { registrarRota, navegar, initRouter };
