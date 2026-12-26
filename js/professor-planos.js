/**
 * @fileoverview js/professor-planos.js
 * Lógica da página de Planos de Aula (professor-planos.html).
 *
 * Responsabilidades:
 * - Carregar alunos cadastrados no dropdown.
 * - Criar plano de aula vinculado a um aluno.
 * - Listar planos existentes.
 *
 * ARQUITETURA:
 * - localStorage como banco simulado.
 */

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const btnSair = document.getElementById('btn-sair-prof-planos');
const btnAbrirMenu = document.getElementById('btn-abrir-menu-planos');
const sidebar = document.getElementById('sidebar-prof-planos');
const overlayMenu = document.getElementById('overlay-menu-planos');

const formPlano = document.getElementById('form-plano-aula');
const selectAluno = document.getElementById('plano-aluno');
const cardsPlanos = document.getElementById('cards-planos');
const estadoVazioPlanos = document.getElementById('estado-vazio-planos');

// Feedback de salvamento (F1)
const btnSalvarPlano = document.getElementById('btn-plano-salvar');
const feedbackSucesso = document.getElementById('feedback-plano-sucesso');
const feedbackErro = document.getElementById('feedback-plano-erro');
const feedbackErroTexto = document.getElementById('feedback-plano-erro-texto');

// Select de aluno: loading e vazio (F11)
const selectLoading = document.getElementById('select-plano-loading');
const selectVazio = document.getElementById('select-plano-vazio');

// Seletor de período do plano (inputs ocultos + campo-gatilho + calendário modal)
const inputDataInicio = document.getElementById('plano-data-inicio');
const inputDataFim = document.getElementById('plano-data-fim');
const btnPeriodoGatilho = document.getElementById('btn-periodo-gatilho');
const periodoTexto = document.getElementById('periodo-texto');
const btnPeriodoLimpar = document.getElementById('btn-periodo-limpar');
const modalSeletorPeriodo = document.getElementById('modal-seletor-periodo');
const btnFecharSeletorPeriodo = document.getElementById('btn-fechar-seletor-periodo');
const btnPeriodoCancelar = document.getElementById('btn-periodo-cancelar');
const btnPeriodoConfirmar = document.getElementById('btn-periodo-confirmar');
const periodoCalMes = document.getElementById('periodo-cal-mes');
const periodoCalGrade = document.getElementById('periodo-cal-grade');
const btnPeriodoMesAntes = document.getElementById('btn-periodo-mes-antes');
const btnPeriodoMesDepois = document.getElementById('btn-periodo-mes-depois');
const btnPeriodoHoje = document.getElementById('btn-periodo-hoje');
const btnPeriodoAmanha = document.getElementById('btn-periodo-amanha');
const btnPeriodoSemana = document.getElementById('btn-periodo-semana');

// -------------------------------------------------------------------------
// localStorage
// -------------------------------------------------------------------------

const USERS_KEY = 'sprint_usuarios';
const ALUNOS_KEY = 'sprint_alunos';
const PLANOS_KEY = 'sprint_planos_aula';
const VINCULOS_KEY = 'sprint_vinculos';

function carregarUsuarios() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); } catch (_) { return []; }
}
function carregarAlunos() {
  try { return JSON.parse(localStorage.getItem(ALUNOS_KEY) || '[]'); } catch (_) { return []; }
}
function salvarAlunos(alunos) {
  try { localStorage.setItem(ALUNOS_KEY, JSON.stringify(alunos)); } catch (_) { }
}
function carregarVinculos() {
  try {
    const dados = JSON.parse(localStorage.getItem(VINCULOS_KEY) || '[]');
    return Array.isArray(dados) ? dados : [];
  } catch (_) {
    return [];
  }
}

/**
 * Alunos visíveis no módulo de Planos: somente matrículas ativas (vínculo
 * ativo com o professor). Mantém compatibilidade com alunos legados sem
 * registro de vínculo, mas exclui quem teve o vínculo desativado/excluído.
 * @param {object} usuario
 * @param {Array} todos
 * @returns {Array}
 */
function filtrarAlunosVisiveis(usuario, todos) {
  if (!usuario || !usuario.uid) return [];
  const vinculos = carregarVinculos();
  const idsAtivos = new Set();
  const idsComVinculoProfessor = new Set();
  vinculos.forEach((v) => {
    if (!v || !v.alunoId || v.professorId !== usuario.uid) return;
    idsComVinculoProfessor.add(v.alunoId);
    if (v.ativo) idsAtivos.add(v.alunoId);
  });

  return (Array.isArray(todos) ? todos : []).filter((aluno) => {
    if (!aluno || !aluno.id || aluno.ativo === false) return false;
    if (idsAtivos.has(aluno.id)) return true;
    if (idsComVinculoProfessor.has(aluno.id)) return false;
    return aluno.professorId === usuario.uid;
  });
}
/**
 * Carrega os planos do localStorage com contrato honesto.
 * Nunca devolve lista vazia silenciosa quando o dado está corrompido:
 * isso informaria ao usuário que "não há planos" quando na verdade há um problema.
 * @returns {{ok: boolean, dados: Array, erro?: string}}
 */
function carregarPlanos() {
  const bruto = localStorage.getItem(PLANOS_KEY);
  if (!bruto) return { ok: true, dados: [] };
  try {
    const dados = JSON.parse(bruto);
    if (!Array.isArray(dados)) {
      return { ok: false, dados: [], erro: 'Os planos salvos neste navegador estão em um formato inválido (não é uma lista). avise o suporte ou limpe os dados do site.' };
    }
    return { ok: true, dados };
  } catch (_) {
    return { ok: false, dados: [], erro: 'Os planos salvos neste navegador estão corrompidos (JSON inválido).' };
  }
}

/**
 * Salva os planos no localStorage sem falhar em silêncio.
 * Sempre faz leitura de volta para confirmar que os dados persistiram
 * (proteção contra storage "mudo", quota cheia e modo privado).
 * @param {Array} planos
 * @returns {{ok: boolean, erro?: string}}
 */
function salvarPlanos(planos) {
  try {
    localStorage.setItem(PLANOS_KEY, JSON.stringify(planos));
  } catch (erro) {
    const quota = erro && (erro.name === 'QuotaExceededError' || erro.name === 'NS_ERROR_DOM_QUOTA_REACHED' || erro.code === 22);
    const motivo = quota
      ? 'o armazenamento do navegador está cheio'
      : (erro && erro.message) || 'motivo desconhecido';
    return { ok: false, erro: `Não foi possível salvar os planos: ${motivo}.` };
  }

  // Leitura de volta (defesa em profundidade): confirma que o dado persistiu
  try {
    const confirmacao = JSON.parse(localStorage.getItem(PLANOS_KEY) || 'null');
    if (!Array.isArray(confirmacao) || confirmacao.length !== planos.length) {
      return { ok: false, erro: 'Não foi possível salvar os planos: o navegador não confirmou a gravação (armazenamento bloqueado ou modo privado?).' };
    }
  } catch (_) {
    return { ok: false, erro: 'Não foi possível salvar os planos: a gravação não pôde ser verificada neste navegador.' };
  }

  return { ok: true };
}

function obterUsuarioLogado() {
  try {
    if (localStorage.getItem('sprint_auth_dev') !== 'true') return null;
    return JSON.parse(localStorage.getItem('sprint_usuario_dev') || 'null');
  } catch (_) { return null; }
}

// -------------------------------------------------------------------------
// Helpers puros (validação e formatação)
// -------------------------------------------------------------------------

/**
 * Escapa caracteres especiais para uso seguro em templates HTML.
 * @param {*} valor
 * @returns {string}
 */
function escaparHtml(valor) {
  return String(valor == null ? '' : valor).replace(/[&<>"']/g, (caractere) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[caractere]));
}

const REGEX_DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Extrai as iniciais de um nome (máx. 2 letras, maiúsculas).
 * Espelha o padrão usado no dashboard (professor-dashboard.js).
 * @param {string} nome
 * @returns {string}
 */
function obterIniciais(nome) {
  const partes = String(nome || '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0].charAt(0) + partes[partes.length - 1].charAt(0)).toUpperCase();
}

/**
 * Capitaliza a primeira letra de um texto.
 * @param {string} texto
 * @returns {string}
 */
function capitalizar(texto) {
  const s = String(texto || '');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

/**
 * Valida os campos do plano de aula.
 * O link de vídeo NÃO é mais obrigatório (campo removido do formulário).
 * @param {{alunoId: string, titulo: string, descricao: string, dataInicio: string, dataFim: string}} campos
 * @returns {{ok: boolean, erros: string[]}}
 */
function validarPlano(campos) {
  const erros = [];
  const { alunoId, titulo, descricao, dataInicio, dataFim } = campos || {};

  if (!alunoId) erros.push('Selecione o aluno.');
  if (!titulo) erros.push('Informe o título da aula.');
  if (!descricao) erros.push('Informe a descrição / objetivo.');

  const inicioValido = REGEX_DATA_ISO.test(String(dataInicio || ''));
  const fimValido = REGEX_DATA_ISO.test(String(dataFim || ''));

  if (!inicioValido) erros.push('Informe a data inicial do período.');
  if (!fimValido) erros.push('Informe a data final do período.');

  // Datas ISO (AAAA-MM-DD) podem ser comparadas lexicograficamente
  if (inicioValido && fimValido && dataFim < dataInicio) {
    erros.push('A data final do período não pode ser anterior à data inicial.');
  }

  return { ok: erros.length === 0, erros };
}

/**
 * Formata o período do plano para exibição (dd/mm/aaaa).
 * Aceita o formato novo (periodoInicio/periodoFim) e o legado (data).
 * @param {object|null} plano
 * @returns {string}
 */
function formatarPeriodo(plano) {
  if (!plano) return 'Período não informado';

  const paraBr = (iso) => {
    const partes = REGEX_DATA_ISO.test(String(iso || '')) ? String(iso).split('-') : null;
    return partes ? `${partes[2]}/${partes[1]}/${partes[0]}` : null;
  };

  const inicio = paraBr(plano.periodoInicio);
  const fim = paraBr(plano.periodoFim);
  if (inicio && fim) return inicio === fim ? inicio : `${inicio} a ${fim}`;

  // Plano legado: campo único "data"
  const unica = paraBr(plano.data);
  if (unica) return unica;

  return 'Período não informado';
}

// -------------------------------------------------------------------------
// Seletor de período do plano (calendário modal)
// -------------------------------------------------------------------------

const NOMES_MESES_PERIODO = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
// Grupos de captura obrigatórios: isoParaBR lê m[3]/m[2]/m[1] (dia/mês/ano).
const REGEX_ISO_DIA = /^(\d{4})-(\d{2})-(\d{2})$/;

// Mês/ano exibidos no calendário e rascunho da seleção ({ inicio, fim } em ISO).
let periodoMesRef = new Date().getMonth();
let periodoAnoRef = new Date().getFullYear();
let periodoRascunho = { inicio: null, fim: null };
let elementoFocoPeriodo = null;

function isoDeData(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isoParaBR(iso) {
  const m = REGEX_ISO_DIA.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : null;
}

/** Sincroniza o texto do campo-gatilho e a visibilidade do botão "×". */
function atualizarTextoPeriodo() {
  if (!periodoTexto) return;
  const brInicio = isoParaBR(inputDataInicio ? inputDataInicio.value : '');
  const brFim = isoParaBR(inputDataFim ? inputDataFim.value : '');

  if (!brInicio) {
    periodoTexto.textContent = 'Selecionar data ou período...';
    periodoTexto.classList.add('spr-periodo-texto--vazio');
    if (btnPeriodoLimpar) btnPeriodoLimpar.classList.add('spr-hidden');
    return;
  }
  periodoTexto.classList.remove('spr-periodo-texto--vazio');
  if (btnPeriodoLimpar) btnPeriodoLimpar.classList.remove('spr-hidden');
  periodoTexto.textContent = (brFim && brFim !== brInicio) ? `${brInicio} a ${brFim}` : brInicio;
}

/** Marca o input oculto e avisa o formulário (estado sujo) + sincroniza o gatilho. */
function gravarPeriodo(inicioISO, fimISO) {
  if (inputDataInicio) inputDataInicio.value = inicioISO || '';
  if (inputDataFim) inputDataFim.value = fimISO || inicioISO || '';
  if (inputDataInicio) inputDataInicio.dispatchEvent(new Event('input', { bubbles: true }));
  atualizarTextoPeriodo();
}

/** Renderiza a grade do mês de referência (hoje + rascunho destacados). */
function renderizarCalendarioPeriodo() {
  if (!periodoCalGrade || !periodoCalMes) return;
  periodoCalMes.textContent = `${NOMES_MESES_PERIODO[periodoMesRef]} ${periodoAnoRef}`;
  periodoCalGrade.innerHTML = '';

  const primeiroDia = new Date(periodoAnoRef, periodoMesRef, 1).getDay();
  const diasNoMes = new Date(periodoAnoRef, periodoMesRef + 1, 0).getDate();
  const hojeISO = isoDeData(new Date());
  const { inicio } = periodoRascunho;
  const fim = periodoRascunho.fim || periodoRascunho.inicio;

  for (let i = 0; i < primeiroDia; i++) {
    const vazio = document.createElement('div');
    vazio.className = 'spr-periodo-cal-dia spr-periodo-cal-dia--vazio';
    vazio.setAttribute('aria-hidden', 'true');
    periodoCalGrade.appendChild(vazio);
  }

  for (let dia = 1; dia <= diasNoMes; dia++) {
    const iso = `${periodoAnoRef}-${String(periodoMesRef + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    const celula = document.createElement('button');
    celula.type = 'button';
    celula.className = 'spr-periodo-cal-dia';
    celula.textContent = String(dia);
    celula.setAttribute('aria-label', `${dia} de ${NOMES_MESES_PERIODO[periodoMesRef].toLowerCase()} de ${periodoAnoRef}`);

    if (iso === hojeISO) celula.classList.add('spr-periodo-cal-dia--hoje');

    if (inicio && fim) {
      if (iso === inicio || iso === fim) celula.classList.add('spr-periodo-cal-dia--selecionado');
      else if (iso > inicio && iso < fim) celula.classList.add('spr-periodo-cal-dia--intervalo');
    } else if (inicio && iso === inicio) {
      celula.classList.add('spr-periodo-cal-dia--selecionado');
    }

    celula.addEventListener('click', () => aoClicarDiaPeriodo(iso));
    periodoCalGrade.appendChild(celula);
  }

  // Sem nenhum dia escolhido não há o que confirmar.
  if (btnPeriodoConfirmar) btnPeriodoConfirmar.disabled = !periodoRascunho.inicio;
}

/** 1º clique = início; clique antes do início reinicia; 2º clique (≥ início) = fim. */
function aoClicarDiaPeriodo(iso) {
  const { inicio } = periodoRascunho;
  if (!inicio || iso < inicio) {
    periodoRascunho = { inicio: iso, fim: null };
  } else {
    periodoRascunho = { inicio, fim: iso };
  }
  const [ano, mes] = iso.split('-').map(Number);
  if (ano !== periodoAnoRef || mes - 1 !== periodoMesRef) {
    periodoAnoRef = ano;
    periodoMesRef = mes - 1;
  }
  renderizarCalendarioPeriodo();
}

function abrirSeletorPeriodo() {
  if (!modalSeletorPeriodo) return;
  elementoFocoPeriodo = (document.activeElement && document.activeElement !== document.body)
    ? document.activeElement
    : btnPeriodoGatilho;
  periodoRascunho = {
    inicio: inputDataInicio && inputDataInicio.value ? inputDataInicio.value : null,
    fim: inputDataFim && inputDataFim.value ? inputDataFim.value : null,
  };
  const base = periodoRascunho.inicio || isoDeData(new Date());
  const [ano, mes] = base.split('-').map(Number);
  periodoAnoRef = ano;
  periodoMesRef = mes - 1;
  renderizarCalendarioPeriodo();
  modalSeletorPeriodo.classList.remove('spr-hidden');
  if (btnPeriodoConfirmar && !btnPeriodoConfirmar.disabled) {
    btnPeriodoConfirmar.focus();
  } else {
    const primeiroDia = periodoCalGrade ? periodoCalGrade.querySelector('.spr-periodo-cal-dia:not(.spr-periodo-cal-dia--vazio)') : null;
    if (primeiroDia) primeiroDia.focus();
  }
}

function fecharSeletorPeriodo() {
  if (!modalSeletorPeriodo || modalSeletorPeriodo.classList.contains('spr-hidden')) return;
  modalSeletorPeriodo.classList.add('spr-hidden');
  if (elementoFocoPeriodo && typeof elementoFocoPeriodo.focus === 'function' && document.contains(elementoFocoPeriodo)) {
    elementoFocoPeriodo.focus();
  }
  elementoFocoPeriodo = null;
}

/** Confirma o rascunho (exige início); dia único grava dataFim = dataInicio. */
function confirmarPeriodo() {
  if (!periodoRascunho.inicio) return;
  gravarPeriodo(periodoRascunho.inicio, periodoRascunho.fim || periodoRascunho.inicio);
  fecharSeletorPeriodo();
}

/** Limpa a seleção confirmada e o rascunho. */
function limparPeriodo() {
  periodoRascunho = { inicio: null, fim: null };
  gravarPeriodo('', '');
}

/** Atalho rápido: define dia único ou intervalo e re-renderiza. */
function definirPeriodoRapido(inicioISO, fimISO) {
  periodoRascunho = { inicio: inicioISO, fim: fimISO || inicioISO };
  const [ano, mes] = inicioISO.split('-').map(Number);
  periodoAnoRef = ano;
  periodoMesRef = mes - 1;
  renderizarCalendarioPeriodo();
}

// -------------------------------------------------------------------------
// Renderizadores
// -------------------------------------------------------------------------

function carregarAlunosNoDropdown() {
  if (!selectAluno) return;
  const usuario = obterUsuarioLogado();
  if (!usuario) return;

  if (selectLoading) selectLoading.classList.remove('spr-hidden');
  if (selectVazio) selectVazio.classList.add('spr-hidden');

  // Contrato honesto: distingue roster vazio (legítimo) de dado corrompido.
  let todos = [];
  let erroCarga = null;
  const bruto = localStorage.getItem(ALUNOS_KEY);
  if (bruto) {
    try {
      const parsed = JSON.parse(bruto);
      if (Array.isArray(parsed)) todos = parsed;
      else erroCarga = 'Os alunos salvos neste navegador estão em um formato inválido. Informe o suporte ou limpe os dados do site.';
    } catch (_) {
      erroCarga = 'Os alunos salvos neste navegador estão corrompidos. Informe o suporte ou limpe os dados do site.';
    }
  }
  const alunos = filtrarAlunosVisiveis(usuario, todos);

  if (selectLoading) selectLoading.classList.add('spr-hidden');

  if (erroCarga) {
    if (selectVazio) {
      selectVazio.textContent = erroCarga;
      selectVazio.classList.remove('spr-hidden');
    }
    return;
  }

  if (alunos.length === 0) {
    if (selectVazio) {
      selectVazio.textContent = 'Você ainda não tem alunos ativos. Cadastre um no Dashboard para vincular planos de aula.';
      selectVazio.classList.remove('spr-hidden');
    }
    return;
  }

  selectAluno.innerHTML = '<option value="">Selecione o aluno</option>';
  alunos.forEach((aluno) => {
    const nomeExibicao = aluno.nomeSocial || aluno.nome;
    const option = document.createElement('option');
    option.value = aluno.id;
    option.textContent = `${nomeExibicao} (${aluno.telefone || 'sem telefone'})`;
    selectAluno.appendChild(option);
  });
}

function renderPlanos() {
  if (!cardsPlanos) return;
  cardsPlanos.innerHTML = '';

  const usuario = obterUsuarioLogado();
  if (!usuario) return;

  const carregados = carregarPlanos();
  if (!carregados.ok) {
    // Dados corrompidos: mostra o problema em vez de fingir que está vazio
    cardsPlanos.innerHTML = `
      <div class="spr-prof-dashboard__card-aluno">
        <div class="spr-prof-dashboard__card-aluno-conteudo spr-card-erro">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="spr-icone-erro" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
          <p class="spr-texto-erro">${escaparHtml(carregados.erro)}</p>
        </div>
      </div>
    `;
    return;
  }

  const alunos = filtrarAlunosVisiveis(usuario, carregarAlunos());
  const idsAlunosVisiveis = new Set(alunos.map((a) => a.id));
  const planos = carregados.dados.filter((p) =>
    p &&
    p.professorId === usuario.uid &&
    p.ativo !== false &&
    idsAlunosVisiveis.has(p.alunoId)
  );
  const alunosMap = {};
  alunos.forEach((a) => { if (a && a.id) alunosMap[a.id] = a; });

  if (planos.length === 0) {
    cardsPlanos.innerHTML = '';
    if (estadoVazioPlanos) estadoVazioPlanos.classList.remove('spr-hidden');
    return;
  }
  if (estadoVazioPlanos) estadoVazioPlanos.classList.add('spr-hidden');

  planos.forEach((plano) => {
    const aluno = alunosMap[plano.alunoId];
    const nomeAluno = aluno ? (aluno.nomeSocial || aluno.nome) : 'Aluno desconhecido';
    const titulo = String(plano.titulo || 'Plano sem título');
    const periodo = formatarPeriodo(plano);

    const card = document.createElement('div');
    card.className = 'spr-prof-dashboard__card-aluno';
    card.innerHTML = `
      <div class="spr-prof-dashboard__card-aluno-topo">
        <h3 class="spr-prof-dashboard__card-aluno-nome">${escaparHtml(titulo)}</h3>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="spr-icone-data" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
        <span class="spr-sr-only">Data</span>
      </div>
      <p class="spr-prof-dashboard__card-aluno-meta">Aluno: ${escaparHtml(nomeAluno)}</p>
      <p class="spr-prof-dashboard__card-aluno-meta">${escaparHtml(periodo)} • ${escaparHtml(plano.descricao || 'Sem descrição')}</p>
      <div class="spr-prof-dashboard__card-aluno-acoes">
        <button type="button" class="spr-prof-dashboard__card-aluno-btn" data-acao="ver" aria-label="Ver detalhes de ${escaparHtml(titulo)}">Ver</button>
        <button type="button" class="spr-prof-dashboard__card-aluno-btn" data-acao="excluir" aria-label="Excluir ${escaparHtml(titulo)}">Excluir</button>
      </div>
    `;

    // CORREÇÃO: o seletor antigo ([aria-label="Ver"]) buscava correspondência
    // EXATA e nunca encontrava o botão ("Ver detalhes de X"), lançando TypeError
    // e impedindo que a lista de planos fosse renderizada (causa do
    // "plano não fica salvo"). Agora usa data-acao, como nos módulos
    // professor-financeiro.js e professor-playlists.js.
    const btnVer = card.querySelector('[data-acao="ver"]');
    if (btnVer) {
      btnVer.addEventListener('click', (e) => {
        e.stopPropagation();
        alert(`Plano: ${titulo}\nAluno: ${nomeAluno}\nPeríodo: ${periodo}\n\n${plano.descricao || 'Sem descrição'}`);
      });
    }

    const btnExcluir = card.querySelector('[data-acao="excluir"]');
    if (btnExcluir) {
      btnExcluir.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm('Deseja realmente excluir este plano de aula?')) {
          const atuais = carregarPlanos();
          if (!atuais.ok) {
            alert(atuais.erro);
            return;
          }
          const resultado = salvarPlanos(atuais.dados.filter((p) => p && p.id !== plano.id));
          if (!resultado.ok) {
            alert(resultado.erro);
            return;
          }
          renderPlanos();
        }
      });
    }

    cardsPlanos.appendChild(card);
  });
}

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  // --- Sair ---
  if (btnSair) {
    btnSair.addEventListener('click', () => {
      localStorage.removeItem('sprint_auth_dev');
      localStorage.removeItem('sprint_usuario_dev');
      window.location.href = 'auth.html';
    });
  }
  // --- Menu lateral (mobile) ---
  if (btnAbrirMenu && sidebar && overlayMenu) {
    btnAbrirMenu.addEventListener('click', () => {
      sidebar.classList.add('spr-prof-dashboard__sidebar--aberto');
      overlayMenu.classList.add('spr-prof-dashboard__overlay--aberto');
    });
    overlayMenu.addEventListener('click', () => {
      sidebar.classList.remove('spr-prof-dashboard__sidebar--aberto');
      overlayMenu.classList.remove('spr-prof-dashboard__overlay--aberto');
    });
  }

  // --- Navegação menu ---
  const menuItens = document.querySelectorAll('.spr-prof-dashboard__menu-item');
  menuItens.forEach((item) => {
    item.addEventListener('click', () => {
      menuItens.forEach((m) => m.classList.remove('spr-prof-dashboard__menu-item--ativo'));
      item.classList.add('spr-prof-dashboard__menu-item--ativo');
      const tela = item.getAttribute('data-tela');
      if (tela === 'dashboard') window.location.href = 'professor-dashboard.html';
      else if (tela === 'playlists') window.location.href = 'professor-playlists.html';
      else if (tela === 'financeiro') window.location.href = 'professor-financeiro.html';
      else if (tela === 'perfil') window.location.href = 'professor-perfil.html';
    });
  });

  // --- Seletor de período do plano (calendário modal) ---
  if (btnPeriodoGatilho) btnPeriodoGatilho.addEventListener('click', abrirSeletorPeriodo);
  if (btnPeriodoLimpar) btnPeriodoLimpar.addEventListener('click', limparPeriodo);
  if (btnFecharSeletorPeriodo) btnFecharSeletorPeriodo.addEventListener('click', fecharSeletorPeriodo);
  if (btnPeriodoCancelar) btnPeriodoCancelar.addEventListener('click', fecharSeletorPeriodo);
  if (btnPeriodoConfirmar) btnPeriodoConfirmar.addEventListener('click', confirmarPeriodo);
  if (btnPeriodoMesAntes) {
    btnPeriodoMesAntes.addEventListener('click', () => {
      periodoMesRef--;
      if (periodoMesRef < 0) { periodoMesRef = 11; periodoAnoRef--; }
      renderizarCalendarioPeriodo();
    });
  }
  if (btnPeriodoMesDepois) {
    btnPeriodoMesDepois.addEventListener('click', () => {
      periodoMesRef++;
      if (periodoMesRef > 11) { periodoMesRef = 0; periodoAnoRef++; }
      renderizarCalendarioPeriodo();
    });
  }
  if (btnPeriodoHoje) {
    btnPeriodoHoje.addEventListener('click', () => definirPeriodoRapido(isoDeData(new Date())));
  }
  if (btnPeriodoAmanha) {
    btnPeriodoAmanha.addEventListener('click', () => {
      const amanha = new Date();
      amanha.setDate(amanha.getDate() + 1);
      definirPeriodoRapido(isoDeData(amanha));
    });
  }
  if (btnPeriodoSemana) {
    btnPeriodoSemana.addEventListener('click', () => {
      const hoje = new Date();
      const domingo = new Date(hoje);
      domingo.setDate(hoje.getDate() - hoje.getDay());
      const sabado = new Date(domingo);
      sabado.setDate(domingo.getDate() + 6);
      definirPeriodoRapido(isoDeData(domingo), isoDeData(sabado));
    });
  }
  if (modalSeletorPeriodo) {
    modalSeletorPeriodo.addEventListener('click', (e) => {
      if (e.target === modalSeletorPeriodo) fecharSeletorPeriodo();
    });
    // Mantém o Tab circulando dentro do modal (focus trap simples).
    modalSeletorPeriodo.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const focaveis = Array.from(modalSeletorPeriodo.querySelectorAll('button:not([disabled])'));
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
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalSeletorPeriodo && !modalSeletorPeriodo.classList.contains('spr-hidden')) {
      fecharSeletorPeriodo();
    }
  });
  // Sincroniza o texto do gatilho no carregamento
  atualizarTextoPeriodo();

  // --- Atalhos de teclado (F13) ---
  if (formPlano) {
    formPlano.addEventListener('keydown', (e) => {
      // Não intercepta Enter em textarea, botão, select ou link (F4):
      // Enter em botão focado deve acionar o próprio botão, não submeter.
      const alvo = e.target.tagName;
      if (alvo === 'TEXTAREA' || alvo === 'BUTTON' || alvo === 'SELECT' || alvo === 'A') return;
      if (e.key === 'Enter') {
        e.preventDefault();
        formPlano.requestSubmit();
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        const btnCancelar = document.getElementById('btn-plano-cancelar');
        if (btnCancelar) btnCancelar.focus();
      }
    });
  }

  // --- Estado sujo e confirmação de cancelar (F15) ---
  let formularioSujo = false;
  if (formPlano) {
    formPlano.addEventListener('input', () => { formularioSujo = true; });
    formPlano.addEventListener('reset', () => {
      formularioSujo = false;
      // Inputs type="hidden" não são limpos por form.reset(); zera o período
      // manualmente para o gatilho não ficar exibindo a seleção anterior.
      if (inputDataInicio) inputDataInicio.value = '';
      if (inputDataFim) inputDataFim.value = '';
      periodoRascunho = { inicio: null, fim: null };
      atualizarTextoPeriodo();
    });
  }
  const btnCancelarPlano = document.getElementById('btn-plano-cancelar');
  if (btnCancelarPlano) {
    btnCancelarPlano.addEventListener('click', () => {
      if (!formularioSujo) return;
      const msg = btnCancelarPlano.getAttribute('data-confirmar-cancelar') ||
        'As alterações não salvas serão perdidas. Deseja mesmo cancelar?';
      if (!confirm(msg)) return;
      formularioSujo = false;
      formPlano.reset();
    });
  }

  // --- Formulário plano de aula (F1: feedback visual) ---
  if (formPlano) {
    formPlano.addEventListener('submit', (e) => {
      e.preventDefault();

      // Esconde feedbacks anteriores
      if (feedbackSucesso) feedbackSucesso.classList.add('spr-hidden');
      if (feedbackErro) feedbackErro.classList.add('spr-hidden');

      const usuario = obterUsuarioLogado();
      if (!usuario) {
        if (feedbackErro) {
          feedbackErroTexto.textContent = 'Usuário não autenticado.';
          feedbackErro.classList.remove('spr-hidden');
        } else {
          alert('Usuário não autenticado.');
        }
        return;
      }

      const campos = {
        alunoId: selectAluno ? selectAluno.value : '',
        titulo: document.getElementById('plano-titulo').value.trim(),
        descricao: document.getElementById('plano-descricao').value.trim(),
        dataInicio: document.getElementById('plano-data-inicio').value,
        dataFim: document.getElementById('plano-data-fim').value,
      };

      const validacao = validarPlano(campos);
      if (!validacao.ok) {
        if (feedbackErro) {
          feedbackErroTexto.textContent = validacao.erros.join(' ');
          feedbackErro.classList.remove('spr-hidden');
        } else {
          alert(validacao.erros.join('\n'));
        }
        return;
      }

      // Bloqueia plano para aluno sem matrícula ativa (ex.: seleção obsoleta
      // em uma aba que ficou aberta enquanto a matrícula foi excluída).
      const idsVisiveis = new Set(filtrarAlunosVisiveis(usuario, carregarAlunos()).map((a) => a.id));
      if (!idsVisiveis.has(campos.alunoId)) {
        const mensagem = 'Selecione um aluno com matrícula ativa.';
        if (feedbackErro) {
          feedbackErroTexto.textContent = mensagem;
          feedbackErro.classList.remove('spr-hidden');
        } else {
          alert(mensagem);
        }
        carregarAlunosNoDropdown();
        renderPlanos();
        return;
      }

      // Estado de carregamento no botão (F1)
      if (btnSalvarPlano) {
        btnSalvarPlano.disabled = true;
        btnSalvarPlano.textContent = 'Salvando…';
        btnSalvarPlano.classList.add('spr-btn--carregando');
      }

      const carregados = carregarPlanos();
      if (!carregados.ok) {
        if (feedbackErro) {
          feedbackErroTexto.textContent = carregados.erro;
          feedbackErro.classList.remove('spr-hidden');
        } else {
          alert(carregados.erro);
        }
        if (btnSalvarPlano) {
          btnSalvarPlano.disabled = false;
          btnSalvarPlano.textContent = 'Salvar Plano de Aula';
          btnSalvarPlano.classList.remove('spr-btn--carregando');
        }
        return;
      }

      const planos = carregados.dados;
      planos.push({
        id: `plano_${Date.now()}`,
        professorId: usuario.uid,
        alunoId: campos.alunoId,
        titulo: campos.titulo,
        descricao: campos.descricao,
        periodoInicio: campos.dataInicio,
        periodoFim: campos.dataFim,
        criadoEm: new Date().toISOString(),
        ativo: true,
      });

      const resultado = salvarPlanos(planos);
      if (!resultado.ok) {
        if (feedbackErro) {
          feedbackErroTexto.textContent = resultado.erro;
          feedbackErro.classList.remove('spr-hidden');
        } else {
          alert(resultado.erro);
        }
        if (btnSalvarPlano) {
          btnSalvarPlano.disabled = false;
          btnSalvarPlano.textContent = 'Salvar Plano de Aula';
          btnSalvarPlano.classList.remove('spr-btn--carregando');
        }
        return;
      }

      formularioSujo = false;
      formPlano.reset();
      renderPlanos();
      if (feedbackSucesso) {
        feedbackSucesso.classList.remove('spr-hidden');
        setTimeout(() => feedbackSucesso.classList.add('spr-hidden'), 4000);
      } else {
        alert('Plano de aula salvo com sucesso!');
      }
      if (btnSalvarPlano) {
        btnSalvarPlano.disabled = false;
        btnSalvarPlano.textContent = 'Salvar Plano de Aula';
        btnSalvarPlano.classList.remove('spr-btn--carregando');
      }
    });
  }

  // --- Carrega dados ---
  const usuario = obterUsuarioLogado();
  if (!usuario) {
    window.location.href = 'auth.html';
    return;
  }

  // --- Sidebar com identidade real do professor logado (F2) ---
  const nomeProf = usuario.nome || 'Docente';
  const genero = String(usuario.genero || usuario.sexo || '').toLowerCase();
  const feminino = genero === 'feminino' || genero === 'f';
  const masculino = genero === 'masculino' || genero === 'm';
  const cargo = feminino ? 'Prof.ª' : masculino ? 'Prof.' : 'Docente';
  const modalidade = capitalizar(usuario.modalidade || 'Inglês');
  const perfilProf = `${cargo} de ${modalidade}`;

  const avatarProf = document.getElementById('avatar-professor-planos');
  const sidebarNome = document.getElementById('sidebar-nome-planos');
  const sidebarRole = document.getElementById('sidebar-role-planos');
  if (avatarProf) avatarProf.textContent = obterIniciais(nomeProf);
  if (sidebarNome) sidebarNome.textContent = nomeProf;
  if (sidebarRole) sidebarRole.textContent = perfilProf;

  carregarAlunosNoDropdown();
  renderPlanos();

  // Mantém dropdown e cards coerentes se outra aba alterar matrículas,
  // alunos ou planos, ou ao voltar do cache do navegador (bfcache).
  const atualizarEmSegundoPlano = () => {
    carregarAlunosNoDropdown();
    renderPlanos();
  };
  window.addEventListener('storage', (evento) => {
    const chaves = [ALUNOS_KEY, VINCULOS_KEY, PLANOS_KEY];
    if (!evento.key || chaves.includes(evento.key)) atualizarEmSegundoPlano();
  });
  window.addEventListener('pageshow', (evento) => {
    if (evento.persisted) atualizarEmSegundoPlano();
  });
});