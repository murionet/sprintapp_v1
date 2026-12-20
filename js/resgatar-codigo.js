/**
 * @fileoverview js/resgatar-codigo.js
 * Lógica da página de resgate de código de convite (resgatar-codigo.html).
 *
 * Responsabilidades:
 * - Validar código de convite no localStorage.
 * - Criar vínculo aluno-professor-modalidade no localStorage.
 * - Redirecionar para o painel do aluno após sucesso.
 *
 * ARQUITETURA:
 * - Usa localStorage como banco simulado para funcionar totalmente offline.
 * - Quando o Firebase estiver configurado, basta substituir pela chamada real ao Firestore.
 */

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const formResgatar = document.getElementById('form-resgatar');
const btnResgatar = document.getElementById('btn-resgatar');
const inputCodigo = document.getElementById('codigo-resgatar');
const helperCodigo = document.getElementById('helper-codigo');

const erroEl = document.getElementById('mensagem-resgatar');
const erroTitulo = document.getElementById('erro-titulo-resg');
const erroLista = document.getElementById('erro-lista-resg');
const sucessoEl = document.getElementById('sucesso-resgatar');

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

function mostrarSucesso() {
  if (!erroEl || !sucessoEl) return;
  erroEl.style.display = 'none';
  sucessoEl.style.display = 'flex';
}

// -------------------------------------------------------------------------
// localStorage
// -------------------------------------------------------------------------

const USERS_KEY = 'sprint_usuarios';
const VINCULOS_KEY = 'sprint_vinculos';
const CODIGOS_KEY = 'sprint_codigos_convite';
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

function salvarVinculos(vinculos) {
  try {
    localStorage.setItem(VINCULOS_KEY, JSON.stringify(vinculos));
  } catch (_) {
    // ignora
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
  } catch (_) {
    // ignora
  }
}

function carregarCodigosConvite() {
  try {
    const bruto = localStorage.getItem(CODIGOS_KEY);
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

async function handleResgatar(e) {
  e.preventDefault();
  mostrarErros([]);

  const codigo = inputCodigo.value.trim();
  if (!codigo) {
    mostrarErros(['Informe um código de convite.']);
    return;
  }

  const usuario = obterUsuarioLogado();
  if (!usuario) {
    mostrarErros(['Usuário não autenticado. Faça login novamente.']);
    return;
  }

  if (usuario.role !== 'aluno') {
    mostrarErros(['Apenas alunos podem resgatar códigos de convite.']);
    return;
  }

  // Valida o código
  const codigos = carregarCodigosConvite();
  const codigoLimpo = codigo.toUpperCase();
  const codigoEncontrado = codigos.find((c) => c.codigo === codigoLimpo && c.ativo);

  if (!codigoEncontrado) {
    mostrarErros(['Código de convite inválido ou inativo.']);
    inputCodigo.classList.add('spr-input--erro');
    inputCodigo.classList.remove('spr-input--sucesso');
    helperCodigo.textContent = 'Código não encontrado ou expirado.';
    return;
  }

  // Verifica se já existe vínculo duplicado
  const vinculos = carregarVinculos();
  const vinculoId = `${usuario.id}-${codigoEncontrado.professorId}-${codigoEncontrado.modalidade}`;
  const jaVinculado = vinculos.some(
    (v) => v.id === vinculoId && v.ativo
  );

  if (jaVinculado) {
    mostrarErros(['Você já está vinculado a este professor nesta modalidade.']);
    return;
  }

  // Estado de loading
  if (btnResgatar) {
    btnResgatar.disabled = true;
    btnResgatar.textContent = 'Resgatando...';
  }

  try {
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Cria o vínculo
    vinculos.push({
      id: vinculoId,
      alunoId: usuario.id,
      professorId: codigoEncontrado.professorId,
      modalidade: codigoEncontrado.modalidade,
      codigoConvite: codigoLimpo,
      ativo: true,
      criadoEm: new Date().toISOString(),
    });
    salvarVinculos(vinculos);

    // Registra o aluno em sprint_alunos para o professor ver dados completos
    // no dashboard "Meus alunos vinculados".
    const alunos = carregarAlunos();
    const alunoJaExiste = alunos.some((a) => a.id === usuario.id);
    if (!alunoJaExiste) {
      alunos.push({
        id: usuario.id,
        nome: usuario.nome || 'Aluno',
        email: usuario.email || '',
        telefone: '',
        sexo: '',
        nomeSocial: null,
        aulasSemana: 1,
        vencimento: 1,
        professorId: codigoEncontrado.professorId,
        criadoEm: new Date().toISOString(),
        ativo: true,
      });
      salvarAlunos(alunos);
    }

    // Atualiza o usuário com o código usado
    const usuarios = carregarUsuarios();
    const idx = usuarios.findIndex((u) => u.id === usuario.id);
    if (idx !== -1) {
      usuarios[idx].codigoConviteUsado = codigoLimpo;
      salvarUsuarios(usuarios);
      // Atualiza o localStorage do usuário logado
      localStorage.setItem('sprint_usuario_dev', JSON.stringify(usuarios[idx]));
    }

    // Limpa o código usado (opcional: manter para auditoria)
    inputCodigo.classList.add('spr-input--sucesso');
    inputCodigo.classList.remove('spr-input--erro');
    helperCodigo.textContent = 'Código válido!';

    mostrarSucesso();

    // Redireciona para o painel do aluno após 2 segundos
    setTimeout(() => {
      window.location.href = 'aluno-home.html';
    }, 2000);
  } catch (erro) {
    mostrarErros(['Erro inesperado ao resgatar código. Tente novamente.']);
  } finally {
    if (btnResgatar) {
      btnResgatar.disabled = false;
      btnResgatar.textContent = 'Resgatar código';
    }
  }
}

// -------------------------------------------------------------------------
// Validação em tempo real do código
// -------------------------------------------------------------------------

inputCodigo.addEventListener('input', () => {
  const codigo = inputCodigo.value.trim();
  if (!codigo) {
    inputCodigo.classList.remove('spr-input--erro', 'spr-input--sucesso');
    helperCodigo.textContent = '';
    mostrarErros([]);
    return;
  }
  const codigoLimpo = codigo.toUpperCase();
  const codigos = carregarCodigosConvite();
  const encontrado = codigos.find((c) => c.codigo === codigoLimpo && c.ativo);
  if (encontrado) {
    inputCodigo.classList.add('spr-input--sucesso');
    inputCodigo.classList.remove('spr-input--erro');
    helperCodigo.textContent = `Código válido (${encontrado.modalidade})`;
    helperCodigo.style.color = 'var(--spr-color-success)';
    mostrarErros([]);
  } else {
    inputCodigo.classList.remove('spr-input--sucesso');
    inputCodigo.classList.add('spr-input--erro');
    helperCodigo.textContent = 'Código não encontrado.';
    helperCodigo.style.color = 'var(--spr-color-error)';
  }
});

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  if (formResgatar) {
    formResgatar.addEventListener('submit', handleResgatar);
  }
});