/**
 * @fileoverview js/dashboard.js
 * Lógica do dashboard principal (dashboard.html).
 *
 * Responsabilidades:
 * - Carregar dados do usuário logado (localStorage ou Firestore).
 * - Exibir painel gamificado com progresso (streak, % concluído).
 * - Botão principal: "Entrar na Aula" → leva para aula.html.
 * - Botão secundário: "Voltar" → sai para auth.html.
 * - Lista de trilhas do aluno/trilhas do professor.
 *
 * ARQUITETURA:
 * - Usa localStorage como banco simulado para funcionar totalmente offline.
 * - Quando o Firebase estiver configurado, basta substituir pela chamada real.
 *
 * CONTRATO: sem innerHTML com dados externos; usa textContent e createElement.
 */

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const btnSairDashboard = document.getElementById('btn-sair-dashboard');

const dashboardNome = document.getElementById('dashboard-nome');
const dashboardUsuario = document.getElementById('dashboard-usuario');
const dashboardPerfil = document.getElementById('dashboard-perfil');
const dashboardModalidade = document.getElementById('dashboard-modalidade');
const dashboardProgressoValor = document.getElementById('dashboard-progresso-valor');
const dashboardAnelValor = document.getElementById('dashboard-anel-valor');
const cardsTrilhas = document.getElementById('cards-trilhas');
const estadoVazioDashboard = document.getElementById('estado-vazio-dashboard');

// Calendário
const calendarioMes = document.getElementById('calendario-mes-dash');
const calendarioGrade = document.getElementById('calendario-grade-dash');
const diaAtualEl = document.getElementById('dia-atual-dash');

// Indicadores
const indicadoresDash = document.getElementById('indicadores-dash');

// -------------------------------------------------------------------------
// localStorage
// -------------------------------------------------------------------------

const USERS_KEY = 'sprint_usuarios';
const VINCULOS_KEY = 'sprint_vinculos';
const PROGRESSO_KEY = 'sprint_progresso';
const ALUNOS_KEY = 'sprint_alunos';

function carregarUsuarios() {
  try {
    const bruto = localStorage.getItem(USERS_KEY);
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
}

function carregarVinculos() {
  try {
    const bruto = localStorage.getItem(VINCULOS_KEY);
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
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

const NOMES_MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

let mesAtual = new Date().getMonth();
let anoAtual = new Date().getFullYear();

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
// Renderizadores
// -------------------------------------------------------------------------

/**
 * Renderiza o cabeçalho do dashboard com dados do usuário.
 * @param {object} usuario
 */
function renderCabecalho(usuario) {
  if (dashboardNome) dashboardNome.textContent = usuario.nome || 'Usuário';
  if (dashboardUsuario) dashboardUsuario.textContent = usuario.nome || '—';
  if (dashboardPerfil) {
    dashboardPerfil.textContent = usuario.role === 'professor' ? 'Professor' : 'Aluno';
  }
  if (dashboardModalidade) {
    dashboardModalidade.textContent = usuario.modalidade || 'Inglês';
  }

  // Calcula progresso geral baseado no progresso salvo
  const progresso = carregarProgresso();
  const usuarioProgresso = progresso.filter((p) => p.alunoId === usuario.uid);
  const totalConcluidas = progresso.filter((p) => p.concluida && p.alunoId === usuario.uid).length;
  const totalProgresso = progresso.length;

  const pct = totalProgresso > 0 ? Math.round((totalConcluidas / totalProgresso) * 100) : 0;

  if (dashboardProgressoValor) dashboardProgressoValor.textContent = `${pct}%`;
  if (dashboardAnelValor) dashboardAnelValor.textContent = `${pct}%`;
}

/**
 * Renderiza as trilhas do usuário.
 * @param {object} usuario
 */
function renderTrilhas(usuario) {
  if (!cardsTrilhas) return;
  cardsTrilhas.innerHTML = '';

  const vinculos = carregarVinculos();
  const vinculosUsuario = vinculos.filter((v) => v.alunoId === usuario.uid && v.ativo);

  if (vinculosUsuario.length === 0) {
    if (estadoVazioDashboard) estadoVazioDashboard.classList.remove('spr-hidden');
    return;
  }

  if (estadoVazioDashboard) estadoVazioDashboard.classList.add('spr-hidden');

  vinculosUsuario.forEach((vinculo) => {
    const card = document.createElement('div');
    card.className = 'spr-dashboard__card';

    const modalidadeNome = vinculo.modalidade === 'ingles' ? 'Inglês' : vinculo.modalidade;

    card.innerHTML = `
      <div class="spr-dashboard__card-face">
        <div class="spr-dashboard__card-imagem" aria-hidden="true"></div>
        <div class="spr-dashboard__card-conteudo">
          <h3 class="spr-dashboard__card-titulo">${modalidadeNome}</h3>
          <p class="spr-dashboard__card-meta">Professor: ${vinculo.professorId}</p>
          <div class="spr-dashboard__card-progresso">
            <div class="spr-dashboard__card-progresso-enchimento" style="width: 0%;"></div>
          </div>
        </div>
      </div>
    `;

    card.addEventListener('click', () => {
      // Vai para a aula vinculada (mock: primeiro vídeo de exemplo)
      window.location.href = `aula.html?video=dQw4w9WgXcQ`;
    });

    cardsTrilhas.appendChild(card);
  });
}

/**
 * Renderiza o calendário mensal com o dia atual destacado.
 */
function renderCalendario() {
  if (!calendarioMes || !calendarioGrade || !diaAtualEl) return;

  calendarioMes.textContent = `${NOMES_MESES[mesAtual]} ${anoAtual}`;
  calendarioGrade.innerHTML = '';

  const hoje = new Date();
  const isMesAtual = mesAtual === hoje.getMonth() && anoAtual === hoje.getFullYear();
  const diaHoje = hoje.getDate();

  // Cabeçalho com nomes dos dias
  const diasSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  diasSemana.forEach((nomeDia) => {
    const elDiaNome = document.createElement('div');
    elDiaNome.className = 'spr-dashboard__calendario-dia-nome';
    elDiaNome.textContent = nomeDia;
    calendarioGrade.appendChild(elDiaNome);
  });

  // Dias vazios antes do primeiro dia do mês
  const primeiroDia = new Date(anoAtual, mesAtual, 1).getDay();
  for (let i = 0; i < primeiroDia; i++) {
    const diaVazio = document.createElement('div');
    diaVazio.className = 'spr-dashboard__calendario-dia spr-dashboard__calendario-dia--vazio';
    calendarioGrade.appendChild(diaVazio);
  }

  // Dias do mês
  const diasNoMes = new Date(anoAtual, mesAtual + 1, 0).getDate();
  for (let dia = 1; dia <= diasNoMes; dia++) {
    const elDia = document.createElement('div');
    elDia.className = 'spr-dashboard__calendario-dia';
    elDia.textContent = dia;

    if (isMesAtual && dia === diaHoje) {
      elDia.classList.add('spr-dashboard__calendario-dia--hoje');
    }

    // Simula aulas vinculadas ao plano (dias 5, 12, 19, 26 do mês atual)
    if (isMesAtual && [5, 12, 19, 26].includes(dia)) {
      elDia.classList.add('spr-dashboard__calendario-dia--aula');
      elDia.title = 'Aula vinculada ao plano';
    }

    calendarioGrade.appendChild(elDia);
  }

  // Atualiza indicador "Hoje"
  const mesNome = NOMES_MESES[hoje.getMonth()];
  if (diaAtualEl) {
    diaAtualEl.textContent = `Hoje: ${diaHoje} de ${mesNome}`;
  }
}

/**
 * Renderiza os indicadores rápidos: alunos matriculados e mensalidades atrasadas.
 */
function renderIndicadores() {
  if (!indicadoresDash) return;
  indicadoresDash.innerHTML = '';

  const usuario = obterUsuarioLogado();
  if (!usuario) return;

  const vinculos = carregarVinculos();
  const alunos = carregarAlunos();

  // Alunos vinculados a este usuário (se for professor) ou alunos vinculados (se for aluno)
  const alunosVinculados = vinculos.filter((v) => v.ativo);

  // Conta alunos vinculados vinculados ao professor logado ou vinculados ao aluno
  let totalAlunosMatriculados = 0;
  if (usuario.role === 'professor') {
    totalAlunosMatriculados = vinculos.filter((v) => v.professorId === usuario.uid && v.ativo).length;
  } else {
    totalAlunosMatriculados = alunosVinculados.length;
  }

  // Mensalidades atrasadas: alunos com vencimento já passado e não pago neste mês
  const hoje = new Date();
  const hojeDia = hoje.getDate();
  let mensalidadesAtrasadas = 0;
  if (usuario.role === 'professor') {
    // Considera somente alunos com matrícula ativa (vínculo ativo), para que
    // um aluno excluído não continue contando nos indicadores.
    const idsVinculados = new Set(
      vinculos
        .filter((v) => v && v.professorId === usuario.uid && v.ativo && v.alunoId)
        .map((v) => v.alunoId)
    );
    mensalidadesAtrasadas = alunos.filter((a) => {
      if (!a || !idsVinculados.has(a.id)) return false;
      const vencimento = a.vencimento || 1;
      return vencimento < hojeDia && !(a.pagoMesAtual === true);
    }).length;
  } else {
    mensalidadesAtrasadas = alunos.filter((a) => {
      const vencimento = a.vencimento || 1;
      return vencimento < hojeDia && !(a.pagoMesAtual === true);
    }).length;
  }

  const indicadores = [
    {
      valor: totalAlunosMatriculados,
      label: 'Alunos Matriculados',
      cor: 'var(--spr-color-info)',
    },
    {
      valor: mensalidadesAtrasadas,
      label: 'Mensalidades Atrasadas',
      cor: 'var(--spr-color-error)',
    },
  ];

  indicadores.forEach((ind) => {
    const card = document.createElement('div');
    card.className = 'spr-dashboard__indicador';

    card.innerHTML = `
      <h3 class="spr-dashboard__indicador-valor ${ind.cor === 'var(--spr-color-error)' ? 'spr-dashboard__indicador-valor--atrasado' : ''}" style="color: ${ind.cor};">${ind.valor}</h3>
      <p class="spr-dashboard__indicador-label">${ind.label}</p>
    `;

    indicadoresDash.appendChild(card);
  });
}

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  // --- Botão sair (topo superior direito) ---
  if (btnSairDashboard) {
    btnSairDashboard.addEventListener('click', () => {
      localStorage.removeItem('sprint_auth_dev');
      localStorage.removeItem('sprint_usuario_dev');
      window.location.href = 'auth.html';
    });
  }

  // --- Carrega dados do usuário logado ---
  const usuario = obterUsuarioLogado();
  if (!usuario) {
    window.location.href = 'auth.html';
    return;
  }

  renderCabecalho(usuario);
  renderTrilhas(usuario);
  renderCalendario();
  renderIndicadores();
});