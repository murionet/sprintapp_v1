/**
 * @fileoverview js/seletor-data.js
 * Componente compartilhado: seletor visual de data (dia único) em modal.
 *
 * Reutilizável entre telas (Financeiro, Planos de Aula e futuras). Sem
 * dependência de framework e SEM bug de fuso horário: datas são construídas e
 * lidas por componentes locais (new Date(ano, mês-1, dia) e string AAAA-MM-DD
 * montada à mão), nunca via `new Date("AAAA-MM-DD")` (parse UTC, que desloca
 * um dia em fusos negativos como o brasileiro).
 *
 * Uso:
 *   import { registrarSeletorData, formatarISOparaBR } from './seletor-data.js';
 *   const seletor = registrarSeletorData({ gatilho, input, texto });
 *   // gatilho: botão que abre o calendário; input: campo oculto (AAAA-MM-DD);
 *   // texto: elemento visível com a data formatada DD/MM/AAAA.
 */

const MESES_SELETOR = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DIAS_SEMANA_SELETOR = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
// Grupos de captura obrigatórios: usados por formatarISOparaBR e para abrir o
// calendário no mês do valor selecionado (m[1] = ano, m[2] = mês, m[3] = dia).
const REGEX_ISO_DIA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Monta ISO (AAAA-MM-DD) a partir de componentes locais — sem parse UTC. */
function montarISO(ano, mes, dia) {
  return `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

/** Formata ISO (AAAA-MM-DD) para DD/MM/AAAA por regex — sem instanciar Date. */
export function formatarISOparaBR(iso) {
  const m = REGEX_ISO_DIA.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

/**
 * Registra um seletor visual de data ligado a um gatilho e um input oculto.
 * Cria o próprio modal (uma única vez), com navegação de mês, atalho "Hoje",
 * "Limpar" e fechamento por Esc/clique fora.
 * @param {{gatilho: HTMLElement, input: HTMLElement, texto?: HTMLElement,
 *          aoAplicar?: (iso: string) => void, rotulo?: string,
 *          placeholder?: string}} opcoes
 * @returns {{abrir: () => void, fechar: () => void, atualizarTexto: () => void}|null}
 */
export function registrarSeletorData({ gatilho, input, texto, aoAplicar, rotulo = 'Selecionar data', placeholder = 'Selecionar data...' }) {
  if (!gatilho || !input) return null;

  let modal = null;
  let rotuloMesAno = null;
  let grade = null;
  let mesRef = new Date().getMonth();
  let anoRef = new Date().getFullYear();
  let elementoFocoAnterior = null;

  function renderizar() {
    if (!rotuloMesAno || !grade) return;
    rotuloMesAno.textContent = `${MESES_SELETOR[mesRef]} ${anoRef}`;
    grade.innerHTML = '';

    const primeiroDia = new Date(anoRef, mesRef, 1).getDay();
    const diasNoMes = new Date(anoRef, mesRef + 1, 0).getDate();
    const hoje = new Date();
    const hojeISO = montarISO(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    const selecionado = REGEX_ISO_DIA.test(String(input.value || '')) ? String(input.value) : '';

    for (let i = 0; i < primeiroDia; i++) {
      const vazio = document.createElement('div');
      vazio.className = 'sdp-dia sdp-dia--vazio';
      vazio.setAttribute('aria-hidden', 'true');
      grade.appendChild(vazio);
    }

    for (let dia = 1; dia <= diasNoMes; dia++) {
      const iso = montarISO(anoRef, mesRef, dia);
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'sdp-dia';
      botao.textContent = String(dia);
      if (iso === hojeISO) botao.classList.add('sdp-dia--hoje');
      if (iso === selecionado) botao.classList.add('sdp-dia--selecionado');
      botao.addEventListener('click', () => aplicar(iso));
      grade.appendChild(botao);
    }
  }

  function aplicar(iso) {
    input.value = iso;
    if (texto) texto.textContent = formatarISOparaBR(iso) || placeholder;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    if (typeof aoAplicar === 'function') aoAplicar(iso);
    fechar();
  }

  function abrir() {
    if (!modal) construir();
    const valor = String(input.value || '');
    const m = REGEX_ISO_DIA.exec(valor);
    if (m) {
      anoRef = Number(m[1]);
      mesRef = Number(m[2]) - 1;
    } else {
      const hoje = new Date();
      anoRef = hoje.getFullYear();
      mesRef = hoje.getMonth();
    }
    renderizar();
    elementoFocoAnterior = (document.activeElement && document.activeElement !== document.body)
      ? document.activeElement
      : gatilho;
    modal.classList.remove('sdp-oculto');
    const fechar = modal.querySelector('.sdp-fechar');
    if (fechar) fechar.focus();
  }

  function fechar() {
    if (modal) modal.classList.add('sdp-oculto');
    if (elementoFocoAnterior && typeof elementoFocoAnterior.focus === 'function') {
      elementoFocoAnterior.focus();
    }
    elementoFocoAnterior = null;
  }

  function construir() {
    modal = document.createElement('div');
    modal.className = 'sdp-backdrop sdp-oculto';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', rotulo);
    modal.innerHTML = `
      <div class="sdp-modal">
        <div class="sdp-cabecalho">
          <span class="sdp-titulo">${rotulo}</span>
          <button type="button" class="sdp-fechar" aria-label="Fechar seletor de data">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="sdp-nav">
          <button type="button" class="sdp-nav-btn sdp-nav-anterior" aria-label="Mês anterior">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
          </button>
          <span class="sdp-mes-ano" aria-live="polite"></span>
          <button type="button" class="sdp-nav-btn sdp-nav-proximo" aria-label="Próximo mês">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </button>
        </div>
        <div class="sdp-semana" aria-hidden="true">
          ${DIAS_SEMANA_SELETOR.map((d) => `<span>${d}</span>`).join('')}
        </div>
        <div class="sdp-grade"></div>
        <div class="sdp-rodape">
          <button type="button" class="sdp-acao sdp-acao-hoje">Hoje</button>
          <button type="button" class="sdp-acao sdp-acao-limpar">Limpar</button>
          <button type="button" class="sdp-acao sdp-acao-fechar">Fechar</button>
        </div>
      </div>`;

    document.body.appendChild(modal);
    rotuloMesAno = modal.querySelector('.sdp-mes-ano');
    grade = modal.querySelector('.sdp-grade');

    modal.querySelector('.sdp-nav-anterior').addEventListener('click', () => {
      mesRef--;
      if (mesRef < 0) { mesRef = 11; anoRef--; }
      renderizar();
    });
    modal.querySelector('.sdp-nav-proximo').addEventListener('click', () => {
      mesRef++;
      if (mesRef > 11) { mesRef = 0; anoRef++; }
      renderizar();
    });
    modal.querySelector('.sdp-acao-hoje').addEventListener('click', () => {
      const hoje = new Date();
      aplicar(montarISO(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()));
    });
    modal.querySelector('.sdp-acao-limpar').addEventListener('click', () => {
      input.value = '';
      if (texto) texto.textContent = placeholder;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      if (typeof aoAplicar === 'function') aoAplicar('');
      fechar();
    });
    modal.querySelector('.sdp-acao-fechar').addEventListener('click', fechar);
    modal.querySelector('.sdp-fechar').addEventListener('click', fechar);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) fechar();
    });
    // Mantém o Tab circulando dentro do modal (focus trap simples).
    modal.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const focaveis = Array.from(modal.querySelectorAll('button:not([disabled])'));
      if (!focaveis.length) return;
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.classList.contains('sdp-oculto')) fechar();
    });
  }

  gatilho.addEventListener('click', abrir);
  if (texto && input.value) texto.textContent = formatarISOparaBR(input.value) || placeholder;

  return {
    abrir,
    fechar,
    /** Reexibe a data do input no gatilho (chamar após mudanças externas). */
    atualizarTexto: () => {
      if (texto) texto.textContent = formatarISOparaBR(input.value) || placeholder;
    },
  };
}