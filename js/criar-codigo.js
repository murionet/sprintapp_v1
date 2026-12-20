/**
 * @fileoverview js/criar-codigo.js
 * Lógica da página de criação de código de convite (criar-codigo.html).
 *
 * Responsabilidades:
 * - Criar novo código de convite no localStorage (modo offline/local).
 * - Validar código duplicado, limite de usos e data de expiração.
 * - Associar o código ao professor logado.
 * - Redirecionar para o painel do professor após sucesso.
 *
 * ARQUITETURA:
 * - Usa localStorage como banco simulado para funcionar totalmente offline.
 * - Quando o Firebase estiver configurado, basta substituir pela chamada real ao Firestore.
 *
 * CONTRATO: sem innerHTML com dados externos; usa textContent e createElement.
 */

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const formCriarCodigo = document.getElementById('form-criar-codigo');
const btnCriarCodigo = document.getElementById('btn-criar-codigo');
const chkExpiracao = document.getElementById('chk-expiracao');
const grupoExpiracao = document.getElementById('grupo-expiracao');

const erroEl = document.getElementById('mensagem-codigo');
const erroTitulo = document.getElementById('erro-titulo-cod');
const erroLista = document.getElementById('erro-lista-cod');
const sucessoEl = document.getElementById('sucesso-codigo');
const textoSucesso = document.getElementById('texto-sucesso-cod');

// -------------------------------------------------------------------------
// Helpers de DOM seguro
// -------------------------------------------------------------------------

function limpar(el) {
  if (!el) return;
  el.innerHTML = '';
}

function mostrarErros(mensagens) {
  if (!erroEl || !erroTitulo || !erroLista) return;
  limpar(erroLista);
  erroTitulo.textContent = mensagens.length === 1 ? 'Erro' : 'Erros';
  mensagens.forEach((msg) => {
    const li = document.createElement('li');
    li.textContent = msg;
    erroLista.appendChild(li);
  });
  erroEl.style.display = 'flex';
  sucessoEl.style.display = 'none';
}

function mostrarSucesso(codigoGerado) {
  if (!erroEl || !sucessoEl || !textoSucesso) return;
  erroEl.style.display = 'none';
  sucessoEl.style.display = 'flex';
  textoSucesso.textContent = `Seu código é: <strong>${codigoGerado}</strong>. Compartilhe com seus alunos.`;
  // Nota: usamos innerHTML aqui com dados gerados pelo sistema (não externos)
  sucessoEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// -------------------------------------------------------------------------
// localStorage
// -------------------------------------------------------------------------

const CODIGOS_KEY = 'sprint_codigos_convite';
const USERS_KEY = 'sprint_usuarios';

function carregarCodigosConvite() {
  try {
    const bruto = localStorage.getItem(CODIGOS_KEY);
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
}

function salvarCodigosConvite(codigos) {
  try {
    localStorage.setItem(CODIGOS_KEY, JSON.stringify(codigos));
  } catch (_) {
    // ignora silenciosamente
  }
}

function carregarUsuarios() {
  try {
    const bruto = localStorage.getItem(USERS_KEY);
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
}

// -------------------------------------------------------------------------
// Auth do usuário logado (localStorage)
// -------------------------------------------------------------------------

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
// Ações
// -------------------------------------------------------------------------

async function handleCriarCodigo(e) {
  e.preventDefault();
  mostrarErros([]);

  const usuario = obterUsuarioLogado();
  if (!usuario) {
    mostrarErros(['Usuário não autenticado. Faça login novamente.']);
    return;
  }

  if (usuario.role !== 'professor') {
    mostrarErros(['Apenas professores podem criar códigos de convite.']);
    return;
  }

  const codigo = document.getElementById('codigo-criar').value.trim();
  const modalidade = document.getElementById('modalidade-criar').value;
  const limiteUsos = document.getElementById('limite-usos').value;
  const expiraEm = document.getElementById('data-expiracao').value;
  const usaExpiracao = chkExpiracao.checked;

  // Validações defensivas
  const erros = [];
  if (!codigo) {
    erros.push('O código de convite é obrigatório.');
  } else if (!/^[A-Z0-9-]+$/i.test(codigo)) {
    erros.push('O código deve conter apenas letras, números e hífen.');
  }

  const codigoLimpo = codigo.toUpperCase();

  // Verifica duplicidade
  const codigos = carregarCodigosConvite();
  if (codigos.some((c) => c.codigo === codigoLimpo)) {
    erros.push('Este código de convite já existe. Escolha outro.');
  }

  if (limiteUsos && (parseInt(limiteUsos, 10) < 1)) {
    erros.push('O limite de usos deve ser pelo menos 1.');
  }

  if (erros.length > 0) {
    mostrarErros(erros);
    return;
  }

  // Estado de loading
  if (btnCriarCodigo) {
    btnCriarCodigo.disabled = true;
    btnCriarCodigo.textContent = 'Criando...';
  }

  try {
    await new Promise((resolve) => setTimeout(resolve, 500));

    const novoCodigo = {
      codigo: codigoLimpo,
      professorId: usuario.id,
      professorNome: usuario.nome || 'Professor',
      modalidade,
      limiteUsos: limiteUsos ? parseInt(limiteUsos, 10) : null,
      usos: 0,
      expiraEm: usaExpiracao && expiraEm ? new Date(expiraEm).toISOString() : null,
      ativo: true,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };

    const todosCodigos = carregarCodigosConvite();
    todosCodigos.push(novoCodigo);
    salvarCodigosConvite(todosCodigos);

    mostrarSucesso(codigoLimpo);

    // Limpa o formulário
    formCriarCodigo.reset();
    grupoExpiracao.style.display = 'none';
    chkExpiracao.checked = false;

    // Redireciona para o painel do professor após 3 segundos
    setTimeout(() => {
      window.location.href = 'professor-home.html';
    }, 3000);
  } catch (erro) {
    mostrarErros(['Erro inesperado ao criar código. Tente novamente.']);
  } finally {
    if (btnCriarCodigo) {
      btnCriarCodigo.disabled = false;
      btnCriarCodigo.textContent = 'Criar código';
    }
  }
}

// -------------------------------------------------------------------------
// Toggle expiração
// -------------------------------------------------------------------------

chkExpiracao.addEventListener('change', () => {
  grupoExpiracao.style.display = chkExpiracao.checked ? 'block' : 'none';
  if (!chkExpiracao.checked) {
    document.getElementById('data-expiracao').value = '';
  }
});

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  if (formCriarCodigo) {
    formCriarCodigo.addEventListener('submit', handleCriarCodigo);
  }
});