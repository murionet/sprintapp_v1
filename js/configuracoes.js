/**
 * @fileoverview js/configuracoes.js
 * Lógica da página de configurações (configuracoes.html).
 *
 * Responsabilidades:
 * - Carregar preferências de acessibilidade do localStorage (persistência local).
 * - Aplicar atributos data-* no <html> para controlar temas via CSS:
 *     data-contrast="true"   → Alto Contraste (WCAG AAA)
 *     data-font-scale="lg"   → Fonte Grande
 *     data-density="compact" → Densidade Compacta
 *     data-reduced-motion="true" → Movimento Reduzido
 * - Alternar notificações (push, streak) com feedback visual.
 * - Salvar configurações e exibir mensagem de sucesso/erro.
 * - Logout.
 *
 * ARQUITETURA:
 * - As preferências são armazenadas localmente (localStorage) para não exigir
 *   chamada ao Firestore a cada navegação. Isso melhora performance e funciona
 *   off-line. Futuro: sincronizar com Firestore para multi-dispositivo.
 * - Sem innerHTML com dados externos; usa textContent e createElement.
 */

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const btnSair = document.getElementById('btn-sair-config');
const btnSalvar = document.getElementById('btn-salvar-config');
const mensagemEl = document.getElementById('config-mensagem');

// Toggles de acessibilidade
const chkAltoContraste = document.getElementById('chk-alto-contraste');
const chkFonteGrande = document.getElementById('chk-fonte-grande');
const chkDensidadeCompacta = document.getElementById('chk-densidade-compacta');
const chkMovimentoReduzido = document.getElementById('chk-movimento-reduzido');

// Toggles de notificação
const chkPush = document.getElementById('chk-push');
const chkStreak = document.getElementById('chk-streak');

// -------------------------------------------------------------------------
// Estado inicial (carrega do localStorage)
// -------------------------------------------------------------------------

const HTML_DOC = document.documentElement;
const STORAGE_KEY = 'sprint-configuracoes';

/**
 * Valores padrão das configurações.
 * @type {object}
 */
const PADRAO = {
  contraste: false,
  fonteGrande: false,
  densidadeCompacta: false,
  movimentoReduzido: false,
  notificacoesPush: true,
  lembreteStreak: true,
};

/**
 * Carrega configurações do localStorage.
 * @returns {object}
 */
function carregarConfiguracoes() {
  try {
    const bruto = localStorage.getItem(STORAGE_KEY);
    if (!bruto) return { ...PADRAO };
    const parse = JSON.parse(bruto);
    return { ...PADRAO, ...parse };
  } catch (_) {
    return { ...PADRAO };
  }
}

/**
 * Salva configurações no localStorage.
 * @param {object} cfg
 */
function salvarConfiguracoes(cfg) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch (_) {
    // localStorage pode estar desabilitado (modo privado); ignora silenciosamente
  }
}

/**
 * Aplica um atributo data-* no <html> conforme o valor booleano.
 * @param {string} atributo - Nome do atributo (ex: data-contrast)
 * @param {boolean} ativo
 */
function aplicarAtributo(atributo, ativo) {
  if (ativo) {
    HTML_DOC.setAttribute(atributo, 'true');
  } else {
    HTML_DOC.removeAttribute(atributo);
  }
}

/**
 * Aplica todas as configurações ao DOM (<html> data attributes).
 * @param {object} cfg
 */
function aplicarConfiguracoes(cfg) {
  // Acessibilidade
  aplicarAtributo('data-contrast', cfg.contraste);
  aplicarAtributo('data-font-scale', cfg.fonteGrande ? 'lg' : null);
  aplicarAtributo('data-density', cfg.densidadeCompacta ? 'compact' : null);
  aplicarAtributo('data-reduced-motion', cfg.movimentoReduzido);

  // Sincroniza checkboxes com o estado real (caso loaded do storage)
  if (chkAltoContraste) chkAltoContraste.checked = cfg.contraste;
  if (chkFonteGrande) chkFonteGrande.checked = cfg.fonteGrande;
  if (chkDensidadeCompacta) chkDensidadeCompacta.checked = cfg.densidadeCompacta;
  if (chkMovimentoReduzido) chkMovimentoReduzido.checked = cfg.movimentoReduzido;
  if (chkPush) chkPush.checked = cfg.notificacoesPush;
  if (chkStreak) chkStreak.checked = cfg.lembreteStreak;
}

// -------------------------------------------------------------------------
// Helpers de UI
// -------------------------------------------------------------------------

function limpar(el) {
  if (!el) return;
  el.innerHTML = '';
}

function mostrarMensagem(texto, tipo = 'sucesso') {
  if (!mensagemEl) return;
  mensagemEl.textContent = texto;
  mensagemEl.className = `spr-configuracoes__mensagem spr-configuracoes__mensagem--${tipo}`;
  mensagemEl.style.display = 'block';
  setTimeout(() => {
    mensagemEl.style.display = 'none';
  }, 5000);
}

function mostrarErro(mensagem) {
  mostrarMensagem(mensagem, 'erro');
}

function mostrarSucesso(mensagem) {
  mostrarMensagem(mensagem, 'sucesso');
}

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  // Carrega e aplica configurações salvas
  const cfg = carregarConfiguracoes();
  aplicarConfiguracoes(cfg);

  // --- Botão salvar ---
  if (btnSalvar) {
    btnSalvar.addEventListener('click', () => {
      const nova = {
        contraste: chkAltoContraste ? chkAltoContraste.checked : false,
        fonteGrande: chkFonteGrande ? chkFonteGrande.checked : false,
        densidadeCompacta: chkDensidadeCompacta ? chkDensidadeCompacta.checked : false,
        movimentoReduzido: chkMovimentoReduzido ? chkMovimentoReduzido.checked : false,
        notificacoesPush: chkPush ? chkPush.checked : true,
        lembreteStreak: chkStreak ? chkStreak.checked : true,
      };

      // Aplica imediatamente ao DOM
      aplicarConfiguracoes(nova);

      // Persiste
      salvarConfiguracoes(nova);

      mostrarSucesso('Configurações salvas com sucesso.');
    });
  }

  // --- Feedback imediato ao toggles (opcional, UX aprimorada) ---
  const toggles = [chkAltoContraste, chkFonteGrande, chkDensidadeCompacta, chkMovimentoReduzido, chkPush, chkStreak];
  toggles.forEach((toggle) => {
    if (!toggle) return;
    toggle.addEventListener('change', () => {
      // Aplica em tempo real sem esperar salvar (para acessibilidade imediata)
      const cfg = carregarConfiguracoes();
      if (toggle === chkAltoContraste) cfg.contraste = toggle.checked;
      if (toggle === chkFonteGrande) cfg.fonteGrande = toggle.checked;
      if (toggle === chkDensidadeCompacta) cfg.densidadeCompacta = toggle.checked;
      if (toggle === chkMovimentoReduzido) cfg.movimentoReduzido = toggle.checked;
      if (toggle === chkPush) cfg.notificacoesPush = toggle.checked;
      if (toggle === chkStreak) cfg.lembreteStreak = toggle.checked;
      aplicarConfiguracoes(cfg);
      salvarConfiguracoes(cfg);
    });
  });

  // --- Botão sair ---
  if (btnSair) {
    btnSair.addEventListener('click', async () => {
      try {
        const { signOut, auth } = await import('./config/firebase.js');
        const { signOut: signOutAuth } = await import(
          'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js'
        );
        // signOut já importado acima; usa diretamente
        await signOutAuth(auth);
        window.location.href = 'auth.html';
      } catch (erro) {
        mostrarErro('Não foi possível sair. Tente novamente.');
      }
    });
  }
});