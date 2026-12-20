/**
 * @fileoverview js/config/firebase.js
 * Inicialização do Firebase SDK Modular (v9+) via CDN (ES Modules).
 *
 * POR QUE SDK MODULAR VIA CDN:
 * - Sem bundler (Webpack/Vite) por enquanto, conforme arquitetura Parte 1.
 * - Imports ESM nativos do navegador, tree-shaking do Firebase já aplicado no CDN.
 * - Carregamento assíncrono e cacheável pelo navegador.
 *
 * VERSÃO ESTÁVEL: 10.7.1 (substitua pela mais recente se desejar, mantendo o padrão modular).
 * Fontes oficiais:
 *   https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js
 *   https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js
 *   https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js
 *
 * SEGURANÇA: Este arquivo contém apenas placeholders. As chaves reais nunca devem
 * ser versionadas no Git. Use variáveis de ambiente no Firebase Hosting ou preencha
 * manualmente antes de publicar.
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

/**
 * Configuração do Firebase.
 * PREENCHA com os valores do seu projeto no Firebase Console >
 * Configurações do projeto > Seus apps > SDK do Firebase > Config.
 */
const firebaseConfig = {
  // Colar aqui a chave pública do projeto (segura para expor no front-end)
  apiKey: 'COLE_SUA_API_KEY_AQUI',

  // Domínio de autenticação gerado pelo Firebase (ex: projeto.firebaseapp.com)
  authDomain: 'COLE_SEU_AUTH_DOMAIN_AQUI',

  // ID do projeto no Google Cloud / Firebase
  projectId: 'COLE_SEU_PROJECT_ID_AQUI',

  // Bucket do Cloud Storage (opcional neste estágio, mas exigido pelo SDK)
  storageBucket: 'COLE_SEU_STORAGE_BUCKET_AQUI',

  // ID do remetente do Cloud Messaging (opcional neste estágio)
  messagingSenderId: 'COLE_SEU_MESSAGING_SENDER_ID_AQUI',

  // ID do app Firebase
  appId: 'COLE_SEU_APP_ID_AQUI',
};

/**
 * Configuração do Firebase (exportada para verificação de placeholders).
 * @type {{apiKey: string, authDomain: string, projectId: string, storageBucket: string, messagingSenderId: string, appId: string}}
 */
export { firebaseConfig };

// Verifica se as chaves do Firebase estão configuradas (não são placeholders)
function _chavesValidas(cfg) {
  return (
    cfg.apiKey &&
    cfg.apiKey !== 'COLE_SUA_API_KEY_AQUI' &&
    cfg.authDomain &&
    cfg.authDomain !== 'COLE_SEU_AUTH_DOMAIN_AQUI' &&
    cfg.projectId &&
    cfg.projectId !== 'COLE_SEU_PROJECT_ID_AQUI'
  );
}

// Inicializa o app Firebase (singleton) apenas se as chaves estiverem configuradas
// Se as chaves forem placeholders, o módulo não falha completamente;
// os serviços individuais verificam firebaseDisponível antes de usar.
let app;
let auth;
let db;
let firebaseDisponível = false;

if (_chavesValidas(firebaseConfig)) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    firebaseDisponível = true;
  } catch (erro) {
    console.warn('[Firebase] Não foi possível inicializar. Modo offline ativado.', erro);
  }
} else {
  console.info('[Firebase] Chaves não configuradas. Modo offline ativado.');
}

/**
 * Indica se o Firebase está disponível (chaves configuradas corretamente).
 * @type {boolean}
 */
export { firebaseDisponível };

/**
 * Instância do Firebase Auth. Pode ser undefined se o Firebase não estiver disponível.
 * @type {import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js').Auth | undefined}
 */
export { auth };

/**
 * Instância do Cloud Firestore. Pode ser undefined se o Firebase não estiver disponível.
 * @type {import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js').Firestore | undefined}
 */
export { db };

export default { app, auth, db, firebaseDisponível };