/**
 * @fileoverview js/professor-financeiro.js
 * Lógica da página Financeiro do professor (professor-financeiro.html).
 *
 * Responsabilidades:
 * - Listar alunos vinculados com dia de vencimento puxado do cadastro
 *   (sprint_alunos) e situação do mês atual (Pago / Em aberto / Atrasado).
 * - Registrar, editar e excluir pagamentos (sprint_pagamentos), com um
 *   registro por aluno/competência (AAAA-MM).
 * - Anexar comprovante opcional (PDF/PNG/JPG até 5 MB), guardando o arquivo
 *   no IndexedDB do navegador e os metadados no pagamento.
 * - Refletir pagamentos do mês atual no Dashboard (aluno.pagoMesAtual).
 *
 * ARQUITETURA:
 * - localStorage como banco simulado; IndexedDB apenas para o conteúdo dos
 *   comprovantes (arquivos binários).
 * - Dados externos são escapados antes de entrar em templates HTML.
 */

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

import { registrarSeletorData, formatarISOparaBR } from './seletor-data.js';

const btnSairTop = document.getElementById('btn-sair-top');
const btnAbrirMenu = document.getElementById('btn-abrir-menu');
const btnFecharMenu = document.getElementById('btn-fechar-menu');
const sidebar = document.getElementById('sidebar-prof');
const overlayMenu = document.getElementById('overlay-menu');

const avatarProfessor = document.getElementById('avatar-professor');
const sidebarNome = document.getElementById('sidebar-nome');
const sidebarRole = document.getElementById('sidebar-role');
const menuItens = document.querySelectorAll('.spr-prof-dashboard__menu-item');

// Formulário de pagamento
const formFinanceiro = document.getElementById('form-financeiro');
const formTitulo = document.getElementById('fin-form-titulo');
const formDesc = document.getElementById('fin-form-desc');
const selectAluno = document.getElementById('fin-aluno');
const alunoInfo = document.getElementById('fin-aluno-info');
const inputCompetencia = document.getElementById('fin-competencia');
const inputValor = document.getElementById('fin-valor');
const inputDataPagamento = document.getElementById('fin-data-pagamento');
const btnDataPagamentoGatilho = document.getElementById('btn-data-pagamento-gatilho');
const dataPagamentoTexto = document.getElementById('fin-data-pagamento-texto');
const selectForma = document.getElementById('fin-forma');
const inputArquivo = document.getElementById('fin-comprovante');
const arquivoInfo = document.getElementById('fin-arquivo-info');
const arquivoNome = document.getElementById('fin-arquivo-nome');
const btnArquivoLimpar = document.getElementById('fin-arquivo-limpar');
const comprovanteAtual = document.getElementById('fin-comprovante-atual');
const comprovanteAtualTexto = document.getElementById('fin-comprovante-atual-texto');
const checkRemoverComprovante = document.getElementById('fin-remover-comprovante');
const formErro = document.getElementById('fin-form-erro');
const formSucesso = document.getElementById('fin-form-sucesso');
const btnCancelar = document.getElementById('btn-fin-cancelar');
const btnSalvar = document.getElementById('btn-fin-salvar');

// Alunos e histórico
const alunosLista = document.getElementById('fin-alunos-lista');
const alunosVazio = document.getElementById('fin-alunos-vazio');
const alunosContagem = document.getElementById('fin-alunos-contagem');
const historico = document.getElementById('fin-historico');
const historicoVazio = document.getElementById('fin-historico-vazio');
const historicoContagem = document.getElementById('fin-historico-contagem');

// Modal de comprovante
const modalComprovante = document.getElementById('modal-comprovante');
const previewComprovante = document.getElementById('comprovante-preview');
const comprovanteMeta = document.getElementById('comprovante-meta');
const btnFecharComprovante = document.getElementById('btn-fechar-comprovante');
const btnFecharComprovante2 = document.getElementById('btn-modal-comprovante-fechar');
const btnBaixarComprovante = document.getElementById('btn-baixar-comprovante');

// Seletor de mês de referência (gatilho + modal)
const btnCompetenciaGatilho = document.getElementById('btn-competencia-gatilho');
const competenciaTexto = document.getElementById('fin-competencia-texto');
const modalSeletorMes = document.getElementById('modal-seletor-mes');
const btnFecharSeletorMes = document.getElementById('btn-fechar-seletor-mes');
const seletorMesAno = document.getElementById('seletor-mes-ano');
const seletorMesGrade = document.getElementById('seletor-mes-grade');
const btnMesAnoAntes = document.getElementById('btn-mes-ano-antes');
const btnMesAnoDepois = document.getElementById('btn-mes-ano-depois');
const btnMesAtual = document.getElementById('btn-mes-atual');

// -------------------------------------------------------------------------
// Constantes e estado
// -------------------------------------------------------------------------

const VINCULOS_KEY = 'sprint_vinculos';
const ALUNOS_KEY = 'sprint_alunos';
const PAGAMENTOS_KEY = 'sprint_pagamentos';

const DB_COMPROVANTES = 'sprint_financeiro_db';
const STORE_COMPROVANTES = 'comprovantes';
const TAMANHO_MAX_COMPROVANTE = 5 * 1024 * 1024;

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const FORMAS_PAGAMENTO = {
  pix: 'Pix',
  dinheiro: 'Dinheiro',
  cartao_credito: 'Cartão de crédito',
  cartao_debito: 'Cartão de débito',
  transferencia: 'Transferência',
  outro: 'Outro'
};

let usuarioAtual = null;
let alunosVinculados = [];
let editandoId = null;
let salvando = false;
let dbPromise = null;
let comprovanteUrlAtual = null;

// -------------------------------------------------------------------------
// localStorage
// -------------------------------------------------------------------------

function lerLista(chave) {
  try {
    const bruto = localStorage.getItem(chave);
    const dados = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(dados) ? dados : [];
  } catch (_) {
    return [];
  }
}

function salvarLista(chave, lista) {
  try {
    localStorage.setItem(chave, JSON.stringify(lista));
  } catch (_) { }
}

function carregarAlunos() {
  return lerLista(ALUNOS_KEY);
}

function salvarAlunos(alunos) {
  salvarLista(ALUNOS_KEY, alunos);
}

function carregarVinculos() {
  return lerLista(VINCULOS_KEY);
}

function carregarPagamentos() {
  return lerLista(PAGAMENTOS_KEY);
}

function salvarPagamentos(pagamentos) {
  salvarLista(PAGAMENTOS_KEY, pagamentos);
}

function obterUsuarioLogado() {
  try {
    if (localStorage.getItem('sprint_auth_dev') !== 'true') return null;
    return JSON.parse(localStorage.getItem('sprint_usuario_dev') || 'null');
  } catch (_) {
    return null;
  }
}

// -------------------------------------------------------------------------
// IndexedDB — arquivos dos comprovantes
// -------------------------------------------------------------------------

function abrirBanco() {
  if (!('indexedDB' in window)) {
    return Promise.reject(new Error('IndexedDB indisponível'));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const requisicao = indexedDB.open(DB_COMPROVANTES, 1);
      requisicao.onupgradeneeded = () => {
        const db = requisicao.result;
        if (!db.objectStoreNames.contains(STORE_COMPROVANTES)) {
          db.createObjectStore(STORE_COMPROVANTES, { keyPath: 'id' });
        }
      };
      requisicao.onsuccess = () => resolve(requisicao.result);
      requisicao.onerror = () => reject(requisicao.error || new Error('Falha ao abrir o armazenamento'));
      requisicao.onblocked = () => reject(new Error('Armazenamento bloqueado'));
    });
    dbPromise.catch(() => { dbPromise = null; });
  }
  return dbPromise;
}

function executarTransacao(modo, operacao) {
  return abrirBanco().then((db) => new Promise((resolve, reject) => {
    let resultado;
    const transacao = db.transaction(STORE_COMPROVANTES, modo);
    transacao.oncomplete = () => resolve(resultado);
    transacao.onerror = () => reject(transacao.error || new Error('Falha no armazenamento'));
    transacao.onabort = () => reject(transacao.error || new Error('Operação cancelada'));
    try {
      operacao(transacao.objectStore(STORE_COMPROVANTES), (valor) => { resultado = valor; });
    } catch (erro) {
      reject(erro);
    }
  }));
}

async function salvarArquivoComprovante(id, arquivo) {
  await executarTransacao('readwrite', (store) => {
    store.put({
      id,
      nome: arquivo.name,
      tipo: arquivo.type || '',
      tamanho: arquivo.size,
      blob: arquivo,
      salvoEm: new Date().toISOString()
    });
  });
}

async function obterArquivoComprovante(id) {
  return executarTransacao('readonly', (store, definir) => {
    const req = store.get(id);
    req.onsuccess = () => definir(req.result || null);
  });
}

async function removerArquivoComprovante(id) {
  if (!id) return;
  try {
    await executarTransacao('readwrite', (store) => {
      store.delete(id);
    });
  } catch (_) { }
}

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

function formatarMoeda(valor) {
  const numero = Number(valor);
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number.isFinite(numero) ? numero : 0);
}

function formatarDataBR(iso) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!partes) return '—';
  return `${partes[3]}/${partes[2]}/${partes[1]}`;
}

function formatarCompetencia(chave) {
  const partes = /^(\d{4})-(\d{2})$/.exec(String(chave || ''));
  if (!partes) return chave || '—';
  const indice = Number(partes[2]) - 1;
  if (indice < 0 || indice > 11) return chave;
  return `${MESES[indice]} de ${partes[1]}`;
}

function formatarTamanhoArquivo(bytes) {
  const total = Number(bytes) || 0;
  if (total >= 1024 * 1024) return `${(total / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  if (total >= 1024) return `${Math.round(total / 1024)} KB`;
  return `${total} B`;
}

function competenciaAtual() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
}

// -------------------------------------------------------------------------
// Seletor de mês de referência (gatilho + modal)
// -------------------------------------------------------------------------

const MESES_ABREV = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
let anoSeletorMes = new Date().getFullYear();

/** Sincroniza o texto do botão-gatilho com o valor (YYYY-MM) do input oculto. */
function atualizarGatilhoCompetencia() {
  if (!competenciaTexto) return;
  const valor = inputCompetencia ? inputCompetencia.value : '';
  competenciaTexto.textContent = valor ? formatarCompetencia(valor) : 'Selecionar mês...';
}

/** Renderiza a grade 4x3 de meses, marcando o selecionado (laranja) e o atual (borda). */
function renderizarGradeMeses() {
  if (!seletorMesGrade || !seletorMesAno) return;
  seletorMesAno.textContent = String(anoSeletorMes);
  seletorMesGrade.innerHTML = '';

  const valorAtual = inputCompetencia ? inputCompetencia.value : '';
  const partes = /^(\d{4})-(\d{2})$/.exec(valorAtual);
  const anoSel = partes ? Number(partes[1]) : null;
  const mesSel = partes ? Number(partes[2]) : null;
  const hoje = new Date();

  MESES_ABREV.forEach((nome, indice) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'spr-fin-mes-item';
    botao.textContent = nome;

    const ehSelecionado = anoSeletorMes === anoSel && (indice + 1) === mesSel;
    const ehMesAtual = anoSeletorMes === hoje.getFullYear() && indice === hoje.getMonth();
    if (ehSelecionado) botao.classList.add('spr-fin-mes-item--selecionado');
    if (ehMesAtual) botao.classList.add('spr-fin-mes-item--atual');
    botao.setAttribute('aria-pressed', String(ehSelecionado));

    botao.addEventListener('click', () => selecionarMes(indice));
    seletorMesGrade.appendChild(botao);
  });
}

function abrirSeletorMes() {
  if (!modalSeletorMes) return;
  const valor = inputCompetencia ? inputCompetencia.value : '';
  const partes = /^(\d{4})/.exec(valor);
  anoSeletorMes = partes ? Number(partes[1]) : new Date().getFullYear();
  renderizarGradeMeses();
  modalSeletorMes.classList.remove('spr-hidden');
  if (btnMesAtual) btnMesAtual.focus();
}

function fecharSeletorMes() {
  if (modalSeletorMes) modalSeletorMes.classList.add('spr-hidden');
}

/** Aplica o mês escolhido (YYYY-MM), sincroniza o gatilho e fecha o modal. */
function selecionarMes(indice) {
  if (!inputCompetencia) return;
  inputCompetencia.value = `${anoSeletorMes}-${String(indice + 1).padStart(2, '0')}`;
  atualizarGatilhoCompetencia();
  fecharSeletorMes();
}

// -------------------------------------------------------------------------
// Seletor visual de data do pagamento (componente compartilhado)
// -------------------------------------------------------------------------

/** Sincroniza o texto do gatilho de data com o valor (AAAA-MM-DD) do input. */
function atualizarGatilhoDataPagamento() {
  if (!dataPagamentoTexto) return;
  const valor = inputDataPagamento ? inputDataPagamento.value : '';
  dataPagamentoTexto.textContent = formatarISOparaBR(valor) || 'Selecionar data...';
}

registrarSeletorData({
  gatilho: btnDataPagamentoGatilho,
  input: inputDataPagamento,
  texto: dataPagamentoTexto,
  rotulo: 'Data do pagamento',
  placeholder: 'Selecionar data...',
});

function dataHojeISO() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
}

function tipoComprovantePermitido(arquivo) {
  const tipo = String(arquivo.type || '').toLowerCase();
  if (tipo === 'application/pdf' || tipo === 'image/png' || tipo === 'image/jpeg' || tipo === 'image/jpg') return true;
  return /\.(pdf|png|jpe?g)$/i.test(String(arquivo.name || ''));
}

// -------------------------------------------------------------------------
// Dados derivados
// -------------------------------------------------------------------------

/**
 * Pagamentos visíveis no Financeiro: somente de alunos com matrícula ativa
 * (vínculo ativo com o professor). Assim, ao excluir a matrícula, o aluno
 * também some do histórico e dos contadores sem apagar o registro histórico.
 */
function obterPagamentosDoProfessor(usuario) {
  const idsVinculados = new Set(obterAlunosVinculados(usuario).map((a) => a.id));
  return carregarPagamentos().filter((p) =>
    p && p.professorId === usuario.uid && idsVinculados.has(p.alunoId)
  );
}

function obterAlunosVinculados(usuario) {
  const vinculos = carregarVinculos().filter((v) => v && v.professorId === usuario.uid && v.ativo);
  const alunos = carregarAlunos();
  const mapa = new Map();
  alunos.forEach((a) => { if (a && a.id) mapa.set(a.id, a); });

  const vistos = new Set();
  const lista = [];
  vinculos.forEach((vinculo) => {
    if (!vinculo.alunoId || vistos.has(vinculo.alunoId)) return;
    vistos.add(vinculo.alunoId);
    const encontrado = mapa.get(vinculo.alunoId);
    if (encontrado) {
      lista.push(encontrado);
    } else {
      lista.push({
        id: vinculo.alunoId,
        nome: 'Aluno',
        email: '',
        telefone: '',
        sexo: '',
        nomeSocial: null,
        aulasSemana: 1,
        vencimento: 1,
        valorMensalidade: null,
        professorId: usuario.uid,
        ativo: true
      });
    }
  });
  return lista;
}

function obterNomeAluno(alunoId) {
  const aluno = carregarAlunos().find((a) => a && a.id === alunoId);
  if (!aluno) return 'Aluno';
  return aluno.nomeSocial || aluno.nome || 'Aluno';
}

/**
 * Mantém o Dashboard coerente: aluno.pagoMesAtual indica se existe pagamento
 * registrado no Financeiro para a competência do mês atual.
 */
function sincronizarAlunoMesAtual(alunoId, professorId, pagamentos) {
  if (!alunoId) return;
  const alunos = carregarAlunos();
  const indice = alunos.findIndex((a) => a && a.id === alunoId);
  if (indice === -1) return;

  const compAtual = competenciaAtual();
  const pago = pagamentos.some((p) =>
    p && p.professorId === professorId && p.alunoId === alunoId && p.competencia === compAtual
  );

  if (alunos[indice].pagoMesAtual !== pago) {
    alunos[indice].pagoMesAtual = pago;
    salvarAlunos(alunos);
  }
}

// -------------------------------------------------------------------------
// Cabeçalho e navegação
// -------------------------------------------------------------------------

function renderCabecalho(usuario) {
  const nome = usuario.nome || 'Docente';
  const genero = String(usuario.genero || usuario.sexo || '').toLowerCase();
  const feminino = genero === 'feminino' || genero === 'f';
  const masculino = genero === 'masculino' || genero === 'm';

  const cargo = feminino ? 'Prof.ª' : masculino ? 'Prof.' : 'Docente';
  const modalidade = capitalizar(usuario.modalidade || 'Inglês');
  const perfil = `${cargo} de ${modalidade}`;

  if (avatarProfessor) avatarProfessor.textContent = obterIniciais(nome);
  if (sidebarNome) sidebarNome.textContent = nome;
  if (sidebarRole) sidebarRole.textContent = perfil;
}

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

const ROTAS_MENU = {
  dashboard: 'professor-dashboard.html',
  playlists: 'professor-playlists.html',
  planos: 'professor-planos.html',
  financeiro: 'professor-financeiro.html',
  perfil: 'professor-perfil.html'
};

// -------------------------------------------------------------------------
// Mensagens do formulário
// -------------------------------------------------------------------------

function definirMensagem(tipo, texto) {
  if (formErro) {
    formErro.textContent = tipo === 'erro' ? texto : '';
    formErro.classList.toggle('spr-hidden', tipo !== 'erro');
  }
  if (formSucesso) {
    formSucesso.textContent = tipo === 'sucesso' ? texto : '';
    formSucesso.classList.toggle('spr-hidden', tipo !== 'sucesso');
  }
}

function mostrarErro(texto, campo) {
  definirMensagem('erro', texto);
  if (campo && typeof campo.focus === 'function') campo.focus();
  return false;
}

// -------------------------------------------------------------------------
// Comprovante no formulário
// -------------------------------------------------------------------------

function esconderComprovanteAtual() {
  if (comprovanteAtualTexto) comprovanteAtualTexto.textContent = '';
  if (comprovanteAtual) comprovanteAtual.classList.add('spr-hidden');
  if (checkRemoverComprovante) checkRemoverComprovante.checked = false;
}

function atualizarArquivoSelecionado() {
  const arquivo = inputArquivo && inputArquivo.files ? inputArquivo.files[0] : null;

  if (arquivo) {
    if (arquivoNome) arquivoNome.textContent = `${arquivo.name} · ${formatarTamanhoArquivo(arquivo.size)}`;
    if (arquivoInfo) arquivoInfo.classList.remove('spr-hidden');
    if (comprovanteAtual) comprovanteAtual.classList.add('spr-hidden');
    return;
  }

  if (arquivoNome) arquivoNome.textContent = '';
  if (arquivoInfo) arquivoInfo.classList.add('spr-hidden');

  const temAtual = Boolean(editandoId && comprovanteAtualTexto && comprovanteAtualTexto.textContent);
  if (comprovanteAtual) comprovanteAtual.classList.toggle('spr-hidden', !temAtual);
}

function atualizarInfoAluno(preencherValor) {
  const aluno = alunosVinculados.find((a) => a.id === (selectAluno ? selectAluno.value : ''));
  if (!aluno) {
    if (alunoInfo) alunoInfo.textContent = 'Selecione um aluno para ver o vencimento cadastrado.';
    return;
  }

  const vencimento = Number(aluno.vencimento) || 1;
  const valorCadastro = Number(aluno.valorMensalidade);
  const partes = [`Vencimento: dia ${vencimento}`];
  if (valorCadastro > 0) {
    partes.push(`Mensalidade cadastrada: ${formatarMoeda(valorCadastro)}`);
  } else {
    partes.push('Valor da mensalidade não cadastrado');
  }
  if (alunoInfo) alunoInfo.textContent = partes.join(' · ');

  if (preencherValor && inputValor && valorCadastro > 0) {
    inputValor.value = valorCadastro.toFixed(2);
  }
}

// -------------------------------------------------------------------------
// Renderizadores
// -------------------------------------------------------------------------

function renderizarSelectAlunos() {
  if (!selectAluno) return;
  const valorAnterior = selectAluno.value;
  selectAluno.innerHTML = '<option value="">Selecione o aluno</option>';

  alunosVinculados.forEach((aluno) => {
    const option = document.createElement('option');
    option.value = aluno.id;
    option.textContent = aluno.nomeSocial || aluno.nome || 'Aluno';
    selectAluno.appendChild(option);
  });

  if (valorAnterior && alunosVinculados.some((a) => a.id === valorAnterior)) {
    selectAluno.value = valorAnterior;
  }
}

function renderizarAlunos(usuario) {
  if (!alunosLista) return;

  const total = alunosVinculados.length;
  if (alunosContagem) {
    alunosContagem.textContent = String(total);
    alunosContagem.setAttribute('aria-label', total === 1 ? '1 aluno' : `${total} alunos`);
  }

  alunosLista.innerHTML = '';

  if (total === 0) {
    alunosLista.classList.add('spr-hidden');
    if (alunosVazio) alunosVazio.classList.remove('spr-hidden');
    return;
  }

  alunosLista.classList.remove('spr-hidden');
  if (alunosVazio) alunosVazio.classList.add('spr-hidden');

  const pagamentos = obterPagamentosDoProfessor(usuario);
  const compAtual = competenciaAtual();
  const diaHoje = new Date().getDate();

  alunosVinculados.forEach((aluno) => {
    const alunoId = aluno.id;
    const nome = aluno.nomeSocial || aluno.nome || 'Aluno';
    const iniciais = obterIniciais(nome);
    const vencimento = Number(aluno.vencimento) || 1;
    const pagamentoAtual = pagamentos.find((p) => p.alunoId === alunoId && p.competencia === compAtual);
    const pago = Boolean(pagamentoAtual) || aluno.pagoMesAtual === true;

    let status = 'Em aberto';
    let statusClasse = 'aberto';
    if (pago) {
      status = 'Pago';
      statusClasse = 'pago';
    } else if (vencimento < diaHoje) {
      status = 'Atrasado';
      statusClasse = 'atrasado';
    }

    const metaPartes = [`Vence dia ${vencimento}`];
    const valorCadastro = Number(aluno.valorMensalidade);
    if (valorCadastro > 0) metaPartes.push(formatarMoeda(valorCadastro));
    if (pagamentoAtual && pagamentoAtual.dataPagamento) {
      metaPartes.push(`Pago em ${formatarDataBR(pagamentoAtual.dataPagamento)}`);
    }

    const item = document.createElement('li');
    item.className = 'spr-fin-aluno';
    item.innerHTML = `
      <span class="spr-fin-avatar" aria-hidden="true">${escaparHtml(iniciais)}</span>
      <div class="spr-fin-aluno-info">
        <h3 class="spr-fin-aluno-nome">${escaparHtml(nome)}</h3>
        <p class="spr-fin-aluno-meta">${escaparHtml(metaPartes.join(' · '))}</p>
      </div>
      <span class="spr-fin-status spr-fin-status--${statusClasse}">${status}</span>
    `;
    alunosLista.appendChild(item);
  });
}

function renderizarHistorico(usuario) {
  if (!historico) return;

  const pagamentos = obterPagamentosDoProfessor(usuario)
    .slice()
    .sort((a, b) => {
      const porData = String(b.dataPagamento || '').localeCompare(String(a.dataPagamento || ''));
      if (porData !== 0) return porData;
      return String(b.criadoEm || '').localeCompare(String(a.criadoEm || ''));
    });

  const total = pagamentos.length;
  if (historicoContagem) {
    historicoContagem.textContent = String(total);
    historicoContagem.setAttribute('aria-label', total === 1 ? '1 pagamento' : `${total} pagamentos`);
  }

  historico.innerHTML = '';

  if (total === 0) {
    historico.classList.add('spr-hidden');
    if (historicoVazio) historicoVazio.classList.remove('spr-hidden');
    return;
  }

  historico.classList.remove('spr-hidden');
  if (historicoVazio) historicoVazio.classList.add('spr-hidden');

  const alunos = carregarAlunos();
  const mapaAlunos = new Map();
  alunos.forEach((a) => { if (a && a.id) mapaAlunos.set(a.id, a); });

  pagamentos.forEach((pagamento) => {
    const aluno = mapaAlunos.get(pagamento.alunoId);
    const nome = aluno ? (aluno.nomeSocial || aluno.nome || 'Aluno') : 'Aluno removido';
    const iniciais = obterIniciais(nome);
    const comprovante = pagamento.comprovante && pagamento.comprovante.id ? pagamento.comprovante : null;
    const forma = FORMAS_PAGAMENTO[pagamento.formaPagamento] || pagamento.formaPagamento || '—';
    const nomeArquivo = comprovante ? (comprovante.nome || 'Arquivo anexado') : '';

    const card = document.createElement('article');
    card.className = 'spr-fin-pagamento';
    card.dataset.pagamentoId = pagamento.id;

    card.innerHTML = `
      <div class="spr-fin-pagamento-topo">
        <div class="spr-fin-pagamento-aluno">
          <span class="spr-fin-avatar" aria-hidden="true">${escaparHtml(iniciais)}</span>
          <div class="spr-fin-pagamento-identidade">
            <h3 class="spr-fin-pagamento-nome">${escaparHtml(nome)}</h3>
            <p class="spr-fin-pagamento-comp">${escaparHtml(formatarCompetencia(pagamento.competencia))}</p>
          </div>
        </div>
        <span class="spr-fin-status spr-fin-status--pago">Pago</span>
      </div>
      <p class="spr-fin-pagamento-valor">${escaparHtml(formatarMoeda(pagamento.valor))}</p>
      <dl class="spr-fin-pagamento-dados">
        <div class="spr-fin-pagamento-dado">
          <dt>Data do pagamento</dt>
          <dd>${escaparHtml(formatarDataBR(pagamento.dataPagamento))}</dd>
        </div>
        <div class="spr-fin-pagamento-dado">
          <dt>Forma</dt>
          <dd>${escaparHtml(forma)}</dd>
        </div>
        <div class="spr-fin-pagamento-dado">
          <dt>Comprovante</dt>
          ${comprovante
            ? `<dd>${escaparHtml(nomeArquivo)}</dd>`
            : '<dd class="spr-fin-sem-anexo">Sem anexo</dd>'}
        </div>
      </dl>
      <div class="spr-fin-pagamento-acoes">
        ${comprovante
          ? `<button type="button" class="spr-prof-dashboard__aluno-btn spr-prof-dashboard__aluno-btn--secundario spr-fin-btn--full" data-acao="ver" aria-label="Ver comprovante de ${escaparHtml(nome)}">Ver comprovante</button>`
          : ''}
        <button type="button" class="spr-prof-dashboard__aluno-btn spr-prof-dashboard__aluno-btn--secundario" data-acao="editar" aria-label="Editar pagamento de ${escaparHtml(nome)}">Editar</button>
        <button type="button" class="spr-prof-dashboard__aluno-btn spr-prof-dashboard__aluno-btn--secundario spr-fin-btn--perigo" data-acao="excluir" aria-label="Excluir pagamento de ${escaparHtml(nome)}">Excluir</button>
      </div>
    `;

    const btnVer = card.querySelector('[data-acao="ver"]');
    if (btnVer) btnVer.addEventListener('click', () => abrirModalComprovante(pagamento));

    const btnEditar = card.querySelector('[data-acao="editar"]');
    if (btnEditar) btnEditar.addEventListener('click', () => iniciarEdicao(pagamento.id));

    const btnExcluir = card.querySelector('[data-acao="excluir"]');
    if (btnExcluir) btnExcluir.addEventListener('click', () => excluirPagamento(pagamento.id));

    historico.appendChild(card);
  });
}

function renderizarTudo() {
  if (!usuarioAtual) return;
  alunosVinculados = obterAlunosVinculados(usuarioAtual);
  renderizarSelectAlunos();
  renderizarAlunos(usuarioAtual);
  renderizarHistorico(usuarioAtual);
}

// -------------------------------------------------------------------------
// Formulário: reset, edição e salvamento
// -------------------------------------------------------------------------

function resetarFormulario(limparMensagens) {
  editandoId = null;

  if (formFinanceiro) formFinanceiro.reset();
  if (inputCompetencia) inputCompetencia.value = competenciaAtual();
  atualizarGatilhoCompetencia();
  if (inputDataPagamento) inputDataPagamento.value = dataHojeISO();
  atualizarGatilhoDataPagamento();
  if (inputArquivo) inputArquivo.value = '';

  if (formTitulo) formTitulo.textContent = 'Registrar Pagamento';
  if (formDesc) formDesc.textContent = 'Selecione o aluno e informe os dados do pagamento.';
  if (btnSalvar) {
    btnSalvar.textContent = 'Salvar Pagamento';
    btnSalvar.disabled = false;
  }
  if (btnCancelar) btnCancelar.textContent = 'Cancelar';

  esconderComprovanteAtual();
  atualizarInfoAluno(false);
  atualizarArquivoSelecionado();

  if (limparMensagens) definirMensagem(null, '');
}

function iniciarEdicao(idPagamento) {
  if (!usuarioAtual) return;
  const pagamento = obterPagamentosDoProfessor(usuarioAtual).find((p) => p.id === idPagamento);
  if (!pagamento) return;

  editandoId = pagamento.id;

  // Garante que o aluno do pagamento apareça no dropdown mesmo se o vínculo mudou.
  if (selectAluno && !Array.from(selectAluno.options).some((o) => o.value === pagamento.alunoId)) {
    const option = document.createElement('option');
    option.value = pagamento.alunoId;
    option.textContent = obterNomeAluno(pagamento.alunoId);
    selectAluno.appendChild(option);
  }

  if (selectAluno) selectAluno.value = pagamento.alunoId;
  if (inputCompetencia) inputCompetencia.value = pagamento.competencia || competenciaAtual();
  atualizarGatilhoCompetencia();
  if (inputValor) {
    const valor = Number(pagamento.valor);
    inputValor.value = valor > 0 ? valor.toFixed(2) : '';
  }
  if (inputDataPagamento) inputDataPagamento.value = pagamento.dataPagamento || dataHojeISO();
  atualizarGatilhoDataPagamento();
  if (selectForma) selectForma.value = pagamento.formaPagamento || '';
  if (inputArquivo) inputArquivo.value = '';

  esconderComprovanteAtual();
  const comprovante = pagamento.comprovante;
  if (comprovante && comprovante.id && comprovanteAtual && comprovanteAtualTexto) {
    comprovanteAtualTexto.textContent = `Comprovante atual: ${comprovante.nome || 'arquivo anexado'} (${formatarTamanhoArquivo(comprovante.tamanho)})`;
    comprovanteAtual.classList.remove('spr-hidden');
  }

  if (formTitulo) formTitulo.textContent = 'Editar Pagamento';
  if (formDesc) formDesc.textContent = 'Atualize os dados do pagamento selecionado.';
  if (btnSalvar) {
    btnSalvar.textContent = 'Salvar Alterações';
    btnSalvar.disabled = false;
  }
  if (btnCancelar) btnCancelar.textContent = 'Cancelar edição';

  atualizarInfoAluno(false);
  atualizarArquivoSelecionado();
  definirMensagem(null, '');

  const secao = formFinanceiro ? formFinanceiro.closest('.spr-fin-card') : null;
  if (secao && typeof secao.scrollIntoView === 'function') {
    const reduzir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    secao.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
  }
  if (selectAluno) {
    try { selectAluno.focus({ preventScroll: true }); } catch (_) { selectAluno.focus(); }
  }
}

async function salvarPagamento(event) {
  event.preventDefault();
  if (salvando) return;

  if (!usuarioAtual) {
    definirMensagem('erro', 'Sessão expirada. Entre novamente.');
    return;
  }

  definirMensagem(null, '');

  const alunoId = selectAluno ? selectAluno.value : '';
  const competencia = inputCompetencia ? inputCompetencia.value : '';
  const valor = Number(String(inputValor ? inputValor.value : '').replace(',', '.'));
  const dataPagamento = inputDataPagamento ? inputDataPagamento.value : '';
  const formaPagamento = selectForma ? selectForma.value : '';
  const arquivo = inputArquivo && inputArquivo.files ? inputArquivo.files[0] : null;

  if (!alunoId || !alunosVinculados.some((a) => a.id === alunoId)) {
    mostrarErro('Selecione um aluno.', selectAluno);
    return;
  }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(competencia)) {
    mostrarErro('Informe um mês de referência válido.', btnCompetenciaGatilho);
    return;
  }
  if (!Number.isFinite(valor) || valor <= 0) {
    mostrarErro('Informe um valor maior que zero.', inputValor);
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataPagamento)) {
    mostrarErro('Informe a data do pagamento.', btnDataPagamentoGatilho);
    return;
  }
  if (!formaPagamento || !Object.prototype.hasOwnProperty.call(FORMAS_PAGAMENTO, formaPagamento)) {
    mostrarErro('Selecione a forma de pagamento.', selectForma);
    return;
  }
  if (arquivo) {
    if (arquivo.size > TAMANHO_MAX_COMPROVANTE) {
      mostrarErro('O comprovante deve ter no máximo 5 MB.', inputArquivo);
      return;
    }
    if (!tipoComprovantePermitido(arquivo)) {
      mostrarErro('Envie o comprovante em PDF, PNG ou JPG.', inputArquivo);
      return;
    }
  }

  const pagamentos = carregarPagamentos();
  const pagamentoEditando = editandoId
    ? pagamentos.find((p) => p && p.id === editandoId && p.professorId === usuarioAtual.uid)
    : null;
  if (editandoId && !pagamentoEditando) {
    resetarFormulario(true);
    definirMensagem('erro', 'O pagamento em edição não existe mais.');
    return;
  }

  const duplicado = pagamentos.find((p) =>
    p &&
    p.professorId === usuarioAtual.uid &&
    p.alunoId === alunoId &&
    p.competencia === competencia &&
    p.id !== editandoId
  );
  if (duplicado) {
    mostrarErro('Já existe um pagamento para este aluno neste mês. Edite o registro existente no histórico.', selectAluno);
    return;
  }

  let comprovante = pagamentoEditando ? (pagamentoEditando.comprovante || null) : null;
  let arquivoAntigoId = null;

  salvando = true;
  if (btnSalvar) btnSalvar.disabled = true;

  try {
    if (arquivo) {
      const novoComprovanteId = `comp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      try {
        await salvarArquivoComprovante(novoComprovanteId, arquivo);
      } catch (_) {
        mostrarErro('Não foi possível armazenar o comprovante neste navegador. Tente novamente ou salve sem anexo.', inputArquivo);
        return;
      }
      if (comprovante && comprovante.id) arquivoAntigoId = comprovante.id;
      comprovante = {
        id: novoComprovanteId,
        nome: arquivo.name,
        tipo: arquivo.type || '',
        tamanho: arquivo.size
      };
    } else if (pagamentoEditando && pagamentoEditando.comprovante && checkRemoverComprovante && checkRemoverComprovante.checked) {
      arquivoAntigoId = pagamentoEditando.comprovante.id;
      comprovante = null;
    }

    const agora = new Date().toISOString();
    const novoPagamento = {
      id: pagamentoEditando ? pagamentoEditando.id : `pag_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      professorId: usuarioAtual.uid,
      alunoId,
      competencia,
      valor: Math.round(valor * 100) / 100,
      dataPagamento,
      formaPagamento,
      comprovante,
      criadoEm: pagamentoEditando ? (pagamentoEditando.criadoEm || agora) : agora,
      atualizadoEm: agora
    };

    const atualizados = pagamentoEditando
      ? pagamentos.map((p) => (p && p.id === pagamentoEditando.id ? novoPagamento : p))
      : pagamentos.concat(novoPagamento);

    salvarPagamentos(atualizados);

    if (arquivoAntigoId) await removerArquivoComprovante(arquivoAntigoId);

    // Reflete no Dashboard somente quando o mês atual foi afetado.
    const compAtual = competenciaAtual();
    const alunosAfetados = new Set();
    if (pagamentoEditando && pagamentoEditando.competencia === compAtual) alunosAfetados.add(pagamentoEditando.alunoId);
    if (novoPagamento.competencia === compAtual) alunosAfetados.add(novoPagamento.alunoId);
    alunosAfetados.forEach((idAluno) => sincronizarAlunoMesAtual(idAluno, usuarioAtual.uid, atualizados));

    const mensagem = pagamentoEditando
      ? 'Pagamento atualizado com sucesso.'
      : 'Pagamento registrado com sucesso.';

    renderizarTudo();
    resetarFormulario(false);
    definirMensagem('sucesso', mensagem);
  } finally {
    salvando = false;
    if (btnSalvar) btnSalvar.disabled = false;
  }
}

async function excluirPagamento(idPagamento) {
  if (!usuarioAtual) return;
  const pagamentos = carregarPagamentos();
  const alvo = pagamentos.find((p) => p && p.id === idPagamento && p.professorId === usuarioAtual.uid);
  if (!alvo) return;

  const nomeAluno = obterNomeAluno(alvo.alunoId);
  const confirmado = window.confirm(
    `Excluir o pagamento de ${nomeAluno} referente a ${formatarCompetencia(alvo.competencia)}?`
  );
  if (!confirmado) return;

  const restantes = pagamentos.filter((p) => p.id !== idPagamento);
  salvarPagamentos(restantes);

  if (alvo.comprovante && alvo.comprovante.id) {
    await removerArquivoComprovante(alvo.comprovante.id);
  }

  if (alvo.competencia === competenciaAtual()) {
    sincronizarAlunoMesAtual(alvo.alunoId, usuarioAtual.uid, restantes);
  }

  if (editandoId === idPagamento) resetarFormulario(true);
  renderizarTudo();
  definirMensagem('sucesso', 'Pagamento excluído com sucesso.');
}

// -------------------------------------------------------------------------
// Modal de comprovante
// -------------------------------------------------------------------------

function fecharModalComprovante() {
  if (!modalComprovante) return;
  modalComprovante.classList.add('spr-hidden');
  if (previewComprovante) previewComprovante.innerHTML = '';
  if (comprovanteUrlAtual) {
    URL.revokeObjectURL(comprovanteUrlAtual);
    comprovanteUrlAtual = null;
  }
  if (btnBaixarComprovante) {
    btnBaixarComprovante.setAttribute('href', '#');
    btnBaixarComprovante.removeAttribute('download');
  }
}

async function abrirModalComprovante(pagamento) {
  const comprovante = pagamento && pagamento.comprovante;
  if (!comprovante || !comprovante.id || !modalComprovante || !previewComprovante) return;

  let registro = null;
  try {
    registro = await obterArquivoComprovante(comprovante.id);
  } catch (_) {
    registro = null;
  }

  if (!registro || !registro.blob) {
    window.alert('Não foi possível localizar o comprovante armazenado neste navegador.');
    return;
  }

  if (comprovanteUrlAtual) {
    URL.revokeObjectURL(comprovanteUrlAtual);
    comprovanteUrlAtual = null;
  }

  const url = URL.createObjectURL(registro.blob);
  comprovanteUrlAtual = url;

  const nome = registro.nome || comprovante.nome || 'comprovante';
  const tipo = String(registro.tipo || comprovante.tipo || '').toLowerCase();
  const tamanho = registro.tamanho || comprovante.tamanho || 0;

  previewComprovante.innerHTML = '';
  if (tipo === 'application/pdf' || /\.pdf$/i.test(nome)) {
    const frame = document.createElement('iframe');
    frame.src = url;
    frame.title = `Comprovante em PDF: ${nome}`;
    previewComprovante.appendChild(frame);
  } else if (tipo.startsWith('image/') || /\.(png|jpe?g)$/i.test(nome)) {
    const imagem = document.createElement('img');
    imagem.src = url;
    imagem.alt = `Comprovante de pagamento: ${nome}`;
    previewComprovante.appendChild(imagem);
  } else {
    const aviso = document.createElement('p');
    aviso.className = 'spr-fin-preview-fallback';
    aviso.textContent = 'Pré-visualização indisponível para este tipo de arquivo. Use o botão "Baixar comprovante".';
    previewComprovante.appendChild(aviso);
  }

  if (comprovanteMeta) {
    comprovanteMeta.textContent = `${nome} · ${formatarTamanhoArquivo(tamanho)}`;
  }
  if (btnBaixarComprovante) {
    btnBaixarComprovante.setAttribute('href', url);
    btnBaixarComprovante.setAttribute('download', nome);
  }

  modalComprovante.classList.remove('spr-hidden');
  if (btnFecharComprovante) btnFecharComprovante.focus();
}

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  // --- Sair (único botão, no topo) ---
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
  if (btnFecharMenu) btnFecharMenu.addEventListener('click', fecharMenu);

  // --- Navegação ---
  menuItens.forEach((item) => {
    item.addEventListener('click', () => {
      const tela = item.getAttribute('data-tela');
      if (tela === 'financeiro') {
        fecharMenu();
        return;
      }
      const rota = ROTAS_MENU[tela];
      if (rota) window.location.href = rota;
    });
  });

  // --- Formulário ---
  if (formFinanceiro) formFinanceiro.addEventListener('submit', salvarPagamento);
  if (btnCancelar) {
    btnCancelar.addEventListener('click', () => {
      resetarFormulario(true);
    });
  }

  if (selectAluno) {
    selectAluno.addEventListener('change', () => {
      atualizarInfoAluno(true);
    });
  }

  if (inputArquivo) {
    inputArquivo.addEventListener('change', () => {
      const arquivo = inputArquivo.files ? inputArquivo.files[0] : null;
      if (arquivo) {
        if (arquivo.size > TAMANHO_MAX_COMPROVANTE) {
          inputArquivo.value = '';
          mostrarErro('O comprovante deve ter no máximo 5 MB.', inputArquivo);
          atualizarArquivoSelecionado();
          return;
        }
        if (!tipoComprovantePermitido(arquivo)) {
          inputArquivo.value = '';
          mostrarErro('Envie o comprovante em PDF, PNG ou JPG.', inputArquivo);
          atualizarArquivoSelecionado();
          return;
        }
        definirMensagem(null, '');
        if (checkRemoverComprovante) checkRemoverComprovante.checked = false;
      }
      atualizarArquivoSelecionado();
    });
  }

  if (btnArquivoLimpar) {
    btnArquivoLimpar.addEventListener('click', () => {
      if (inputArquivo) inputArquivo.value = '';
      atualizarArquivoSelecionado();
    });
  }

  // --- Modal de comprovante ---
  if (btnFecharComprovante) btnFecharComprovante.addEventListener('click', fecharModalComprovante);
  if (btnFecharComprovante2) btnFecharComprovante2.addEventListener('click', fecharModalComprovante);
  if (modalComprovante) {
    modalComprovante.addEventListener('click', (evento) => {
      if (evento.target === modalComprovante) fecharModalComprovante();
    });
  }

  // --- Seletor de mês de referência ---
  if (btnCompetenciaGatilho) btnCompetenciaGatilho.addEventListener('click', abrirSeletorMes);
  if (btnFecharSeletorMes) btnFecharSeletorMes.addEventListener('click', fecharSeletorMes);
  if (btnMesAnoAntes) btnMesAnoAntes.addEventListener('click', () => { anoSeletorMes--; renderizarGradeMeses(); });
  if (btnMesAnoDepois) btnMesAnoDepois.addEventListener('click', () => { anoSeletorMes++; renderizarGradeMeses(); });
  if (btnMesAtual) {
    btnMesAtual.addEventListener('click', () => {
      if (inputCompetencia) inputCompetencia.value = competenciaAtual();
      atualizarGatilhoCompetencia();
      fecharSeletorMes();
    });
  }
  if (modalSeletorMes) {
    modalSeletorMes.addEventListener('click', (evento) => {
      if (evento.target === modalSeletorMes) fecharSeletorMes();
    });
  }

  document.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape') return;
    if (modalComprovante && !modalComprovante.classList.contains('spr-hidden')) {
      fecharModalComprovante();
    }
    if (modalSeletorMes && !modalSeletorMes.classList.contains('spr-hidden')) {
      fecharSeletorMes();
    }
    if (sidebar && sidebar.classList.contains('spr-prof-dashboard__sidebar--aberto')) {
      fecharMenu();
    }
  });

  // --- Inicializa ---
  const usuario = obterUsuarioLogado();
  if (!usuario) {
    window.location.href = 'auth.html';
    return;
  }

  usuarioAtual = usuario;
  renderCabecalho(usuario);
  renderizarTudo();
  resetarFormulario(true);

  // Mantém selects, listas e histórico coerentes se outra aba alterar
  // matrículas/alunos/pagamentos ou ao voltar do cache do navegador (bfcache).
  const atualizarEmSegundoPlano = () => {
    if (!usuarioAtual) return;
    renderizarTudo();
    if (editandoId && !obterPagamentosDoProfessor(usuarioAtual).some((p) => p && p.id === editandoId)) {
      resetarFormulario(true);
    }
  };
  const chaves = [ALUNOS_KEY, VINCULOS_KEY, PAGAMENTOS_KEY];
  window.addEventListener('storage', (evento) => {
    if (!evento.key || chaves.includes(evento.key)) atualizarEmSegundoPlano();
  });
  window.addEventListener('pageshow', (evento) => {
    if (evento.persisted) atualizarEmSegundoPlano();
  });
});
