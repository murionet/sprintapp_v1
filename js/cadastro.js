/**
 * @fileoverview js/cadastro.js
 * Lógica da página de cadastro (cadastro.html).
 *
 * Responsabilidades:
 * - Cadastrar novo usuário no localStorage (modo offline/local).
 * - Validar senha, confirmação de senha e código de convite opcional.
 * - Exibir mensagens de erro/sucesso na tela.
 * - Redirecionar para login após cadastro bem-sucedido.
 *
 * ARQUITETURA:
 * - Usa localStorage como banco simulado para funcionar totalmente offline.
 * - Dados são salvos em 'sprint_usuarios' (array de objetos).
 * - Quando o Firebase estiver configurado, basta substituir pela chamada real.
 *
 * CONTRATO: sem innerHTML com dados externos; usa textContent e createElement.
 */

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const formCadastro = document.getElementById('form-cadastro');
const btnCriarConta = document.getElementById('btn-criar-conta');
const btnValidarCodigo = document.getElementById('btn-validar-codigo-cad');

const erroEl = document.getElementById('erro-cadastro');
const erroTitulo = document.getElementById('erro-titulo-cad');
const erroLista = document.getElementById('erro-lista-cad');
const sucessoEl = document.getElementById('sucesso-cadastro');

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
  erroEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function mostrarSucesso() {
  if (!erroEl || !sucessoEl) return;
  erroEl.style.display = 'none';
  sucessoEl.style.display = 'flex';
  sucessoEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// -------------------------------------------------------------------------
// localStorage: usuários
// -------------------------------------------------------------------------

const USERS_KEY = 'sprint_usuarios';

/**
 * Carrega a lista de usuários cadastrados no localStorage.
 * @returns {Array}
 */
function carregarUsuarios() {
  try {
    const bruto = localStorage.getItem(USERS_KEY);
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
}

/**
 * Salva a lista de usuários no localStorage.
 * @param {Array} usuarios
 */
function salvarUsuarios(usuarios) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(usuarios));
  } catch (_) {
    // localStorage pode estar desabilitado; ignora silenciosamente
  }
}

/**
 * Verifica se um e-mail já está cadastrado.
 * @param {string} email
 * @returns {boolean}
 */
function emailExiste(email) {
  const usuarios = carregarUsuarios();
  return usuarios.some((u) => u.email.toLowerCase() === email.toLowerCase());
}

/**
 * Valida um código de convite no localStorage.
 * @param {string} codigo
 * @returns {{valido: boolean, professorId?: string, modalidade?: string}}
 */
function validarCodigoConviteLS(codigo) {
  if (!codigo) return { valido: false };
  const codigos = carregarCodigosConvite();
  const codigoLimpo = codigo.trim().toUpperCase();
  const codigoEncontrado = codigos.find((c) => c.codigo === codigoLimpo && c.ativo);
  if (!codigoEncontrado) return { valido: false };
  return {
    valido: true,
    professorId: codigoEncontrado.professorId,
    modalidade: codigoEncontrado.modalidade,
  };
}

/**
 * Carrega códigos de convite do localStorage.
 * @returns {Array}
 */
function carregarCodigosConvite() {
  try {
    const bruto = localStorage.getItem('sprint_codigos_convite');
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
}

/**
 * Salva códigos de convite no localStorage.
 * @param {Array} codigos
 */
function salvarCodigosConvite(codigos) {
  try {
    localStorage.setItem('sprint_codigos_convite', JSON.stringify(codigos));
  } catch (_) {
    // ignora silenciosamente
  }
}

// -------------------------------------------------------------------------
// Ações
// -------------------------------------------------------------------------

async function handleCadastro(e) {
  e.preventDefault();
  mostrarErros([]);

  const nome = document.getElementById('nome-cadastro').value.trim();
  const email = document.getElementById('email-cadastro').value.trim();
  const senha = document.getElementById('senha-cadastro').value;
  const confirmarSenha = document.getElementById('confirmar-senha-cadastro').value;
  const codigoConvite = document.getElementById('codigo-convite-cadastro').value.trim() || null;

  // Validações defensivas
  const erros = [];
  if (!nome) erros.push('O nome completo é obrigatório.');
  if (!email) erros.push('O e-mail é obrigatório.');
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) erros.push('O e-mail informado é inválido.');
  if (!senha) erros.push('A senha é obrigatória.');
  else if (senha.length < 6) erros.push('A senha deve ter pelo menos 6 caracteres.');
  if (senha !== confirmarSenha) erros.push('As senhas não coincidem.');
  if (emailExiste(email)) erros.push('Este e-mail já está cadastrado.');

  // Valida código de convite se informado
  let codigoValido = null;
  if (codigoConvite) {
    const validacao = validarCodigoConviteLS(codigoConvite);
    if (!validacao.valido) {
      erros.push('Código de convite inválido ou inativo.');
    } else {
      codigoValido = validacao;
    }
  }

  if (erros.length > 0) {
    mostrarErros(erros);
    return;
  }

  // Estado de loading no botão
  if (btnCriarConta) {
    btnCriarConta.disabled = true;
    btnCriarConta.textContent = 'Criando...';
  }

  try {
    // Simula pequeno atraso para UX
    await new Promise((resolve) => setTimeout(resolve, 600));

    const novoUsuario = {
      id: `user_${Date.now()}`,
      nome,
      email: email.toLowerCase(),
      senha, // Em produção, nunca salvar senha em texto claro; usar hash
      role: 'aluno',
      codigoConviteUsado: codigoConvite ? codigoConvite.trim().toUpperCase() : null,
      codigoConviteValido: codigoValido,
      criadoEm: new Date().toISOString(),
      ativo: true,
    };

    const usuarios = carregarUsuarios();
    usuarios.push(novoUsuario);
    salvarUsuarios(usuarios);

    // Se houver código de convite válido, criar vínculo aluno-professor
    if (codigoValido) {
      const vinculos = carregarVinculosLS();
      const vinculoId = `${novoUsuario.id}-${codigoValido.professorId}-${codigoValido.modalidade}`;
      if (!vinculos.some((v) => v.id === vinculoId)) {
        vinculos.push({
          id: vinculoId,
          alunoId: novoUsuario.id,
          professorId: codigoValido.professorId,
          modalidade: codigoValido.modalidade,
          codigoConvite: codigoConvite.trim().toUpperCase(),
          ativo: true,
          criadoEm: new Date().toISOString(),
        });
        salvarVinculosLS(vinculos);
      }

      // Também registra o aluno em sprint_alunos para o professor ver dados completos
      // (telefone, vencimento, etc.) no dashboard "Meus alunos vinculados".
      const alunos = carregarAlunosLS();
      const alunoJaExiste = alunos.some((a) => a.id === novoUsuario.id);
      if (!alunoJaExiste) {
        alunos.push({
          id: novoUsuario.id,
          nome: novoUsuario.nome,
          email: novoUsuario.email,
          telefone: '',
          sexo: '',
          nomeSocial: null,
          aulasSemana: 1,
          vencimento: 1,
          professorId: codigoValido.professorId,
          criadoEm: novoUsuario.criadoEm,
          ativo: true,
        });
        salvarAlunosLS(alunos);
      }
    }

    mostrarSucesso();

    // Redireciona para login após 2 segundos
    setTimeout(() => {
      window.location.href = 'auth.html';
    }, 2000);
  } catch (erro) {
    mostrarErros(['Erro inesperado ao criar conta. Tente novamente.']);
  } finally {
    if (btnCriarConta) {
      btnCriarConta.disabled = false;
      btnCriarConta.textContent = 'Criar conta';
    }
  }
}

// -------------------------------------------------------------------------
// Vínculos (localStorage)
// -------------------------------------------------------------------------

const VINCULOS_KEY = 'sprint_vinculos';

function carregarVinculosLS() {
  try {
    const bruto = localStorage.getItem(VINCULOS_KEY);
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
}

function salvarVinculosLS(vinculos) {
  try {
    localStorage.setItem(VINCULOS_KEY, JSON.stringify(vinculos));
  } catch (_) {
    // ignora
  }
}

const ALUNOS_KEY = 'sprint_alunos';

function carregarAlunosLS() {
  try {
    const bruto = localStorage.getItem(ALUNOS_KEY);
    return bruto ? JSON.parse(bruto) : [];
  } catch (_) {
    return [];
  }
}

function salvarAlunosLS(alunos) {
  try {
    localStorage.setItem(ALUNOS_KEY, JSON.stringify(alunos));
  } catch (_) {
    // ignora
  }
}

// -------------------------------------------------------------------------
// Validação de código de convite (botão Validar)
// -------------------------------------------------------------------------

async function handleValidarCodigo() {
  const codigo = document.getElementById('codigo-convite-cadastro').value.trim();
  if (!codigo) {
    mostrarErros(['Informe um código de convite.']);
    return;
  }

  const validacao = validarCodigoConviteLS(codigo);
  if (validacao.valido) {
    mostrarErros([]); // limpa erros
    // Pode mostrar um toast ou destacar o campo como válido
    const input = document.getElementById('codigo-convite-cadastro');
    input.classList.add('spr-input--sucesso');
    input.classList.remove('spr-input--erro');
  } else {
    mostrarErros(['Código de convite inválido ou inativo.']);
    const input = document.getElementById('codigo-convite-cadastro');
    input.classList.add('spr-input--erro');
    input.classList.remove('spr-input--sucesso');
  }
}

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  if (formCadastro) {
    formCadastro.addEventListener('submit', handleCadastro);
  }
  if (btnValidarCodigo) {
    btnValidarCodigo.addEventListener('click', handleValidarCodigo);
  }
});