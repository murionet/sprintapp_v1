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

  // --- Formulário salvar ---
  if (formPerfil) {
    formPerfil.addEventListener('submit', (e) => {
      e.preventDefault();

      const usuarios = carregarUsuarios();
      const idx = usuarios.findIndex((u) => u.uid === usuario.uid);
      if (idx === -1) {
        alert('Usuário não encontrado.');
        return;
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

      alert('Perfil atualizado com sucesso!');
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