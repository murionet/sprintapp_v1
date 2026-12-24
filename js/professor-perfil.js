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

// Refatoração "Meu Perfil": avatar/resumo/foto/segurança
const fotoInicials = document.getElementById('perfil-foto-iniciais');
const perfilResumoNome = document.getElementById('perfil-resumo-nome');
const perfilResumoCargo = document.getElementById('perfil-resumo-cargo');
const btnRemoverFoto = document.getElementById('btn-remover-foto');
const btnAlterarSenha = document.getElementById('btn-alterar-senha');
const msgSenha = document.getElementById('msg-senha');

// -------------------------------------------------------------------------
// localStorage
// -------------------------------------------------------------------------

const USERS_KEY = 'sprint_usuarios';

function carregarUsuarios() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); } catch (_) { return []; }
}
/**
 * Salva os usuários no localStorage sem falhar em silêncio.
 * Espelha o contrato de salvarPlanos (professor-planos.js): faz leitura de
 * volta para confirmar que os dados persistiram (proteção contra storage
 * "mudo", quota cheia e modo privado).
 * @param {Array} usuarios
 * @returns {{ok: boolean, erro?: string}}
 */
function salvarUsuarios(usuarios) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(usuarios));
  } catch (erro) {
    const quota = erro && (erro.name === 'QuotaExceededError' || erro.name === 'NS_ERROR_DOM_QUOTA_REACHED' || erro.code === 22);
    const motivo = quota
      ? 'o armazenamento do navegador está cheio'
      : (erro && erro.message) || 'motivo desconhecido';
    return { ok: false, erro: `Não foi possível salvar o perfil: ${motivo}.` };
  }

  // Leitura de volta (defesa em profundidade): confirma que o dado persistiu
  try {
    const confirmacao = JSON.parse(localStorage.getItem(USERS_KEY) || 'null');
    if (!Array.isArray(confirmacao) || confirmacao.length !== usuarios.length) {
      return { ok: false, erro: 'Não foi possível salvar o perfil: o navegador não confirmou a gravação (armazenamento bloqueado ou modo privado?).' };
    }
  } catch (_) {
    return { ok: false, erro: 'Não foi possível salvar o perfil: a gravação não pôde ser verificada neste navegador.' };
  }

  return { ok: true };
}

/**
 * Extrai as iniciais de um nome (máx. 2 letras, maiúsculas).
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

  // --- Identidade do professor logado (sidebar + resumo) ---
  const genero = String(usuario.genero || usuario.sexo || '').toLowerCase();
  const feminino = genero === 'feminino' || genero === 'f';
  const masculino = genero === 'masculino' || genero === 'm';
  const cargo = feminino ? 'Prof.ª' : masculino ? 'Prof.' : 'Docente';
  const modalidade = capitalizar(usuario.modalidade || 'Inglês');
  const perfilProf = `${cargo} de ${modalidade}`;

  const sidebarNome = document.getElementById('sidebar-nome-perfil');
  const sidebarRole = document.getElementById('sidebar-role-perfil');
  if (sidebarNome) sidebarNome.textContent = usuario.nome || 'Docente';
  if (sidebarRole) sidebarRole.textContent = perfilProf;
  if (perfilResumoCargo) perfilResumoCargo.textContent = perfilProf;

  // --- Estado do formulário e da foto ---
  let formularioPerfilSujo = false;
  let fotoPerfilAtual = usuario.foto || null;

  function nomeExibicaoPerfil() {
    const social = inputNomeSocial ? inputNomeSocial.value.trim() : '';
    const nome = inputNome ? inputNome.value.trim() : '';
    return social || nome || 'Docente';
  }

  /** Mostra a foto (se houver) ou as iniciais; sincroniza avatar, resumo e sidebar. */
  function atualizarAvatarPerfil() {
    const nome = nomeExibicaoPerfil();
    if (fotoInicials) fotoInicials.textContent = obterIniciais(nome);
    if (imgFoto) {
      if (fotoPerfilAtual) {
        imgFoto.src = fotoPerfilAtual;
        imgFoto.classList.remove('spr-hidden');
        if (fotoInicials) fotoInicials.classList.add('spr-hidden');
      } else {
        imgFoto.classList.add('spr-hidden');
        if (fotoInicials) fotoInicials.classList.remove('spr-hidden');
      }
    }
    if (perfilResumoNome) perfilResumoNome.textContent = nome;
    const avatarSidebar = document.getElementById('avatar-professor-perfil');
    if (avatarSidebar) avatarSidebar.textContent = obterIniciais(nome);
  }

  function atualizarVisibilidadeRemoverFoto() {
    if (btnRemoverFoto) btnRemoverFoto.classList.toggle('spr-hidden', !fotoPerfilAtual);
  }

  function habilitarSalvar() {
    if (btnPerfilSalvar) btnPerfilSalvar.disabled = false;
  }

  function desabilitarSalvar() {
    if (btnPerfilSalvar) btnPerfilSalvar.disabled = true;
  }

  /** (Re)carrega os campos a partir do usuário, volta a foto e desabilita o salvar. */
  function aplicarValoresUsuario() {
    if (inputNome) inputNome.value = usuario.nome || '';
    if (inputNomeSocial) inputNomeSocial.value = usuario.nomeSocial || '';
    if (inputEmail) inputEmail.value = usuario.email || '';
    if (inputCelular) inputCelular.value = usuario.telefone || '';
    if (inputVisivel) inputVisivel.checked = usuario.visivelParaAlunos !== false;
    fotoPerfilAtual = usuario.foto || null;
    atualizarAvatarPerfil();
    atualizarVisibilidadeRemoverFoto();
    formularioPerfilSujo = false;
    desabilitarSalvar();
  }

  // Estado inicial: campos preenchidos, "Salvar" desabilitado até haver mudanças
  aplicarValoresUsuario();

  // --- Atalhos de teclado (F13) ---
  if (formPerfil) {
    formPerfil.addEventListener('keydown', (e) => {
      // Não intercepta Enter em textarea, botão, select ou link (F4):
      // Enter em botão focado deve acionar o próprio botão, não submeter.
      const alvo = e.target.tagName;
      if (alvo === 'TEXTAREA' || alvo === 'BUTTON' || alvo === 'SELECT' || alvo === 'A') return;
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
  if (formPerfil) {
    formPerfil.addEventListener('input', () => {
      formularioPerfilSujo = true;
      habilitarSalvar();
    });
  }
  const btnCancelarPerfil = document.getElementById('btn-perfil-cancelar');
  if (btnCancelarPerfil) {
    btnCancelarPerfil.addEventListener('click', () => {
      if (!formularioPerfilSujo) return;
      const msg = btnCancelarPerfil.getAttribute('data-confirmar-cancelar') ||
        'As alterações não salvas serão perdidas. Deseja mesmo cancelar?';
      if (!confirm(msg)) return;
      // Reverte aos dados salvos (campos, foto e avatar) em vez de limpar
      aplicarValoresUsuario();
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

      // Foto (estado gerenciado por fotoPerfilAtual)
      usuarios[idx].foto = fotoPerfilAtual || null;

      const resultado = salvarUsuarios(usuarios);
      if (!resultado.ok) {
        // Nunca exibir sucesso quando a gravação falhou (F3)
        if (feedbackPerfilErro) {
          feedbackPerfilErroTexto.textContent = resultado.erro;
          feedbackPerfilErro.classList.remove('spr-hidden');
        } else {
          alert(resultado.erro);
        }
        if (btnPerfilSalvar) {
          btnPerfilSalvar.disabled = false;
          btnPerfilSalvar.textContent = 'Salvar Alterações';
          btnPerfilSalvar.classList.remove('spr-btn--carregando');
        }
        return;
      }

      // Atualiza o usuário logado no localStorage (protegido contra falha)
      const usuarioAtualizado = { ...usuarios[idx] };
      try {
        localStorage.setItem('sprint_usuario_dev', JSON.stringify(usuarioAtualizado));
      } catch (_) {
        // Falha ao atualizar a cópia "logada" não invalida o salvamento principal
      }

      // Mantém o objeto "usuario" em dia para o cancelar reverter ao último salvo
      usuario.nomeSocial = usuarios[idx].nomeSocial;
      usuario.email = usuarios[idx].email;
      usuario.telefone = usuarios[idx].telefone;
      usuario.visivelParaAlunos = usuarios[idx].visivelParaAlunos;
      usuario.foto = usuarios[idx].foto;

      formularioPerfilSujo = false;
      if (feedbackPerfilSucesso) {
        feedbackPerfilSucesso.classList.remove('spr-hidden');
        setTimeout(() => feedbackPerfilSucesso.classList.add('spr-hidden'), 4000);
      } else {
        alert('Perfil atualizado com sucesso!');
      }
      if (btnPerfilSalvar) {
        btnPerfilSalvar.textContent = 'Salvar Alterações';
        btnPerfilSalvar.classList.remove('spr-btn--carregando');
        desabilitarSalvar(); // sem mudanças pendentes
      }
    });
  }

  // --- Upload de foto ---
  if (inputFoto) {
    inputFoto.addEventListener('change', (e) => {
      const arquivo = e.target.files?.[0];
      if (!arquivo) return;
      if (!arquivo.type.startsWith('image/')) {
        alert('Selecione apenas arquivos de imagem.');
        return;
      }
      const leitor = new FileReader();
      leitor.onload = (evt) => {
        fotoPerfilAtual = evt.target.result;
        atualizarAvatarPerfil();
        atualizarVisibilidadeRemoverFoto();
        formularioPerfilSujo = true;
        habilitarSalvar();
      };
      leitor.readAsDataURL(arquivo);
    });
  }

  // --- Remover foto ---
  if (btnRemoverFoto) {
    btnRemoverFoto.addEventListener('click', () => {
      fotoPerfilAtual = null;
      if (inputFoto) inputFoto.value = '';
      atualizarAvatarPerfil();
      atualizarVisibilidadeRemoverFoto();
      formularioPerfilSujo = true;
      habilitarSalvar();
    });
  }

  // --- Iniciais do avatar acompanham o Nome Social digitado ---
  if (inputNomeSocial) {
    inputNomeSocial.addEventListener('input', () => atualizarAvatarPerfil());
  }

  // --- Alterar senha (mensagem discreta "em breve") ---
  if (btnAlterarSenha) {
    btnAlterarSenha.addEventListener('click', () => {
      if (!msgSenha) return;
      msgSenha.classList.remove('spr-hidden');
      setTimeout(() => msgSenha.classList.add('spr-hidden'), 4000);
    });
  }
});