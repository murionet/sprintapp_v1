/**
 * @fileoverview js/professor-dashboard.js
 * Lógica do dashboard do professor (professor-dashboard.html).
 *
 * Responsabilidades:
 * - Carregar dados do professor logado (localStorage ou Firestore).
 * - Exibir métricas: alunos matriculados e mensalidades atrasadas.
 * - Calendário mensal com data real e marcação de aulas pelos planos.
 * - Modal de cadastro de aluno (nome, telefone, sexo, nome social, aulas/semana, vencimento, valor da mensalidade).
 * - Lista de alunos vinculados com iniciais, telefone mascarado, status e progresso.
 *
 * ARQUITETURA:
 * - Usa localStorage como banco simulado para funcionar totalmente offline.
 * - Quando o Firebase estiver configurado, basta substituir pela chamada real.
 *
 * CONTRATO: dados externos são escapados antes de entrar em templates HTML.
 */

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const btnSairTop = document.getElementById('btn-sair-top');
const btnAbrirMenu = document.getElementById('btn-abrir-menu');
const btnFecharMenu = document.getElementById('btn-fechar-menu');
const sidebar = document.getElementById('sidebar-prof');
const overlayMenu = document.getElementById('overlay-menu');

// Cabeçalho e sidebar
const avatarProfessor = document.getElementById('avatar-professor');
const sidebarNome = document.getElementById('sidebar-nome');
const sidebarRole = document.getElementById('sidebar-role');
const dashboardSaudacao = document.getElementById('dashboard-saudacao');
const dashboardNomeSaudacao = document.getElementById('dashboard-nome-saudacao');
const dashboardPerfil = document.getElementById('dashboard-perfil');

// KPIs
const metricaAlunos = document.getElementById('metrica-alunos');
const metricaAlunosLabel = document.getElementById('metrica-alunos-label');
const metricaMensalidades = document.getElementById('metrica-mensalidades');
const metricaMensalidadesLabel = document.getElementById('metrica-mensalidades-label');
const kpiMensalidades = document.getElementById('kpi-mensalidades');

// Calendário
const calendarioMes = document.getElementById('calendario-mes');
const calendarioGrade = document.getElementById('calendario-grade');
const calendarioBtnAntes = document.getElementById('calendario-btn-antes');
const calendarioBtnDepois = document.getElementById('calendario-btn-depois');
const diaAtual = document.getElementById('dia-atual');

// Seção de alunos
const cardsAlunos = document.getElementById('cards-alunos');
const estadoVazio = document.getElementById('estado-vazio-prof');
const badgeAlunos = document.getElementById('badge-alunos');
const btnCadastrarAlunoRapido = document.getElementById('btn-cadastrar-aluno-rapido');

// Modal cadastro aluno
const modalBackdrop = document.getElementById('modal-cadastro-aluno');
const btnFecharModal = document.getElementById('btn-fechar-cad-aluno');
const btnModalCancelar = document.getElementById('btn-modal-cancelar');

// Modal detalhe de aula (calendário)
const modalDetalheAula = document.getElementById('modal-detalhe-aula');
const modalDetalheAulaTitulo = document.getElementById('modal-detalhe-aula-titulo');
const btnFecharModalAula = document.getElementById('btn-fechar-modal-aula');
const modalDetalheAulaConteudo = document.getElementById('modal-detalhe-aula-conteudo');
const btnModalAulaFechar = document.getElementById('btn-modal-aula-fechar');
const modalDetalheAulaContagem = document.getElementById('modal-detalhe-aula-contagem');

// Modal de confirmação de exclusão de matrícula
const modalConfirmarExclusao = document.getElementById('modal-confirmar-exclusao');
const exclusaoAlunoNome = document.getElementById('exclusao-aluno-nome');
const btnFecharExclusao = document.getElementById('btn-fechar-exclusao');
const btnCancelarExclusao = document.getElementById('btn-cancelar-exclusao');
const btnConfirmarExclusao = document.getElementById('btn-confirmar-exclusao');

// Menu itens
const menuItens = document.querySelectorAll('.spr-prof-dashboard__menu-item');

// -------------------------------------------------------------------------
// localStorage
// -------------------------------------------------------------------------

const USERS_KEY = 'sprint_usuarios';
const VINCULOS_KEY = 'sprint_vinculos';
const PROGRESSO_KEY = 'sprint_progresso';
const ALUNOS_KEY = 'sprint_alunos';
const PLANOS_KEY = 'sprint_planos_aula';
const PAGAMENTOS_KEY = 'sprint_pagamentos';
const PLAYLISTS_KEY = 'sprint_playlists';

function carregarUsuarios() {
  try {
    const bruto = localStorage.getItem(USERS_KEY);
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
}

function salvarUsuarios(usuarios) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(usuarios));
  } catch (_) { }
}

function carregarVinculos() {
  try {
    const bruto = localStorage.getItem(VINCULOS_KEY);
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
}

function salvarVinculos(vinculos) {
  try {
    localStorage.setItem(VINCULOS_KEY, JSON.stringify(vinculos));
  } catch (_) { }
}

/**
 * IDs dos alunos com matrícula ativa (vínculo ativo) para o professor.
 * Fonte única de verdade usada por cards, métricas, calendário e demais telas.
 * @param {object|null} usuario
 * @returns {Set<string>}
 */
function obterIdsAlunosVinculados(usuario) {
  const ids = new Set();
  if (!usuario || !usuario.uid) return ids;
  carregarVinculos().forEach((vinculo) => {
    if (vinculo && vinculo.professorId === usuario.uid && vinculo.alunoId && vinculo.ativo) {
      ids.add(vinculo.alunoId);
    }
  });
  return ids;
}

function carregarProgresso() {
  try {
    const bruto = localStorage.getItem(PROGRESSO_KEY);
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
}

function carregarAlunos() {
  try {
    const bruto = localStorage.getItem(ALUNOS_KEY);
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
}

function salvarAlunos(alunos) {
  try {
    localStorage.setItem(ALUNOS_KEY, JSON.stringify(alunos));
  } catch (_) { }
}

function carregarPlanos() {
  try {
    const bruto = localStorage.getItem(PLANOS_KEY);
    const dados = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(dados) ? dados : [];
  } catch (_) {
    return [];
  }
}

function carregarPlaylists() {
  try {
    const bruto = localStorage.getItem(PLAYLISTS_KEY);
    const dados = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(dados) ? dados : [];
  } catch (_) {
    return [];
  }
}

function carregarPagamentos() {
  try {
    const bruto = localStorage.getItem(PAGAMENTOS_KEY);
    const dados = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(dados) ? dados : [];
  } catch (_) {
    return [];
  }
}

function competenciaAtual() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Aluno está pago no mês atual quando o flag sincronizado está ativo ou
 * existe pagamento registrado no Financeiro para a competência corrente.
 */
function alunoPagoNoMesAtual(aluno, usuario) {
  if (!aluno) return false;
  if (aluno.pagoMesAtual === true) return true;
  if (!usuario || !usuario.uid || !aluno.id) return false;
  const competencia = competenciaAtual();
  return carregarPagamentos().some((p) =>
    p &&
    p.professorId === usuario.uid &&
    p.alunoId === aluno.id &&
    p.competencia === competencia
  );
}

function obterUsuarioLogado() {
  try {
    const autenticado = localStorage.getItem('sprint_auth_dev');
    if (autenticado !== 'true') return null;
    return JSON.parse(localStorage.getItem('sprint_usuario_dev') || 'null');
  } catch (_) {
    return null;
  }
}

// -------------------------------------------------------------------------
// Estado
// -------------------------------------------------------------------------

let mesAtual = new Date().getMonth();
let anoAtual = new Date().getFullYear();
const nomesMeses = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

// -------------------------------------------------------------------------
// Utilitários de apresentação
// -------------------------------------------------------------------------

function capitalizar(valor) {
  const texto = String(valor || '').trim();
  if (!texto) return '';
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function obterIniciais(nome) {
  const partes = String(nome || '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0].charAt(0) + partes[partes.length - 1].charAt(0)).toUpperCase();
}

function escaparHtml(valor) {
  return String(valor == null ? '' : valor).replace(/[&<>"']/g, (caractere) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[caractere]));
}

function formatarTelefone(valor) {
  const original = String(valor || '').trim();
  const digitos = original.replace(/\D/g, '');
  if (!digitos) return 'Sem telefone';

  let d = digitos;
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);

  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return original;
}

function alunoEstaPendente(aluno, usuario) {
  const vencimento = Number(aluno && aluno.vencimento);
  if (!vencimento) return false;
  return vencimento < new Date().getDate() && !alunoPagoNoMesAtual(aluno, usuario);
}

function calcularProgressoAluno(alunoId, progresso) {
  const registros = progresso.filter((p) => p.alunoId === alunoId);
  if (!registros.length) return null;

  const concluidas = registros.filter((p) => p.concluida).length;
  return {
    percentual: Math.round((concluidas / registros.length) * 100),
    concluidas,
    total: registros.length
  };
}

/**
 * Retorna os dias do mês consultado que um plano de aula cobre.
 * Suporta o formato novo (periodoInicio/periodoFim, 'AAAA-MM-DD') e o legado
 * (campo único 'data'). Períodos que atravessam meses/anos são recortados
 * corretamente no mês pedido.
 * Função pura (sem DOM nem storage) para facilitar testes.
 * @param {object|null} plano
 * @param {number} mes - 0-based (0 = Janeiro)
 * @param {number} ano
 * @returns {number[]} dias do mês (1 a 28/29/30/31)
 */
function diasDoPlanoNoMes(plano, mes, ano) {
  if (!plano) return [];

  const regexData = /^(\d{4})-(\d{2})-(\d{2})$/;
  const inicioIso = plano.periodoInicio || plano.data; // plano legado usa "data"
  const fimIso = plano.periodoFim || inicioIso;

  const partesInicio = regexData.exec(String(inicioIso || ''));
  if (!partesInicio) return [];

  const partesFim = regexData.exec(String(fimIso || ''));

  const dataInicio = new Date(Number(partesInicio[1]), Number(partesInicio[2]) - 1, Number(partesInicio[3]));
  const dataFim = partesFim
    ? new Date(Number(partesFim[1]), Number(partesFim[2]) - 1, Number(partesFim[3]))
    : dataInicio;

  if (dataFim < dataInicio) return [];

  // Recorta o período ao mês consultado
  const primeiroDiaDoMes = new Date(ano, mes, 1);
  const ultimoDiaDoMes = new Date(ano, mes + 1, 0);

  const inicio = dataInicio > primeiroDiaDoMes ? dataInicio : primeiroDiaDoMes;
  const fim = dataFim < ultimoDiaDoMes ? dataFim : ultimoDiaDoMes;
  if (fim < inicio) return [];

  const dias = [];
  for (let dia = new Date(inicio); dia <= fim; dia.setDate(dia.getDate() + 1)) {
    dias.push(dia.getDate());
  }
  return dias;
}

function obterDiasComAula(mes, ano) {
  const dias = new Set();
  const usuario = obterUsuarioLogado();
  if (!usuario) return dias;
  const idsVinculados = obterIdsAlunosVinculados(usuario);

  carregarPlanos().forEach((plano) => {
    if (!plano || plano.professorId !== usuario.uid || plano.ativo === false) return;
    if (!idsVinculados.has(plano.alunoId)) return;
    diasDoPlanoNoMes(plano, mes, ano).forEach((dia) => dias.add(dia));
  });

  return dias;
}

/**
 * Retorna os planos do professor logado, ativos, que cobrem o dia informado.
 * Reusa diasDoPlanoNoMes (que já trata plano legado "data" e recorta ao mês).
 * @param {number} dia
 * @param {number} mes  0-indexado
 * @param {number} ano
 * @returns {Array}
 */
function obterPlanosDoDia(dia, mes, ano) {
  const usuario = obterUsuarioLogado();
  if (!usuario) return [];
  const idsVinculados = obterIdsAlunosVinculados(usuario);
  return carregarPlanos().filter((plano) =>
    plano &&
    plano.professorId === usuario.uid &&
    plano.ativo !== false &&
    idsVinculados.has(plano.alunoId) &&
    diasDoPlanoNoMes(plano, mes, ano).includes(dia)
  );
}

/**
 * Resolve o nome de exibição de um aluno a partir do id.
 * Espelha o padrão do dashboard (nomeSocial || nome) com fallback.
 * @param {string} alunoId
 * @returns {string}
 */
function nomeAlunoPorId(alunoId) {
  const aluno = carregarAlunos().find((a) => a && a.id === alunoId);
  if (!aluno) return 'Aluno desconhecido';
  return aluno.nomeSocial || aluno.nome || 'Aluno';
}

/**
 * Formata uma data ISO (AAAA-MM-DD) para dd/mm/aaaa.
 * @param {string} iso
 * @returns {string|null}
 */
function formatarDataBR(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return null;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/**
 * Formata o período de um plano para exibição (dd/mm/aaaa ou intervalo).
 * @param {object|null} plano
 * @returns {string}
 */
function formatarPeriodoPlano(plano) {
  if (!plano) return 'Período não informado';
  const inicioIso = plano.periodoInicio || plano.data;
  const fimIso = plano.periodoFim || inicioIso;
  const inicio = formatarDataBR(inicioIso);
  const fim = formatarDataBR(fimIso);
  if (inicio && fim) return inicio === fim ? inicio : `${inicio} a ${fim}`;
  if (inicio) return inicio;
  return 'Período não informado';
}

let elementoFocoModalAula = null;

/**
 * Abre o modal de detalhe de aula com os planos do dia informado.
 * @param {number} dia
 * @param {HTMLElement} [origem] Elemento que receberá o foco ao fechar (dia clicado).
 */
function abrirModalAula(dia, origem) {
  if (!modalDetalheAula || !modalDetalheAulaConteudo) return;
  const planos = obterPlanosDoDia(dia, mesAtual, anoAtual);
  if (!planos.length) return;

  elementoFocoModalAula = origem || document.activeElement;

  const nomeMes = nomesMeses[mesAtual].toLowerCase();
  if (modalDetalheAulaTitulo) {
    modalDetalheAulaTitulo.textContent = `Aulas agendadas — ${dia} de ${nomeMes}`;
  }
  if (modalDetalheAulaContagem) {
    modalDetalheAulaContagem.textContent = planos.length === 1
      ? '1 plano de aula para este dia'
      : `${planos.length} planos de aula para este dia`;
  }

  modalDetalheAulaConteudo.innerHTML = planos.map((plano) => {
    const aluno = escaparHtml(nomeAlunoPorId(plano.alunoId));
    const titulo = escaparHtml(plano.titulo || 'Plano sem título');
    const periodo = escaparHtml(formatarPeriodoPlano(plano));
    const objetivo = escaparHtml(plano.descricao || 'Sem descrição');
    return `
      <div class="spr-prof-dashboard__aula-bloco">
        <div class="spr-prof-dashboard__aula-campo">
          <span class="spr-prof-dashboard__aula-rotulo">Aluno</span>
          <span class="spr-prof-dashboard__aula-valor">${aluno}</span>
        </div>
        <div class="spr-prof-dashboard__aula-campo">
          <span class="spr-prof-dashboard__aula-rotulo">Título</span>
          <span class="spr-prof-dashboard__aula-valor">${titulo}</span>
        </div>
        <div class="spr-prof-dashboard__aula-campo">
          <span class="spr-prof-dashboard__aula-rotulo">Período</span>
          <span class="spr-prof-dashboard__aula-valor">${periodo}</span>
        </div>
        <div class="spr-prof-dashboard__aula-campo">
          <span class="spr-prof-dashboard__aula-rotulo">Objetivo</span>
          <span class="spr-prof-dashboard__aula-valor">${objetivo}</span>
        </div>
      </div>
    `;
  }).join('');

  modalDetalheAula.classList.remove('spr-hidden');
  if (btnModalAulaFechar) btnModalAulaFechar.focus();
}

/**
 * Fecha o modal de detalhe de aula e devolve o foco ao dia que o abriu.
 */
function fecharModalAula() {
  if (!modalDetalheAula || modalDetalheAula.classList.contains('spr-hidden')) return;
  modalDetalheAula.classList.add('spr-hidden');
  if (elementoFocoModalAula && typeof elementoFocoModalAula.focus === 'function' && document.contains(elementoFocoModalAula)) {
    elementoFocoModalAula.focus();
  }
  elementoFocoModalAula = null;
}

// -------------------------------------------------------------------------
// Renderizadores
// -------------------------------------------------------------------------

function renderCabecalho(usuario) {
  const nome = usuario.nome || 'Docente';
  const genero = String(usuario.genero || usuario.sexo || '').toLowerCase();
  const feminino = genero === 'feminino' || genero === 'f';
  const masculino = genero === 'masculino' || genero === 'm';

  const saudacao = feminino
    ? 'Bem-vinda de volta'
    : masculino
      ? 'Bem-vindo de volta'
      : 'Que bom ter você de volta';

  const cargo = feminino ? 'Prof.ª' : masculino ? 'Prof.' : 'Docente';
  const modalidade = capitalizar(usuario.modalidade || 'Inglês');
  const perfil = `${cargo} de ${modalidade}`;

  if (avatarProfessor) avatarProfessor.textContent = obterIniciais(nome);
  if (sidebarNome) sidebarNome.textContent = nome;
  if (sidebarRole) sidebarRole.textContent = perfil;
  if (dashboardSaudacao) dashboardSaudacao.textContent = saudacao;
  if (dashboardNomeSaudacao) dashboardNomeSaudacao.textContent = nome;
  if (dashboardPerfil) dashboardPerfil.textContent = perfil;
}

function calcularMetricas(usuario) {
  const vinculos = carregarVinculos();
  const progresso = carregarProgresso();
  const alunosVinculados = vinculos.filter((v) => v.professorId === usuario.uid && v.ativo);
  const alunosIds = new Set(alunosVinculados.map((v) => v.alunoId));

  const progressoAlunos = progresso.filter((p) => alunosIds.has(p.alunoId));
  const totalAulas = progressoAlunos.length;

  const hoje = new Date();
  const alunos = carregarAlunos();
  const alunosMap = {};
  alunos.forEach((a) => { if (a && a.id) alunosMap[a.id] = a; });

  // Mensalidades atrasadas: apenas alunos vinculados, com vencimento já
  // passado e sem pagamento registrado no Financeiro para o mês atual.
  const hojeDia = hoje.getDate();
  const mensalidadesAtrasadas = Array.from(alunosIds).filter((alunoId) => {
    const aluno = alunosMap[alunoId];
    if (!aluno) return false;
    const vencimento = Number(aluno.vencimento) || 1;
    return vencimento < hojeDia && !alunoPagoNoMesAtual(aluno, usuario);
  }).length;

  return {
    totalAlunos: alunosVinculados.length,
    mensalidadesAtrasadas,
    aulasMes: totalAulas,
    streak: calcularStreak(progressoAlunos)
  };
}

function calcularStreak(progresso) {
  // Streak simplificado: dias consecutivos com aula concluída
  const datas = new Set();
  // Chave de dia por componentes locais (evita toISOString, que converte p/ UTC)
  const chaveDia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  progresso.filter((p) => p.concluida).forEach((p) => {
    if (p.concluidoEm) {
      datas.add(chaveDia(new Date(p.concluidoEm)));
    }
  });

  let streak = 0;
  const d = new Date();
  while (datas.has(chaveDia(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

function renderMetricas(usuario) {
  const m = calcularMetricas(usuario);
  const totalAlunos = m.totalAlunos;
  const atrasadas = m.mensalidadesAtrasadas;

  const labelAlunos = totalAlunos === 1 ? 'aluno matriculado' : 'alunos matriculados';
  const labelMensalidades = atrasadas === 1 ? 'mensalidade atrasada' : 'mensalidades atrasadas';

  if (metricaAlunos) metricaAlunos.textContent = String(totalAlunos);
  if (metricaAlunosLabel) metricaAlunosLabel.textContent = labelAlunos;
  if (metricaMensalidades) metricaMensalidades.textContent = String(atrasadas);
  if (metricaMensalidadesLabel) metricaMensalidadesLabel.textContent = labelMensalidades;

  if (kpiMensalidades) {
    kpiMensalidades.classList.toggle('spr-prof-dashboard__kpi--alerta', atrasadas > 0);
    kpiMensalidades.setAttribute('aria-label', `${atrasadas} ${labelMensalidades}`);
  }
}

function renderCalendario() {
  if (!calendarioMes || !calendarioGrade) return;

  calendarioMes.textContent = `${nomesMeses[mesAtual]} ${anoAtual}`;
  calendarioGrade.innerHTML = '';

  const hoje = new Date();
  if (diaAtual) {
    diaAtual.textContent = `${hoje.getDate()} de ${nomesMeses[hoje.getMonth()].toLowerCase()}`;
  }

  const primeiroDia = new Date(anoAtual, mesAtual, 1).getDay();
  const diasNoMes = new Date(anoAtual, mesAtual + 1, 0).getDate();
  const isMesAtual = mesAtual === hoje.getMonth() && anoAtual === hoje.getFullYear();
  const diasComAula = obterDiasComAula(mesAtual, anoAtual);

  // Dias vazios antes do primeiro dia do mês
  for (let i = 0; i < primeiroDia; i++) {
    const diaVazio = document.createElement('div');
    diaVazio.className = 'spr-prof-dashboard__calendario-dia spr-prof-dashboard__calendario-dia--vazio';
    diaVazio.setAttribute('aria-hidden', 'true');
    calendarioGrade.appendChild(diaVazio);
  }

  // Dias do mês
  for (let dia = 1; dia <= diasNoMes; dia++) {
    const elDia = document.createElement('div');
    elDia.className = 'spr-prof-dashboard__calendario-dia';
    elDia.textContent = dia;
    elDia.setAttribute('role', 'gridcell');

    const temAula = diasComAula.has(dia);
    const ehHoje = isMesAtual && dia === hoje.getDate();

    if (temAula) {
      elDia.classList.add('spr-prof-dashboard__calendario-dia--aula');
      elDia.classList.add('spr-prof-dashboard__calendario-dia--clicavel');
      // Mantém role="gridcell" (setado acima) — não sobrescreve para "button",
      // pois filho inválido dentro de role="grid" quebra leitores de tela.
      // O dia continua operável por teclado via tabindex + Enter/Espaço + aria-label.
      elDia.setAttribute('tabindex', '0');
      elDia.title = 'Aula agendada — clique para ver detalhes';
      elDia.addEventListener('click', () => abrirModalAula(dia, elDia));
      elDia.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          abrirModalAula(dia, elDia);
        }
      });
    }

    if (ehHoje) {
      elDia.classList.add('spr-prof-dashboard__calendario-dia--hoje');
    }

    const rotulo = [
      `${dia} de ${nomesMeses[mesAtual].toLowerCase()}`,
      ehHoje ? 'hoje' : '',
      temAula ? 'aula agendada, pressione Enter para ver detalhes' : ''
    ].filter(Boolean).join(', ');

    elDia.setAttribute('aria-label', rotulo);
    calendarioGrade.appendChild(elDia);
  }
}

function renderAlunos(usuario) {
  if (!cardsAlunos) return;
  cardsAlunos.innerHTML = '';

  const vinculos = carregarVinculos();
  const alunosVinculados = vinculos.filter((v) => v.professorId === usuario.uid && v.ativo);

  if (badgeAlunos) {
    badgeAlunos.textContent = String(alunosVinculados.length);
    badgeAlunos.setAttribute(
      'aria-label',
      alunosVinculados.length === 1
        ? '1 aluno vinculado'
        : `${alunosVinculados.length} alunos vinculados`
    );
  }

  if (alunosVinculados.length === 0) {
    if (estadoVazio) estadoVazio.classList.remove('spr-hidden');
    return;
  }

  if (estadoVazio) estadoVazio.classList.add('spr-hidden');

  const alunos = carregarAlunos();
  const progresso = carregarProgresso();
  const alunosMap = {};
  alunos.forEach((a) => { alunosMap[a.id] = a; });

  alunosVinculados.forEach((v) => {
    const aluno = alunosMap[v.alunoId] || {
      id: v.alunoId,
      nome: 'Aluno',
      telefone: '',
      sexo: '',
      nomeSocial: '',
      aulasSemana: 1,
      vencimento: 1
    };

    const alunoId = aluno.id || v.alunoId;
    const nomeExibicao = aluno.nomeSocial || aluno.nome || 'Aluno';
    const iniciais = obterIniciais(nomeExibicao);
    const telefone = formatarTelefone(aluno.telefone);
    const pendente = alunoEstaPendente(aluno, usuario);
    const status = pendente ? 'Pendente' : 'Em dia';
    const statusModificador = pendente ? 'pendente' : 'emdia';
    const progressoAluno = calcularProgressoAluno(alunoId, progresso);
    const percentual = progressoAluno ? progressoAluno.percentual : 0;
    const progressoTexto = progressoAluno ? `${percentual}%` : '—';
    const detalhe = progressoAluno
      ? `${progressoAluno.concluidas} de ${progressoAluno.total} aulas concluídas`
      : 'Nenhum registro de progresso ainda.';

    const card = document.createElement('article');
    card.className = 'spr-prof-dashboard__aluno-card';
    card.dataset.alunoId = alunoId;

    card.innerHTML = `
      <div class="spr-prof-dashboard__aluno-topo">
        <span class="spr-prof-dashboard__aluno-avatar" aria-hidden="true">${escaparHtml(iniciais)}</span>
        <div class="spr-prof-dashboard__aluno-identidade">
          <h3 class="spr-prof-dashboard__aluno-nome">${escaparHtml(nomeExibicao)}</h3>
          <span class="spr-prof-dashboard__aluno-status spr-prof-dashboard__aluno-status--${statusModificador}">${status}</span>
        </div>
      </div>
      <p class="spr-prof-dashboard__aluno-telefone">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
        </svg>
        <span>${escaparHtml(telefone)}</span>
      </p>
      <div class="spr-prof-dashboard__aluno-progresso">
        <div class="spr-prof-dashboard__aluno-progresso-topo">
          <span>Progresso</span>
          <span>${progressoTexto}</span>
        </div>
        <div
          class="spr-prof-dashboard__aluno-progresso-barra"
          role="progressbar"
          aria-label="Progresso de ${escaparHtml(nomeExibicao)}"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow="${percentual}"
        >
          <div class="spr-prof-dashboard__aluno-progresso-enchimento" style="width: ${percentual}%"></div>
        </div>
      </div>
      <div class="spr-prof-dashboard__aluno-acoes">
        <button type="button" class="spr-prof-dashboard__aluno-btn spr-prof-dashboard__aluno-btn--primario" data-acao="aulas">Aulas</button>
        <button type="button" class="spr-prof-dashboard__aluno-btn spr-prof-dashboard__aluno-btn--secundario" data-acao="progresso" aria-expanded="false">Progresso</button>
        <button type="button" class="spr-prof-dashboard__aluno-btn spr-prof-dashboard__aluno-btn--perigo" data-acao="excluir" aria-label="Excluir matrícula de ${escaparHtml(nomeExibicao)}">Excluir</button>
      </div>
      <p class="spr-prof-dashboard__aluno-detalhe spr-hidden">${escaparHtml(detalhe)}</p>
    `;

    const destinoAula = `aula.html?video=dQw4w9WgXcQ&aluno=${encodeURIComponent(alunoId)}`;
    const btnAulas = card.querySelector('[data-acao="aulas"]');
    const btnProgresso = card.querySelector('[data-acao="progresso"]');
    const detalheProgresso = card.querySelector('.spr-prof-dashboard__aluno-detalhe');

    if (btnAulas) {
      btnAulas.addEventListener('click', (e) => {
        e.stopPropagation();
        window.location.href = destinoAula;
      });
    }

    if (btnProgresso && detalheProgresso) {
      btnProgresso.addEventListener('click', (e) => {
        e.stopPropagation();
        const oculto = detalheProgresso.classList.toggle('spr-hidden');
        btnProgresso.setAttribute('aria-expanded', String(!oculto));
      });
    }

    const btnExcluir = card.querySelector('[data-acao="excluir"]');
    if (btnExcluir) {
      btnExcluir.addEventListener('click', (e) => {
        e.stopPropagation();
        abrirModalExclusaoMatricula(alunoId, nomeExibicao);
      });
    }

    // Clicar no corpo do card abre o modal de edição do aluno.
    // Os botões Aulas/Progresso têm stopPropagation (acima) e seguem com suas ações.
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      abrirModalEdicaoAluno(alunoId);
    });

    cardsAlunos.appendChild(card);
  });
}

// -------------------------------------------------------------------------
// Menu lateral (mobile)
// -------------------------------------------------------------------------

function abrirMenu() {
  if (sidebar) sidebar.classList.add('spr-prof-dashboard__sidebar--aberto');
  if (overlayMenu) overlayMenu.classList.add('spr-prof-dashboard__overlay--aberto');
  if (btnAbrirMenu) btnAbrirMenu.setAttribute('aria-expanded', 'true');
  document.body.classList.add('spr-menu-aberto');
}

function fecharMenu() {
  if (sidebar) sidebar.classList.remove('spr-prof-dashboard__sidebar--aberto');
  if (overlayMenu) overlayMenu.classList.remove('spr-prof-dashboard__overlay--aberto');
  if (btnAbrirMenu) btnAbrirMenu.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('spr-menu-aberto');
}

// -------------------------------------------------------------------------
// Modal cadastro aluno (criar + editar)
// -------------------------------------------------------------------------

// Modo do modal: null = criando um novo aluno; id do aluno = editando o existente.
let alunoEmEdicao = null;

function configurarModalCadastroAluno(modo) {
  const titulo = document.getElementById('modal-cad-titulo');
  const btnSalvar = document.getElementById('btn-modal-salvar-aluno');
  const editar = modo === 'editar';
  if (titulo) titulo.textContent = editar ? 'Editar Aluno' : 'Cadastrar Aluno';
  if (btnSalvar) btnSalvar.textContent = editar ? 'Salvar Alterações' : 'Salvar Aluno';
}

function abrirModalCadastro() {
  if (!modalBackdrop) return;
  alunoEmEdicao = null;
  const form = document.getElementById('form-cadastro-aluno-modal');
  if (form) form.reset();
  configurarModalCadastroAluno('criar');
  modalBackdrop.classList.remove('spr-hidden');
  const campoNome = document.getElementById('modal-aluno-nome');
  if (campoNome) campoNome.focus();
}

/**
 * Abre o modal de cadastro no modo edição, pré-preenchido com os dados do aluno.
 * @param {string} alunoId
 */
function abrirModalEdicaoAluno(alunoId) {
  if (!modalBackdrop) return;
  const aluno = carregarAlunos().find((a) => a && a.id === alunoId);
  if (!aluno) return;

  alunoEmEdicao = alunoId;
  const form = document.getElementById('form-cadastro-aluno-modal');
  if (form) form.reset();

  const definir = (id, valor) => {
    const el = document.getElementById(id);
    if (el) el.value = valor == null ? '' : String(valor);
  };
  definir('modal-aluno-nome', aluno.nome);
  definir('modal-aluno-email', aluno.email);
  definir('modal-aluno-telefone', aluno.telefone);
  definir('modal-aluno-sexo', aluno.sexo);
  definir('modal-aluno-nome-social', aluno.nomeSocial);
  definir('modal-aluno-aulas-semana', aluno.aulasSemana || 1);
  definir('modal-aluno-vencimento', aluno.vencimento || 1);
  definir('modal-aluno-valor', aluno.valorMensalidade != null ? aluno.valorMensalidade : '');

  configurarModalCadastroAluno('editar');
  modalBackdrop.classList.remove('spr-hidden');
  const campoNome = document.getElementById('modal-aluno-nome');
  if (campoNome) campoNome.focus();
}

function fecharModalCadastro() {
  if (!modalBackdrop) return;
  modalBackdrop.classList.add('spr-hidden');
  const form = document.getElementById('form-cadastro-aluno-modal');
  if (form) form.reset();
  alunoEmEdicao = null;
  configurarModalCadastroAluno('criar');
}

// -------------------------------------------------------------------------
// Toast (feedback discreto de ações)
// -------------------------------------------------------------------------

let toastTimeout = null;

function mostrarToast(mensagem, tipo) {
  const existente = document.querySelector('.spr-toast');
  if (existente) existente.remove();
  const toast = document.createElement('div');
  toast.className = `spr-toast spr-toast--${tipo === 'erro' ? 'erro' : 'sucesso'}`;
  toast.setAttribute('role', 'status');
  toast.textContent = mensagem;
  document.body.appendChild(toast);
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.add('spr-toast--saindo');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// -------------------------------------------------------------------------
// Excluir matrícula (confirmação em modal próprio, não window.confirm)
// -------------------------------------------------------------------------

let matriculaParaExcluir = null;

function abrirModalExclusaoMatricula(alunoId, nomeAluno) {
  if (!modalConfirmarExclusao) return;
  matriculaParaExcluir = alunoId;
  if (exclusaoAlunoNome) exclusaoAlunoNome.textContent = nomeAluno;
  modalConfirmarExclusao.classList.remove('spr-hidden');
  if (btnConfirmarExclusao) btnConfirmarExclusao.focus();
}

function fecharModalExclusao() {
  if (modalConfirmarExclusao) modalConfirmarExclusao.classList.add('spr-hidden');
  matriculaParaExcluir = null;
}

/**
 * Desativa todos os vínculos (matrículas) professor-aluno, planos e playlists
 * do aluno (soft delete: os registros permanecem com ativo=false), para que o
 * aluno deixe de aparecer em todas as telas. Sincroniza lista, contadores e
 * calendário a partir da fonte única de estado.
 */
function confirmarExclusaoMatricula() {
  if (!matriculaParaExcluir) return;
  const usuario = obterUsuarioLogado();
  if (!usuario) return;
  const nomeAluno = exclusaoAlunoNome ? exclusaoAlunoNome.textContent : 'aluno';

  // 1. Desativa todos os vínculos ativos professor-aluno (a "matrícula")
  const vinculos = carregarVinculos();
  let vinculosAlterados = false;
  vinculos.forEach((vinculo) => {
    if (vinculo && vinculo.professorId === usuario.uid && vinculo.alunoId === matriculaParaExcluir && vinculo.ativo) {
      vinculo.ativo = false;
      vinculosAlterados = true;
    }
  });
  if (vinculosAlterados) salvarVinculos(vinculos);

  // 2. Desativa os planos do aluno para calendário/listas deixarem de exibi-los
  const planos = carregarPlanos();
  let planosAlterados = false;
  planos.forEach((plano) => {
    if (plano && plano.professorId === usuario.uid && plano.alunoId === matriculaParaExcluir && plano.ativo !== false) {
      plano.ativo = false;
      planosAlterados = true;
    }
  });
  if (planosAlterados) {
    try {
      localStorage.setItem(PLANOS_KEY, JSON.stringify(planos));
    } catch (_) {
      mostrarToast('Não foi possível atualizar os planos do aluno.', 'erro');
    }
  }

  // 3. Desativa as playlists do aluno para que sumam da tela de Playlists
  const playlists = carregarPlaylists();
  let playlistsAlteradas = false;
  playlists.forEach((playlist) => {
    if (playlist && playlist.professorId === usuario.uid && playlist.alunoId === matriculaParaExcluir && playlist.ativo !== false) {
      playlist.ativo = false;
      playlistsAlteradas = true;
    }
  });
  if (playlistsAlteradas) {
    try {
      localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(playlists));
    } catch (_) {
      mostrarToast('Não foi possível atualizar as playlists do aluno.', 'erro');
    }
  }

  fecharModalExclusao();
  renderMetricas(usuario);
  renderAlunos(usuario);
  renderCalendario();
  mostrarToast(`Matrícula de ${nomeAluno} excluída.`, 'erro');
}

// -------------------------------------------------------------------------
// Acessibilidade dos modais (focus trap simples)
// -------------------------------------------------------------------------

function ativarFocusTrap(modal) {
  if (!modal) return;
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focaveis = Array.from(
      modal.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])')
    ).filter((el) => el.offsetParent !== null);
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

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  ativarFocusTrap(modalBackdrop);
  ativarFocusTrap(modalDetalheAula);
  ativarFocusTrap(modalConfirmarExclusao);
  // --- Botão sair (único) ---
  if (btnSairTop) {
    btnSairTop.addEventListener('click', () => {
      localStorage.removeItem('sprint_auth_dev');
      localStorage.removeItem('sprint_usuario_dev');
      window.location.href = 'auth.html';
    });
  }

  // --- Menu lateral (mobile) ---
  if (btnAbrirMenu && sidebar && overlayMenu) {
    btnAbrirMenu.addEventListener('click', abrirMenu);
    overlayMenu.addEventListener('click', fecharMenu);
  }
  if (btnFecharMenu) {
    btnFecharMenu.addEventListener('click', fecharMenu);
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;

    if (modalBackdrop && !modalBackdrop.classList.contains('spr-hidden')) {
      fecharModalCadastro();
    }
    if (modalDetalheAula && !modalDetalheAula.classList.contains('spr-hidden')) {
      fecharModalAula();
    }
    if (modalConfirmarExclusao && !modalConfirmarExclusao.classList.contains('spr-hidden')) {
      fecharModalExclusao();
    }
    if (sidebar && sidebar.classList.contains('spr-prof-dashboard__sidebar--aberto')) {
      fecharMenu();
    }
  });

  // --- Menu itens (navegação entre telas) ---
  menuItens.forEach((item) => {
    item.addEventListener('click', () => {
      menuItens.forEach((m) => {
        m.classList.remove('spr-prof-dashboard__menu-item--ativo');
        m.removeAttribute('aria-current');
      });
      item.classList.add('spr-prof-dashboard__menu-item--ativo');
      item.setAttribute('aria-current', 'page');

      const tela = item.getAttribute('data-tela');
      if (tela === 'dashboard') {
        fecharMenu();
      } else if (tela === 'playlists') {
        window.location.href = 'professor-playlists.html';
      } else if (tela === 'planos') {
        window.location.href = 'professor-planos.html';
      } else if (tela === 'financeiro') {
        window.location.href = 'professor-financeiro.html';
      } else if (tela === 'perfil') {
        window.location.href = 'professor-perfil.html';
      }
    });
  });

  // --- Botão único de cadastrar aluno ---
  if (btnCadastrarAlunoRapido) {
    btnCadastrarAlunoRapido.addEventListener('click', abrirModalCadastro);
  }

  // --- Modal: fechar ---
  if (btnFecharModal) btnFecharModal.addEventListener('click', fecharModalCadastro);
  if (btnModalCancelar) btnModalCancelar.addEventListener('click', fecharModalCadastro);
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) fecharModalCadastro();
    });
  }

  // --- Modal detalhe de aula: fechar ---
  if (btnFecharModalAula) btnFecharModalAula.addEventListener('click', fecharModalAula);
  if (btnModalAulaFechar) btnModalAulaFechar.addEventListener('click', fecharModalAula);
  if (modalDetalheAula) {
    modalDetalheAula.addEventListener('click', (e) => {
      if (e.target === modalDetalheAula) fecharModalAula();
    });
  }

  // --- Modal exclusão de matrícula ---
  if (btnFecharExclusao) btnFecharExclusao.addEventListener('click', fecharModalExclusao);
  if (btnCancelarExclusao) btnCancelarExclusao.addEventListener('click', fecharModalExclusao);
  if (btnConfirmarExclusao) btnConfirmarExclusao.addEventListener('click', confirmarExclusaoMatricula);
  if (modalConfirmarExclusao) {
    modalConfirmarExclusao.addEventListener('click', (e) => {
      if (e.target === modalConfirmarExclusao) fecharModalExclusao();
    });
  }

  // --- Modal: salvar aluno ---
  const formCadastro = document.getElementById('form-cadastro-aluno-modal');
  if (formCadastro) {
    formCadastro.addEventListener('submit', (e) => {
      e.preventDefault();

      const usuario = obterUsuarioLogado();
      if (!usuario) {
        alert('Usuário não autenticado.');
        return;
      }

      const nome = document.getElementById('modal-aluno-nome').value.trim();
      const email = document.getElementById('modal-aluno-email').value.trim();
      const telefone = document.getElementById('modal-aluno-telefone').value.trim();
      const sexo = document.getElementById('modal-aluno-sexo').value;
      const nomeSocial = document.getElementById('modal-aluno-nome-social').value.trim();
      const aulasSemana = parseInt(document.getElementById('modal-aluno-aulas-semana').value, 10);
      const vencimento = parseInt(document.getElementById('modal-aluno-vencimento').value, 10);
      const campoValor = document.getElementById('modal-aluno-valor');
      const valorBruto = campoValor ? campoValor.value.trim().replace(',', '.') : '';
      const valorMensalidade = valorBruto === '' ? null : Number(valorBruto);

      if (!nome || !email || !telefone || !sexo || !aulasSemana || !vencimento) {
        alert('Preencha todos os campos obrigatórios.');
        return;
      }

      if (valorBruto !== '' && (!Number.isFinite(valorMensalidade) || valorMensalidade < 0)) {
        alert('Informe um valor de mensalidade válido ou deixe o campo em branco.');
        return;
      }

      const valorFinal = valorMensalidade !== null && valorMensalidade > 0
        ? Math.round(valorMensalidade * 100) / 100
        : null;

      const alunos = carregarAlunos();

      if (alunoEmEdicao) {
        // Editar: atualiza o registro existente (sem duplicar aluno, sem novo vínculo)
        const idx = alunos.findIndex((a) => a && a.id === alunoEmEdicao);
        if (idx === -1) {
          alert('Aluno não encontrado. Recarregue a página e tente novamente.');
          return;
        }
        alunos[idx].nome = nome;
        alunos[idx].email = email;
        alunos[idx].telefone = telefone;
        alunos[idx].sexo = sexo;
        alunos[idx].nomeSocial = nomeSocial || null;
        alunos[idx].aulasSemana = aulasSemana;
        alunos[idx].vencimento = vencimento;
        alunos[idx].valorMensalidade = valorFinal;
        salvarAlunos(alunos);
      } else {
        // Criar: novo aluno + vínculo professor-aluno (fluxo atual)
        const novoAluno = {
          id: `aluno_${Date.now()}`,
          nome,
          email,
          telefone,
          sexo,
          nomeSocial: nomeSocial || null,
          aulasSemana,
          vencimento,
          valorMensalidade: valorFinal,
          professorId: usuario.uid,
          criadoEm: new Date().toISOString(),
          ativo: true
        };
        alunos.push(novoAluno);
        salvarAlunos(alunos);

        // Cria vínculo professor-aluno
        const vinculos = carregarVinculos();
        const vinculoId = `vinc_${Date.now()}`;
        vinculos.push({
          id: vinculoId,
          alunoId: novoAluno.id,
          professorId: usuario.uid,
          modalidade: usuario.modalidade || 'ingles',
          codigoConvite: null,
          ativo: true,
          criadoEm: new Date().toISOString()
        });
        salvarVinculos(vinculos);
      }

      const eraEdicao = Boolean(alunoEmEdicao);

      fecharModalCadastro();
      renderCabecalho(usuario);
      renderMetricas(usuario);
      renderAlunos(usuario);
      renderCalendario();
      mostrarToast(
        eraEdicao ? `Dados de ${nome} atualizados.` : `Aluno ${nome} cadastrado.`,
        'sucesso'
      );
    });
  }

  // --- Calendário: navegação meses ---
  if (calendarioBtnAntes) {
    calendarioBtnAntes.addEventListener('click', () => {
      mesAtual--;
      if (mesAtual < 0) {
        mesAtual = 11;
        anoAtual--;
      }
      renderCalendario();
    });
  }

  if (calendarioBtnDepois) {
    calendarioBtnDepois.addEventListener('click', () => {
      mesAtual++;
      if (mesAtual > 11) {
        mesAtual = 0;
        anoAtual++;
      }
      renderCalendario();
    });
  }

  // --- Inicializa ---
  const usuario = obterUsuarioLogado();
  if (!usuario) {
    window.location.href = 'auth.html';
    return;
  }

  renderCabecalho(usuario);
  renderMetricas(usuario);
  renderCalendario();
  renderAlunos(usuario);

  // Mantém a tela coerente se outra aba alterar matrículas/planos/playlists
  // ou se a página voltar do cache do navegador (bfcache).
  const atualizarEmSegundoPlano = () => {
    const atual = obterUsuarioLogado();
    if (!atual) return;
    renderMetricas(atual);
    renderCalendario();
    renderAlunos(atual);
  };
  const chavesRelevantes = [VINCULOS_KEY, PROGRESSO_KEY, ALUNOS_KEY, PLANOS_KEY, PAGAMENTOS_KEY, PLAYLISTS_KEY];
  window.addEventListener('storage', (evento) => {
    if (!evento.key || chavesRelevantes.includes(evento.key)) atualizarEmSegundoPlano();
  });
  window.addEventListener('pageshow', (evento) => {
    if (evento.persisted) atualizarEmSegundoPlano();
  });
});
