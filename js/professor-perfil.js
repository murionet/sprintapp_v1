/**
 * @fileoverview js/professor-perfil.js
 * Lógica da página de perfil do professor (professor-perfil.html).
 *
 * Responsabilidades:
 * - Carregar dados do professor logado.
 * - Exibir nome (bloqueado), nome social opcional, foto, contato.
 * - Salvar alterações no localStorage.
 *
 * ARQUITETURA:
 * - localStorage como banco simulado.
 */

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const btnSair = document.getElementById('btn-sair-prof-perfil');
const btnAbrirMenu = document.getElementById('btn-abrir-menu-perfil');
const btnMenuSair = document.getElementById('btn-menu-sair-perfil');
const sidebar = document.getElementById('sidebar-prof-perfil');
const overlayMenu = document.getElementById('overlay-menu-perfil');

const formPerfil = document.getElementById('form-perfil-professor');
const inputNome = document.getElementById('perfil-nome');
const inputNomeSocial = document.getElementById('perfil-nome-social');
const inputEmail = document.getElementById('perfil-email');
const inputCelular = document.getElementById('perfil-celular');
const inputVisivel = document.getElementById('perfil-visivel-alunos');
const inputFoto = document.getElementById('perfil-foto-input');
const imgFoto = document.getElementById('perfil-foto-preview');
const btnPerfilSalvar = document.getElementById('btn-perfil-salvar');

// Feedback de salvamento (F1)
const feedbackPerfilSucesso = document.getElementById('feedback-perfil-sucesso');
const feedbackPerfilErro = document.getElementById('feedback-perfil-erro');
const feedbackPerfilErroTexto = document.getElementById('feedback-perfil-erro-texto');

// -------------------------------------------------------------------------
// localStorage
// -------------------------------------------------------------------------

const USERS_KEY = 'sprint_usuarios';

function carregarUsuarios() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); } catch (_) { return []; }
}
function salvarUsuarios(usuarios) {
  try { localStorage.setItem(USERS_KEY, JSON.stringify(usuarios)); } catch (_) { }
}
function obterUsuarioLogado() {
  try {
    if (localStorage.getItem('sprint_auth_dev') !== 'true') return null;
    return JSON.parse(localStorage.getItem('sprint_usuario_dev') || 'null');
  } catch (_) { return null; }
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
  if (btnMenuSair) {
    btnMenuSair.addEventListener('click', () => {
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
      else if (tela === 'planos') window.location.href = 'professor-planos.html';
      else if (tela === 'financeiro') window.location.href = 'professor-financeiro.html';
    });
  });

  // --- Carrega dados do professor ---
  const usuario = obterUsuarioLogado();
  if (!usuario) {
    window.location.href = 'auth.html';
    return;
  }

  // Preenche campos
  if (inputNome) inputNome.value = usuario.nome || '';
  if (inputNomeSocial) inputNomeSocial.value = usuario.nomeSocial || '';
  if (inputEmail) inputEmail.value = usuario.email || '';
  if (inputCelular) inputCelular.value = usuario.telefone || '';
  if (inputVisivel) inputVisivel.checked = usuario.visivelParaAlunos !== false;
  if (imgFoto && usuario.foto) imgFoto.src = usuario.foto;

  // --- Atalhos de teclado (F13) ---
  if (formPerfil) {
    formPerfil.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'Enter') {
        e.preventDefault();
        formPerfil.requestSubmit();
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        const btnCancelar = document.getElementById('btn-perfil-cancelar');
        if (btnCancelar) btnCancelar.focus();
      }
    });
  }

  // --- Estado sujo e confirmação de cancelar (F15) ---
  let formularioPerfilSujo = false;
  if (formPerfil) {
    formPerfil.addEventListener('input', () => { formularioPerfilSujo = true; });
    formPerfil.addEventListener('reset', () => { formularioPerfilSujo = false; });
  }
  const btnCancelarPerfil = document.getElementById('btn-perfil-cancelar');
  if (btnCancelarPerfil) {
    btnCancelarPerfil.addEventListener('click', () => {
      if (!formularioPerfilSujo) return;
      const msg = btnCancelarPerfil.getAttribute('data-confirmar-cancelar') ||
        'As alterações não salvas serão perdidas. Deseja mesmo cancelar?';
      if (!confirm(msg)) return;
      formularioPerfilSujo = false;
      formPerfil.reset();
    });
  }

  // --- Formulário salvar (F1: feedback visual) ---
  if (formPerfil) {
    formPerfil.addEventListener('submit', (e) => {
      e.preventDefault();

      if (feedbackPerfilSucesso) feedbackPerfilSucesso.classList.add('spr-hidden');
      if (feedbackPerfilErro) feedbackPerfilErro.classList.add('spr-hidden');

      const usuarios = carregarUsuarios();
      const idx = usuarios.findIndex((u) => u.uid === usuario.uid);
      if (idx === -1) {
        if (feedbackPerfilErro) {
          feedbackPerfilErroTexto.textContent = 'Usuário não encontrado.';
          feedbackPerfilErro.classList.remove('spr-hidden');
        } else {
          alert('Usuário não encontrado.');
        }
        return;
      }

      // Estado de carregamento no botão (F1)
      if (btnPerfilSalvar) {
        btnPerfilSalvar.disabled = true;
        btnPerfilSalvar.textContent = 'Salvando…';
        btnPerfilSalvar.classList.add('spr-btn--carregando');
      }

      // Atualiza dados (nome é imutável - não altera do storage)
      usuarios[idx].nomeSocial = inputNomeSocial.value.trim() || null;
      usuarios[idx].email = inputEmail.value.trim();
      usuarios[idx].telefone = inputCelular.value.trim();
      usuarios[idx].visivelParaAlunos = inputVisivel.checked;

      // Foto
      const fotoAtual = usuarios[idx].foto || '';
      usuarios[idx].foto = imgFoto.src || fotoAtual;

      salvarUsuarios(usuarios);

      // Atualiza o usuário logado no localStorage
      const usuarioAtualizado = { ...usuarios[idx] };
      localStorage.setItem('sprint_usuario_dev', JSON.stringify(usuarioAtualizado));

      formularioPerfilSujo = false;
      if (feedbackPerfilSucesso) {
        feedbackPerfilSucesso.classList.remove('spr-hidden');
        setTimeout(() => feedbackPerfilSucesso.classList.add('spr-hidden'), 4000);
      } else {
        alert('Perfil atualizado com sucesso!');
      }
      if (btnPerfilSalvar) {
        btnPerfilSalvar.disabled = false;
        btnPerfilSalvar.textContent = 'Salvar Alterações';
        btnPerfilSalvar.classList.remove('spr-btn--carregando');
      }
    });
  }

  // --- Upload de foto ---
  if (inputFoto && imgFoto) {
    inputFoto.addEventListener('change', (e) => {
      const arquivo = e.target.files?.[0];
      if (!arquivo) return;
      if (!arquivo.type.startsWith('image/')) {
        alert('Selecione apenas arquivos de imagem.');
        return;
      }
      const leitor = new FileReader();
      leitor.onload = (evt) => {
        imgFoto.src = evt.target.result;
      };
      leitor.readAsDataURL(arquivo);
    });
  }
});