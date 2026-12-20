/**
 * @fileoverview js/perfil.js
 * Lógica da página de perfil (perfil.html).
 *
 * Responsabilidades:
 * - Exibir dados do usuário logado (nome, email, role, avatar).
 * - Permitir edição de nome e URL do avatar via atualizarPerfil().
 * - Listar vínculos do aluno (professores/modalidades) via listarVinculosDoAluno().
 * - Logout.
 * - Estados loading, empty, error, sucesso tratados explicitamente.
 *
 * CONTRATO: serviços retornam { ok, data, error }.
 * Sem innerHTML com dados externos; usa textContent e createElement.
 */

// -------------------------------------------------------------------------
// Imports
// -------------------------------------------------------------------------
import { auth, db } from './config/firebase.js';

import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { signOut } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

import { buscarUsuarioPorId, atualizarPerfil } from './services/users.service.js';
import { listarVinculosDoAluno } from './services/vinculos.service.js';

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const btnSair = document.getElementById('btn-sair-perfil');
const mensagemEl = document.getElementById('perfil-mensagem');
const cabecalhoEl = document.getElementById('perfil-cabecalho');
const formEditar = document.getElementById('form-editar-perfil');
const inputNome = document.getElementById('input-nome');
const inputAvatar = document.getElementById('input-avatar');
const helperNome = document.getElementById('helper-nome');
const btnSalvar = document.getElementById('btn-salvar-perfil');

const secaoVinculos = document.getElementById('secao-vinculos');
const tituloVinculos = document.getElementById('vinculos-titulo');
const listaVinculos = document.getElementById('lista-vinculos');
const estadoVazioVinculos = document.getElementById('estado-vazio-vinculos');

// -------------------------------------------------------------------------
// Estado
// -------------------------------------------------------------------------

let usuarioAtual = null; // { uid, email, role, nome, avatarUrl, ... }

// -------------------------------------------------------------------------
// Helpers de DOM seguro
// -------------------------------------------------------------------------

function limpar(el) {
  if (!el) return;
  el.innerHTML = '';
}

function mostrarMensagem(texto, tipo = 'sucesso') {
  if (!mensagemEl) return;
  mensagemEl.textContent = texto;
  mensagemEl.className = `spr-perfil__mensagem spr-perfil__mensagem--${tipo}`;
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
// Renderizadores
// -------------------------------------------------------------------------

/**
 * Renderiza o cabeçalho do perfil com avatar, nome, email e role.
 * @param {object} usuario
 */
function renderCabecalho(usuario) {
  limpar(cabecalhoEl);

  // Avatar
  const avatarWrapper = document.createElement('div');
  avatarWrapper.className = 'spr-perfil__avatar-wrapper';

  const img = document.createElement('img');
  img.className = 'spr-perfil__avatar';
  img.src = usuario.avatarUrl || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(usuario.email || 'Usuário') + '&background=FF8000&color=0D0D0F';
  img.alt = 'Avatar do usuário';
  img.loading = 'lazy';

  const inputAvatarFile = document.createElement('input');
  inputAvatarFile.type = 'file';
  inputAvatarFile.accept = 'image/*';
  inputAvatarFile.className = 'spr-sr-only';
  inputAvatarFile.id = 'input-avatar-file';

  const btnAvatar = document.createElement('button');
  btnAvatar.className = 'spr-perfil__avatar-input';
  btnAvatar.setAttribute('aria-label', 'Alterar avatar');
  btnAvatar.title = 'Alterar avatar';
  btnAvatar.innerHTML = '📷';
  btnAvatar.addEventListener('click', () => inputAvatarFile.click());

  // Quando selecionar arquivo, simula preview (não faz upload real neste estágio)
  inputAvatarFile.addEventListener('change', (e) => {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    if (!arquivo.type.startsWith('image/')) {
      mostrarErro('Selecione apenas arquivos de imagem.');
      return;
    }
    const url = URL.createObjectURL(arquivo);
    img.src = url;
    inputAvatar.value = url; // pré-visualização local; upload real fica para futura Parte
    mostrarSucesso('Avatar atualizado localmente. Salve para persistir a URL.');
  });

  avatarWrapper.appendChild(img);
  avatarWrapper.appendChild(btnAvatar);
  avatarWrapper.appendChild(inputAvatarFile);

  // Dados
  const info = document.createElement('div');
  info.style.display = 'flex';
  info.style.flexDirection = 'column';
  info.style.gap = 'var(--spr-space-1)';

  const nome = document.createElement('h1');
  nome.className = 'spr-perfil__nome';
  nome.textContent = usuario.nome || 'Usuário';

  const email = document.createElement('p');
  email.className = 'spr-perfil__email';
  email.textContent = usuario.email || '';

  const roleBadge = document.createElement('span');
  roleBadge.className = `spr-perfil__role-badge spr-perfil__role-badge--${usuario.role}`;
  roleBadge.textContent = usuario.role === 'professor' ? 'Professor' : 'Aluno';

  info.appendChild(nome);
  info.appendChild(email);
  info.appendChild(roleBadge);

  cabecalhoEl.appendChild(avatarWrapper);
  cabecalhoEl.appendChild(info);
}

/**
 * Renderiza o formulário de edição com dados atuais.
 * @param {object} usuario
 */
function renderForm(usuario) {
  if (!formEditar || !inputNome || !inputAvatar) return;
  inputNome.value = usuario.nome || '';
  inputAvatar.value = usuario.avatarUrl || '';
  helperNome.textContent = '';
}

/**
 * Renderiza a lista de vínculos do aluno.
 * @param {Array} vinculos
 */
function renderVinculos(vinculos) {
  limpar(listaVinculos);

  if (!vinculos || vinculos.length === 0) {
    if (secaoVinculos) secaoVinculos.style.display = 'none';
    if (estadoVazioVinculos) estadoVazioVinculos.classList.remove('spr-hidden');
    return;
  }

  if (secaoVinculos) secaoVinculos.style.display = 'block';
  if (estadoVazioVinculos) estadoVazioVinculos.classList.add('spr-hidden');

  vinculos.forEach((v) => {
    const item = document.createElement('div');
    item.className = 'spr-perfil__vinculo-item';

    const info = document.createElement('div');
    info.className = 'spr-perfil__vinculo-info';

    const professor = document.createElement('h3');
    professor.className = 'spr-perfil__vinculo-professor';
    professor.textContent = v.professorNome || 'Professor';

    const modalidade = document.createElement('p');
    modalidade.className = 'spr-perfil__vinculo-modalidade';
    modalidade.textContent = v.modalidade === 'ingles' ? 'Inglês' : (v.modalidade || 'Modalidade');

    const status = document.createElement('span');
    status.className = 'spr-perfil__vinculo-ativo';
    status.textContent = v.ativo ? 'Ativo' : 'Inativo';

    info.appendChild(professor);
    info.appendChild(modalidade);

    item.appendChild(info);
    item.appendChild(status);

    listaVinculos.appendChild(item);
  });
}

// -------------------------------------------------------------------------
// Ações
// -------------------------------------------------------------------------

async function handleSalvarPerfil(e) {
  e.preventDefault();
  if (!usuarioAtual) return;

  const nome = inputNome.value.trim();
  const avatar = inputAvatar.value.trim() || null;

  // Validação simples
  if (nome.length === 0) {
    helperNome.textContent = 'O nome é obrigatório.';
    inputNome.classList.add('spr-input--erro');
    return;
  }
  inputNome.classList.remove('spr-input--erro');
  helperNome.textContent = '';

  // Valida URL do avatar se informado
  if (avatar) {
    try {
      new URL(avatar);
    } catch (_) {
      mostrarErro('URL do avatar inválida.');
      return;
    }
  }

  if (btnSalvar) {
    btnSalvar.disabled = true;
    btnSalvar.textContent = 'Salvando...';
  }

  try {
    const resultado = await atualizarPerfil(usuarioAtual.uid, { nome, avatarUrl: avatar });
    if (resultado.ok) {
      usuarioAtual.nome = nome;
      usuarioAtual.avatarUrl = avatar;
      renderCabecalho(usuarioAtual);
      mostrarSucesso('Perfil atualizado com sucesso.');
    } else {
      mostrarErro(resultado.error.mensagem || 'Erro ao atualizar perfil.');
    }
  } catch (erro) {
    mostrarErro(erro.message || 'Erro inesperado ao salvar.');
  } finally {
    if (btnSalvar) {
      btnSalvar.disabled = false;
      btnSalvar.textContent = 'Salvar alterações';
    }
  }
}

async function handleLogout() {
  try {
    await signOut(auth);
    window.location.href = 'auth.html';
  } catch (erro) {
    mostrarErro('Não foi possível sair. Tente novamente.');
  }
}

// -------------------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  if (btnSair) {
    btnSair.addEventListener('click', handleLogout);
  }
  if (formEditar) {
    formEditar.addEventListener('submit', handleSalvarPerfil);
  }

  onAuthStateChanged(auth, async (usuario) => {
    if (!usuario) {
      window.location.href = 'auth.html';
      return;
    }

    // Busca dados completos no Firestore
    const resultado = await buscarUsuarioPorId(usuario.uid);
    if (!resultado.ok) {
      mostrarErro(resultado.error.mensagem || 'Não foi possível carregar o perfil.');
      return;
    }

    usuarioAtual = resultado.data;
    renderCabecalho(usuarioAtual);
    renderForm(usuarioAtual);

    // Se for aluno, lista vínculos
    if (usuarioAtual.role === 'aluno') {
      const vinculosResultado = await listarVinculosDoAluno(usuarioAtual.uid);
      if (vinculosResultado.ok) {
        renderVinculos(vinculosResultado.data || []);
      } else {
        mostrarErro('Não foi carregar seus vínculos.');
      }
    } else {
      // Professor: esconde seção de vínculos do aluno (futuro: lista alunos)
      if (secaoVinculos) secaoVinculos.style.display = 'none';
      if (estadoVazioVinculos) estadoVazioVinculos.classList.add('spr-hidden');
      if (tituloVinculos) tituloVinculos.textContent = 'Sua turma (em breve)';
    }
  });
});