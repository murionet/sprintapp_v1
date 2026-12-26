/**
 * @fileoverview js/professor-playlists.js
 * Lógica da página de Playlists do Professor (professor-playlists.html).
 *
 * Responsabilidades:
 * - Listar alunos cadastrados e as playlists do professor logado.
 * - Criar, editar e excluir playlists (sprint_playlists), cada uma vinculada
 *   a um aluno e com um ou mais vídeos do YouTube.
 * - Validar links do YouTube (watch, youtu.be, Shorts, embed, live) e
 *   mostrar pré-visualização do vídeo no formulário.
 * - Guardar, por vídeo, título, link e pergunta opcional (resposta aberta
 *   do aluno em etapa futura) e pré-visualizar a playlist em um modal com
 *   player embutido.
 *
 * ARQUITETURA:
 * - localStorage como banco simulado (chave sprint_playlists).
 * - Dados externos são escapados antes de entrar em templates HTML.
 */

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const btnSairTop = document.getElementById('btn-sair-top');
const btnAbrirMenu = document.getElementById('btn-abrir-menu');
const btnFecharMenu = document.getElementById('btn-fechar-menu');
const sidebar = document.getElementById('sidebar-prof');
const overlayMenu = document.getElementById('overlay-menu');

const avatarProfessor = document.getElementById('avatar-professor');
const sidebarNome = document.getElementById('sidebar-nome');
const sidebarRole = document.getElementById('sidebar-role');
const menuItens = document.querySelectorAll('.spr-prof-dashboard__menu-item');

// Formulário da playlist
const formPlaylist = document.getElementById('form-playlist');
const formTitulo = document.getElementById('play-form-titulo');
const formDesc = document.getElementById('play-form-desc');
const selectAluno = document.getElementById('play-aluno');
const inputNome = document.getElementById('play-nome');
const videosContainer = document.getElementById('play-videos');
const videosVazio = document.getElementById('play-videos-vazio');
const btnAddVideo = document.getElementById('btn-play-add-video');
const formErro = document.getElementById('play-form-erro');
const formSucesso = document.getElementById('play-form-sucesso');
const btnCancelar = document.getElementById('btn-play-cancelar');
const btnSalvar = document.getElementById('btn-play-salvar');

// Alunos e playlists
const alunosLista = document.getElementById('play-alunos-lista');
const alunosVazio = document.getElementById('play-alunos-vazio');
const alunosContagem = document.getElementById('play-alunos-contagem');
const listaPlaylists = document.getElementById('play-lista');
const listaVazio = document.getElementById('play-lista-vazio');
const listaContagem = document.getElementById('play-lista-contagem');

// Modal de visualização
const modalPlaylist = document.getElementById('modal-playlist');
const modalPlaylistTitulo = document.getElementById('modal-playlist-titulo');
const modalPlaylistMeta = document.getElementById('modal-playlist-meta');
const playlistPlayer = document.getElementById('playlist-player');
const playlistVideoAtual = document.getElementById('playlist-video-atual');
const playlistModalVideos = document.getElementById('playlist-modal-videos');
const btnFecharModalPlaylist = document.getElementById('btn-fechar-modal-playlist');
const btnModalPlaylistFechar = document.getElementById('btn-modal-playlist-fechar');
const btnModalPlaylistEditar = document.getElementById('btn-modal-playlist-editar');

// -------------------------------------------------------------------------
// Constantes e estado
// -------------------------------------------------------------------------

const ALUNOS_KEY = 'sprint_alunos';
const VINCULOS_KEY = 'sprint_vinculos';
const PLAYLISTS_KEY = 'sprint_playlists';

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

const ICONE_VIDEO_FALLBACK = `
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polygon points="9 7 17 12 9 17 9 7"></polygon>
  </svg>`;

const ICONE_PLAYLIST = `
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
    <line x1="8" y1="21" x2="8" y2="14"></line>
    <line x1="16" y1="21" x2="16" y2="14"></line>
    <line x1="12" y1="17" x2="12" y2="17"></line>
  </svg>`;

const ICONE_ALUNO_PEQUENO = `
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
    <circle cx="12" cy="7" r="4"></circle>
  </svg>`;

let usuarioAtual = null;
let alunosDisponiveis = [];
let editandoId = null;
let salvando = false;
let contadorLinhas = 0;

// Estado do modal de visualização
let playlistModal = null;
let videosModalAtuais = [];
let indiceVideoModal = 0;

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

function carregarVinculos() {
  return lerLista(VINCULOS_KEY);
}

function carregarPlaylists() {
  return lerLista(PLAYLISTS_KEY);
}

function salvarPlaylists(playlists) {
  salvarLista(PLAYLISTS_KEY, playlists);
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

function rotuloContagem(total, singular, plural) {
  return total === 1 ? `1 ${singular}` : `${total} ${plural}`;
}

function gerarId(prefixo) {
  return `${prefixo}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// -------------------------------------------------------------------------
// YouTube e dados derivados
// -------------------------------------------------------------------------

/**
 * Extrai o ID de 11 caracteres de links de vídeo do YouTube.
 * Aceita youtube.com/watch?v=ID, youtu.be/ID, /shorts/ID, /embed/ID,
 * /live/ID, /v/ID (incluindo subdomínios como www, m e music).
 * Retorna null para qualquer outro domínio ou link sem vídeo.
 */
function extrairYoutubeId(valor) {
  let texto = String(valor || '').trim();
  if (!texto) return null;

  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(texto)) {
    texto = `https://${texto.replace(/^\/+/, '')}`;
  }

  let url;
  try {
    url = new URL(texto);
  } catch (_) {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');

  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0] || '';
    return YOUTUBE_ID_RE.test(id) ? id : null;
  }

  if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
    const v = url.searchParams.get('v');
    if (v) return YOUTUBE_ID_RE.test(v) ? v : null;

    const segmentos = url.pathname.split('/').filter(Boolean);
    const prefixos = ['embed', 'shorts', 'live', 'v'];
    if (segmentos.length >= 2 && prefixos.includes(segmentos[0].toLowerCase())) {
      const id = segmentos[1];
      return YOUTUBE_ID_RE.test(id) ? id : null;
    }
  }

  return null;
}

function linkCanonicoYoutube(youtubeId) {
  return `https://www.youtube.com/watch?v=${youtubeId}`;
}

function obterYoutubeIdVideo(video) {
  if (!video) return null;
  if (typeof video.youtubeId === 'string' && YOUTUBE_ID_RE.test(video.youtubeId)) {
    return video.youtubeId;
  }
  return extrairYoutubeId(video.link || video.url || '');
}

/**
 * Alunos visíveis no módulo de playlists: somente matrículas ativas
 * (vínculo ativo com o professor). Mantém compatibilidade com alunos
 * legados sem registro de vínculo, mas exclui quem teve o vínculo
 * desativado/excluído e alunos vinculados apenas a outro docente.
 */
function obterAlunosDisponiveis(usuario) {
  if (!usuario || !usuario.uid) return [];
  const alunos = carregarAlunos().filter((a) => a && a.id && a.ativo !== false);
  const vinculos = carregarVinculos();

  const idsVinculoAtivoProfessor = new Set();
  const idsVinculoProfessor = new Set();
  const idsComAlgumVinculo = new Set();
  vinculos.forEach((v) => {
    if (!v || !v.alunoId) return;
    idsComAlgumVinculo.add(v.alunoId);
    if (v.professorId === usuario.uid) {
      idsVinculoProfessor.add(v.alunoId);
      if (v.ativo) idsVinculoAtivoProfessor.add(v.alunoId);
    }
  });

  return alunos.filter((aluno) => {
    if (idsVinculoAtivoProfessor.has(aluno.id)) return true;
    if (idsVinculoProfessor.has(aluno.id)) return false;
    if (aluno.professorId === usuario.uid) return true;
    if (!aluno.professorId && !idsComAlgumVinculo.has(aluno.id)) return true;
    return false;
  });
}

function obterNomeAluno(alunoId) {
  const aluno = carregarAlunos().find((a) => a && a.id === alunoId);
  if (!aluno) return 'Aluno removido';
  return aluno.nomeSocial || aluno.nome || 'Aluno';
}

function obterPlaylistsDoProfessor(usuario) {
  const alunosPermitidos = new Set(obterAlunosDisponiveis(usuario).map((a) => a.id));
  return carregarPlaylists().filter((p) =>
    p &&
    p.professorId === usuario.uid &&
    p.ativo !== false &&
    alunosPermitidos.has(p.alunoId)
  );
}

function nomeDaPlaylist(playlist) {
  return String((playlist && (playlist.nome || playlist.titulo)) || 'Playlist sem título');
}

function videosDaPlaylist(playlist) {
  if (!playlist || !Array.isArray(playlist.videos)) return [];
  return playlist.videos.filter((v) => v && typeof v === 'object');
}

function perguntaDoVideo(video) {
  if (!video) return '';
  return String(video.pergunta || video.questao || '').trim();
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

function marcarInvalido(campo) {
  if (campo && typeof campo.setAttribute === 'function') {
    campo.setAttribute('aria-invalid', 'true');
  }
}

function limparInvalidos() {
  if (!formPlaylist) return;
  formPlaylist.querySelectorAll('[aria-invalid="true"]').forEach((campo) => {
    campo.removeAttribute('aria-invalid');
  });
}

function mostrarErro(texto, campo) {
  definirMensagem('erro', texto);
  if (campo && typeof campo.focus === 'function') {
    try {
      campo.focus({ preventScroll: false });
    } catch (_) {
      campo.focus();
    }
  }
  return false;
}

// -------------------------------------------------------------------------
// Vídeos no formulário
// -------------------------------------------------------------------------

function htmlThumb(youtubeId) {
  const imagem = youtubeId && YOUTUBE_ID_RE.test(youtubeId)
    ? `<img src="https://i.ytimg.com/vi/${youtubeId}/default.jpg" alt="" loading="lazy" />`
    : '';
  return `<span class="spr-play-thumb" aria-hidden="true">${ICONE_VIDEO_FALLBACK}${imagem}</span>`;
}

function ativarFallbackThumbs(raiz) {
  if (!raiz) return;
  raiz.querySelectorAll('.spr-play-thumb img').forEach((img) => {
    img.addEventListener('error', () => { img.remove(); }, { once: true });
  });
}

function atualizarPreviewLink(linha) {
  if (!linha) return;
  const inputLink = linha.querySelector('[data-campo="link"]');
  const preview = linha.querySelector('[data-preview-link]');
  if (!inputLink || !preview) return;

  preview.innerHTML = '';
  preview.classList.remove('spr-play-video-preview--ok', 'spr-play-video-preview--erro');

  const valor = inputLink.value.trim();
  if (!valor) {
    preview.textContent = 'Cole um link de vídeo do YouTube (watch, youtu.be ou Shorts).';
    return;
  }

  const youtubeId = extrairYoutubeId(valor);
  if (!youtubeId) {
    preview.textContent = 'Link inválido. Use um link de vídeo do YouTube.';
    preview.classList.add('spr-play-video-preview--erro');
    return;
  }

  const imagem = document.createElement('img');
  imagem.src = `https://i.ytimg.com/vi/${youtubeId}/default.jpg`;
  imagem.alt = '';
  imagem.loading = 'lazy';
  imagem.addEventListener('error', () => { imagem.remove(); }, { once: true });

  const texto = document.createElement('span');
  texto.textContent = `Link válido do YouTube · vídeo ${youtubeId}`;

  preview.appendChild(imagem);
  preview.appendChild(texto);
  preview.classList.add('spr-play-video-preview--ok');
}

function renumerarVideos() {
  if (!videosContainer) return;
  const linhas = Array.from(videosContainer.querySelectorAll('.spr-play-video-item'));

  linhas.forEach((linha, indice) => {
    const numero = linha.querySelector('[data-numero]');
    if (numero) numero.textContent = `Vídeo ${indice + 1}`;
    const remover = linha.querySelector('[data-acao="remover-video"]');
    if (remover) remover.setAttribute('aria-label', `Remover vídeo ${indice + 1}`);
  });

  if (videosVazio) videosVazio.classList.toggle('spr-hidden', linhas.length > 0);
}

function criarLinhaVideo(video) {
  const dados = video && typeof video === 'object' ? video : {};
  const numero = ++contadorLinhas;
  const sufixo = `video-${numero}`;
  const youtubeIdLegado = obterYoutubeIdVideo(dados);
  const linkInicial = dados.link || dados.url || (youtubeIdLegado ? linkCanonicoYoutube(youtubeIdLegado) : '');
  const perguntaInicial = perguntaDoVideo(dados);

  const linha = document.createElement('article');
  linha.className = 'spr-play-video-item';
  linha.dataset.videoId = dados.id ? String(dados.id) : '';
  linha.dataset.criadoEm = dados.criadoEm ? String(dados.criadoEm) : '';

  linha.innerHTML = `
    <div class="spr-play-video-item-topo">
      <span class="spr-play-video-num" data-numero></span>
      <button type="button" class="spr-play-video-remover" data-acao="remover-video">Remover</button>
    </div>
    <div class="spr-play-video-grid">
      <div class="spr-play-grupo">
        <label class="spr-play-label" for="play-video-titulo-${sufixo}">Título do vídeo *</label>
        <input
          type="text"
          id="play-video-titulo-${sufixo}"
          class="spr-prof-dashboard__modal-input"
          data-campo="titulo"
          maxlength="140"
          placeholder="Ex: Daily routine — listening"
          autocomplete="off"
          required
        />
      </div>
      <div class="spr-play-grupo">
        <label class="spr-play-label" for="play-video-link-${sufixo}">Link do vídeo no YouTube *</label>
        <input
          type="url"
          id="play-video-link-${sufixo}"
          class="spr-prof-dashboard__modal-input"
          data-campo="link"
          maxlength="500"
          placeholder="https://www.youtube.com/watch?v=..."
          autocomplete="off"
          inputmode="url"
          required
        />
        <p class="spr-play-video-preview" data-preview-link aria-live="polite"></p>
      </div>
      <div class="spr-play-grupo spr-play-grupo--full">
        <label class="spr-play-label" for="play-video-pergunta-${sufixo}">Pergunta sobre o vídeo (opcional)</label>
        <textarea
          id="play-video-pergunta-${sufixo}"
          class="spr-prof-dashboard__modal-textarea"
          data-campo="pergunta"
          rows="2"
          maxlength="500"
          placeholder="Ex: Qual foi a ideia principal do vídeo?"
        ></textarea>
        <p class="spr-play-ajuda">O aluno responderá por escrito. Deixe em branco se não houver pergunta.</p>
      </div>
    </div>
  `;

  const inputTitulo = linha.querySelector('[data-campo="titulo"]');
  const inputLink = linha.querySelector('[data-campo="link"]');
  const inputPergunta = linha.querySelector('[data-campo="pergunta"]');
  if (inputTitulo) inputTitulo.value = dados.titulo || dados.nome || '';
  if (inputLink) inputLink.value = linkInicial;
  if (inputPergunta) inputPergunta.value = perguntaInicial;

  if (inputLink) {
    inputLink.addEventListener('input', () => atualizarPreviewLink(linha));
  }

  const btnRemover = linha.querySelector('[data-acao="remover-video"]');
  if (btnRemover) {
    btnRemover.addEventListener('click', () => {
      linha.remove();
      renumerarVideos();
      definirMensagem(null, '');
    });
  }

  atualizarPreviewLink(linha);
  return linha;
}

function adicionarVideo(video) {
  if (!videosContainer) return null;
  const linha = criarLinhaVideo(video);
  videosContainer.appendChild(linha);
  renumerarVideos();
  return linha;
}

// -------------------------------------------------------------------------
// Renderizadores
// -------------------------------------------------------------------------

function renderizarSelectAlunos() {
  if (!selectAluno) return;
  const valorAnterior = selectAluno.value;
  selectAluno.innerHTML = '<option value="">Selecione o aluno</option>';

  alunosDisponiveis.forEach((aluno) => {
    const option = document.createElement('option');
    option.value = aluno.id;
    option.textContent = aluno.nomeSocial || aluno.nome || 'Aluno';
    selectAluno.appendChild(option);
  });

  if (valorAnterior && Array.from(selectAluno.options).some((o) => o.value === valorAnterior)) {
    selectAluno.value = valorAnterior;
  }
}

function renderizarAlunos(usuario) {
  if (!alunosLista) return;

  const total = alunosDisponiveis.length;
  if (alunosContagem) {
    alunosContagem.textContent = String(total);
    alunosContagem.setAttribute('aria-label', rotuloContagem(total, 'aluno', 'alunos'));
  }

  alunosLista.innerHTML = '';

  if (total === 0) {
    alunosLista.classList.add('spr-hidden');
    if (alunosVazio) alunosVazio.classList.remove('spr-hidden');
    return;
  }

  alunosLista.classList.remove('spr-hidden');
  if (alunosVazio) alunosVazio.classList.add('spr-hidden');

  const porAluno = new Map();
  obterPlaylistsDoProfessor(usuario).forEach((playlist) => {
    const videos = videosDaPlaylist(playlist);
    const perguntas = videos.filter((v) => perguntaDoVideo(v)).length;
    const atual = porAluno.get(playlist.alunoId) || { playlists: 0, videos: 0, perguntas: 0 };
    atual.playlists += 1;
    atual.videos += videos.length;
    atual.perguntas += perguntas;
    porAluno.set(playlist.alunoId, atual);
  });

  alunosDisponiveis.forEach((aluno) => {
    const nome = aluno.nomeSocial || aluno.nome || 'Aluno';
    const iniciais = obterIniciais(nome);
    const stats = porAluno.get(aluno.id) || { playlists: 0, videos: 0, perguntas: 0 };
    const temPlaylist = stats.playlists > 0;

    let meta = 'Nenhuma playlist';
    if (temPlaylist) {
      const partes = [
        rotuloContagem(stats.playlists, 'playlist', 'playlists'),
        rotuloContagem(stats.videos, 'vídeo', 'vídeos')
      ];
      if (stats.perguntas > 0) {
        partes.push(rotuloContagem(stats.perguntas, 'pergunta', 'perguntas'));
      }
      meta = partes.join(' · ');
    }

    const item = document.createElement('li');
    item.className = 'spr-play-aluno';
    item.innerHTML = `
      <span class="spr-play-avatar" aria-hidden="true">${escaparHtml(iniciais)}</span>
      <div class="spr-play-aluno-info">
        <h3 class="spr-play-aluno-nome">${escaparHtml(nome)}</h3>
        <p class="spr-play-aluno-meta">${escaparHtml(meta)}</p>
      </div>
      <span class="spr-play-status spr-play-status--${temPlaylist ? 'com' : 'sem'}">${temPlaylist ? 'Com playlist' : 'Sem playlist'}</span>
    `;
    alunosLista.appendChild(item);
  });
}

function renderizarPlaylists(usuario) {
  if (!listaPlaylists) return;

  const playlists = obterPlaylistsDoProfessor(usuario)
    .slice()
    .sort((a, b) => {
      const porAtualizacao = String(b.atualizadoEm || b.criadoEm || '').localeCompare(String(a.atualizadoEm || a.criadoEm || ''));
      if (porAtualizacao !== 0) return porAtualizacao;
      return String(b.criadoEm || '').localeCompare(String(a.criadoEm || ''));
    });

  const total = playlists.length;
  if (listaContagem) {
    listaContagem.textContent = String(total);
    listaContagem.setAttribute('aria-label', rotuloContagem(total, 'playlist', 'playlists'));
  }

  listaPlaylists.innerHTML = '';

  if (total === 0) {
    listaPlaylists.classList.add('spr-hidden');
    if (listaVazio) listaVazio.classList.remove('spr-hidden');
    return;
  }

  listaPlaylists.classList.remove('spr-hidden');
  if (listaVazio) listaVazio.classList.add('spr-hidden');

  const LIMITE_VIDEOS_CARD = 3;

  playlists.forEach((playlist) => {
    const nomePlaylist = nomeDaPlaylist(playlist);
    const nomeAluno = obterNomeAluno(playlist.alunoId);
    const iniciaisAluno = obterIniciais(nomeAluno);
    const videos = videosDaPlaylist(playlist);
    const visiveis = videos.slice(0, LIMITE_VIDEOS_CARD);
    const restantes = videos.length - visiveis.length;

    const videosHtml = visiveis.map((video) => {
      const youtubeId = obterYoutubeIdVideo(video);
      const titulo = String(video.titulo || video.nome || 'Vídeo sem título');
      const pergunta = perguntaDoVideo(video);
      return `
        <li class="spr-play-playlist-video">
          ${htmlThumb(youtubeId)}
          <div class="spr-play-playlist-video-info">
            <p class="spr-play-playlist-video-titulo">${escaparHtml(titulo)}</p>
            ${pergunta
              ? `<p class="spr-play-playlist-video-meta" title="${escaparHtml(pergunta)}">Pergunta: ${escaparHtml(pergunta)}</p>`
              : '<p class="spr-play-playlist-video-meta spr-play-playlist-video-meta--sem">Sem pergunta</p>'}
          </div>
        </li>
      `;
    }).join('');

    const corpoVideos = videos.length === 0
      ? '<p class="spr-play-playlist-videos-vazio">Nenhum vídeo adicionado nesta playlist.</p>'
      : `
        <ul class="spr-play-playlist-videos">${videosHtml}</ul>
        ${restantes > 0
          ? `<p class="spr-play-playlist-videos-mais">+ ${escaparHtml(rotuloContagem(restantes, 'vídeo', 'vídeos'))} nesta playlist</p>`
          : ''}
      `;

    const card = document.createElement('article');
    card.className = 'spr-play-playlist';
    card.dataset.playlistId = playlist.id || '';

    card.innerHTML = `
      <div class="spr-play-playlist-topo">
        <span class="spr-play-playlist-icone" aria-hidden="true">${ICONE_PLAYLIST}</span>
        <div class="spr-play-playlist-identidade">
          <h3 class="spr-play-playlist-titulo">${escaparHtml(nomePlaylist)}</h3>
          <p class="spr-play-playlist-aluno">
            ${ICONE_ALUNO_PEQUENO}
            <span>${escaparHtml(nomeAluno)}</span>
          </p>
        </div>
        <span class="spr-play-status spr-play-status--sem">${escaparHtml(rotuloContagem(videos.length, 'vídeo', 'vídeos'))}</span>
      </div>
      ${corpoVideos}
      <div class="spr-play-playlist-acoes">
        <button type="button" class="spr-prof-dashboard__aluno-btn spr-prof-dashboard__aluno-btn--secundario" data-acao="ver" aria-label="Ver vídeos da playlist ${escaparHtml(nomePlaylist)}">Ver vídeos</button>
        <button type="button" class="spr-prof-dashboard__aluno-btn spr-prof-dashboard__aluno-btn--secundario" data-acao="editar" aria-label="Editar playlist ${escaparHtml(nomePlaylist)}">Editar</button>
        <button type="button" class="spr-prof-dashboard__aluno-btn spr-prof-dashboard__aluno-btn--secundario spr-play-btn--perigo" data-acao="excluir" aria-label="Excluir playlist ${escaparHtml(nomePlaylist)}">Excluir</button>
      </div>
    `;

    ativarFallbackThumbs(card);

    const btnVer = card.querySelector('[data-acao="ver"]');
    if (btnVer) btnVer.addEventListener('click', () => abrirModalPlaylist(playlist.id));

    const btnEditar = card.querySelector('[data-acao="editar"]');
    if (btnEditar) btnEditar.addEventListener('click', () => iniciarEdicao(playlist.id));

    const btnExcluir = card.querySelector('[data-acao="excluir"]');
    if (btnExcluir) btnExcluir.addEventListener('click', () => excluirPlaylist(playlist.id));

    listaPlaylists.appendChild(card);
  });
}

function renderizarTudo() {
  if (!usuarioAtual) return;
  alunosDisponiveis = obterAlunosDisponiveis(usuarioAtual);
  renderizarSelectAlunos();
  renderizarAlunos(usuarioAtual);
  renderizarPlaylists(usuarioAtual);
}

// -------------------------------------------------------------------------
// Formulário: reset, edição e salvamento
// -------------------------------------------------------------------------

function resetarFormulario(limparMensagens) {
  editandoId = null;

  if (formPlaylist) formPlaylist.reset();
  renderizarSelectAlunos();

  if (videosContainer) videosContainer.innerHTML = '';
  adicionarVideo({});

  if (formTitulo) formTitulo.textContent = 'Nova Playlist';
  if (formDesc) formDesc.textContent = 'Monte uma sequência de vídeos do YouTube com perguntas opcionais.';
  if (btnSalvar) {
    btnSalvar.textContent = 'Salvar Playlist';
    btnSalvar.disabled = false;
  }
  if (btnCancelar) btnCancelar.textContent = 'Cancelar';

  limparInvalidos();
  if (limparMensagens) definirMensagem(null, '');
}

function iniciarEdicao(idPlaylist) {
  if (!usuarioAtual) return;
  const playlist = obterPlaylistsDoProfessor(usuarioAtual).find((p) => p.id === idPlaylist);
  if (!playlist) return;

  fecharModalPlaylist();
  editandoId = playlist.id;

  if (selectAluno) {
    if (!Array.from(selectAluno.options).some((o) => o.value === playlist.alunoId)) {
      const option = document.createElement('option');
      option.value = playlist.alunoId;
      option.textContent = `${obterNomeAluno(playlist.alunoId)} (fora da lista)`;
      selectAluno.appendChild(option);
    }
    selectAluno.value = playlist.alunoId;
  }

  if (inputNome) inputNome.value = playlist.nome || playlist.titulo || '';

  if (videosContainer) videosContainer.innerHTML = '';
  const videos = videosDaPlaylist(playlist);
  if (videos.length === 0) {
    adicionarVideo({});
  } else {
    videos.forEach((video) => adicionarVideo(video));
  }

  if (formTitulo) formTitulo.textContent = 'Editar Playlist';
  if (formDesc) formDesc.textContent = 'Atualize os dados, os vídeos e as perguntas da playlist.';
  if (btnSalvar) {
    btnSalvar.textContent = 'Salvar Alterações';
    btnSalvar.disabled = false;
  }
  if (btnCancelar) btnCancelar.textContent = 'Cancelar edição';

  limparInvalidos();
  definirMensagem(null, '');

  const secao = formPlaylist ? formPlaylist.closest('.spr-play-card') : null;
  if (secao && typeof secao.scrollIntoView === 'function') {
    const reduzir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    secao.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
  }
  if (inputNome) {
    try { inputNome.focus({ preventScroll: true }); } catch (_) { inputNome.focus(); }
  }
}

function salvarPlaylist(event) {
  event.preventDefault();
  if (salvando) return;

  if (!usuarioAtual) {
    definirMensagem('erro', 'Sessão expirada. Entre novamente.');
    return;
  }

  definirMensagem(null, '');
  limparInvalidos();

  const playlists = carregarPlaylists();
  const playlistEditando = editandoId
    ? playlists.find((p) => p && p.id === editandoId && p.professorId === usuarioAtual.uid)
    : null;
  if (editandoId && !playlistEditando) {
    resetarFormulario(true);
    definirMensagem('erro', 'A playlist em edição não existe mais.');
    return;
  }

  const alunoId = selectAluno ? selectAluno.value : '';
  const nome = inputNome ? inputNome.value.trim() : '';
  const linhas = videosContainer
    ? Array.from(videosContainer.querySelectorAll('.spr-play-video-item'))
    : [];

  if (!alunoId) {
    marcarInvalido(selectAluno);
    mostrarErro('Selecione o aluno.', selectAluno);
    return;
  }
  const alunoPermitido = alunosDisponiveis.some((a) => a.id === alunoId);
  if (!alunoPermitido) {
    marcarInvalido(selectAluno);
    mostrarErro('Selecione um aluno válido.', selectAluno);
    return;
  }

  if (!nome) {
    marcarInvalido(inputNome);
    mostrarErro('Informe o título da playlist.', inputNome);
    return;
  }

  if (linhas.length === 0) {
    marcarInvalido(btnAddVideo);
    mostrarErro('Adicione pelo menos um vídeo à playlist.', btnAddVideo);
    return;
  }

  const agora = new Date().toISOString();
  const dadosVideos = [];

  for (let indice = 0; indice < linhas.length; indice++) {
    const linha = linhas[indice];
    const inputTitulo = linha.querySelector('[data-campo="titulo"]');
    const inputLink = linha.querySelector('[data-campo="link"]');
    const inputPergunta = linha.querySelector('[data-campo="pergunta"]');
    const numero = indice + 1;

    const tituloVideo = inputTitulo ? inputTitulo.value.trim() : '';
    const linkDigitado = inputLink ? inputLink.value.trim() : '';
    const pergunta = inputPergunta ? inputPergunta.value.trim() : '';

    if (!tituloVideo) {
      marcarInvalido(inputTitulo);
      mostrarErro(`Informe o título do vídeo ${numero}.`, inputTitulo);
      return;
    }
    if (!linkDigitado) {
      marcarInvalido(inputLink);
      mostrarErro(`Informe o link do vídeo ${numero}.`, inputLink);
      return;
    }

    const youtubeId = extrairYoutubeId(linkDigitado);
    if (!youtubeId) {
      marcarInvalido(inputLink);
      mostrarErro(`O link do vídeo ${numero} não é um link válido do YouTube.`, inputLink);
      return;
    }

    dadosVideos.push({
      id: linha.dataset.videoId || gerarId('vid'),
      titulo: tituloVideo,
      link: linkCanonicoYoutube(youtubeId),
      youtubeId,
      pergunta: pergunta || null,
      criadoEm: linha.dataset.criadoEm || agora
    });
  }

  salvando = true;
  if (btnSalvar) btnSalvar.disabled = true;

  try {
    const novaPlaylist = {
      id: playlistEditando ? playlistEditando.id : gerarId('pl'),
      professorId: usuarioAtual.uid,
      alunoId,
      nome,
      videos: dadosVideos,
      criadoEm: playlistEditando ? (playlistEditando.criadoEm || agora) : agora,
      atualizadoEm: agora,
      ativo: true
    };

    const atualizadas = playlistEditando
      ? playlists.map((p) => (p && p.id === playlistEditando.id ? novaPlaylist : p))
      : playlists.concat(novaPlaylist);

    salvarPlaylists(atualizadas);

    const mensagem = playlistEditando
      ? 'Playlist atualizada com sucesso.'
      : 'Playlist criada com sucesso.';

    renderizarTudo();
    resetarFormulario(false);
    definirMensagem('sucesso', mensagem);
  } finally {
    salvando = false;
    if (btnSalvar) btnSalvar.disabled = false;
  }
}

function excluirPlaylist(idPlaylist) {
  if (!usuarioAtual) return;
  const playlists = carregarPlaylists();
  const alvo = playlists.find((p) => p && p.id === idPlaylist && p.professorId === usuarioAtual.uid);
  if (!alvo) return;

  const nomePlaylist = nomeDaPlaylist(alvo);
  const nomeAluno = obterNomeAluno(alvo.alunoId);
  const confirmado = window.confirm(
    `Excluir a playlist "${nomePlaylist}" de ${nomeAluno}? Os vídeos e as perguntas dela serão removidos.`
  );
  if (!confirmado) return;

  if (playlistModal && playlistModal.id === idPlaylist) fecharModalPlaylist();

  const restantes = playlists.filter((p) => p.id !== idPlaylist);
  salvarPlaylists(restantes);

  if (editandoId === idPlaylist) resetarFormulario(true);
  renderizarTudo();
  definirMensagem('sucesso', 'Playlist excluída com sucesso.');
}

// -------------------------------------------------------------------------
// Modal de visualização da playlist
// -------------------------------------------------------------------------

function selecionarVideoModal(indice) {
  const video = videosModalAtuais[indice];
  if (!video || !playlistPlayer || !playlistVideoAtual) return;

  indiceVideoModal = indice;
  const youtubeId = obterYoutubeIdVideo(video);
  playlistPlayer.innerHTML = '';

  if (youtubeId) {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`;
    frame.title = `Vídeo: ${video.titulo || video.nome || 'Vídeo da playlist'}`;
    frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    playlistPlayer.appendChild(frame);
  } else {
    const aviso = document.createElement('p');
    aviso.className = 'spr-play-player-fallback';
    aviso.textContent = 'Este vídeo não tem um link válido do YouTube. Edite a playlist para corrigir o link.';
    playlistPlayer.appendChild(aviso);
  }

  const titulo = String(video.titulo || video.nome || 'Vídeo sem título');
  const pergunta = perguntaDoVideo(video);
  playlistVideoAtual.innerHTML = `
    <p class="spr-play-atual-titulo">${escaparHtml(titulo)}</p>
    ${pergunta
      ? `<p class="spr-play-atual-pergunta"><strong>Pergunta ao aluno:</strong> ${escaparHtml(pergunta)}</p>`
      : '<p class="spr-play-atual-pergunta">Sem pergunta para este vídeo.</p>'}
  `;

  if (playlistModalVideos) {
    playlistModalVideos.querySelectorAll('.spr-play-modal-video-btn').forEach((btn, i) => {
      const ativo = i === indice;
      btn.classList.toggle('spr-play-modal-video-btn--ativo', ativo);
      if (ativo) btn.setAttribute('aria-current', 'true');
      else btn.removeAttribute('aria-current');
    });
  }
}

function renderizarModalPlaylist(videos) {
  videosModalAtuais = videos;
  indiceVideoModal = 0;

  if (!playlistPlayer || !playlistVideoAtual || !playlistModalVideos) return;

  playlistPlayer.innerHTML = '';
  playlistVideoAtual.innerHTML = '';
  playlistModalVideos.innerHTML = '';

  if (videos.length === 0) {
    const aviso = document.createElement('p');
    aviso.className = 'spr-play-player-fallback';
    aviso.textContent = 'Esta playlist ainda não tem vídeos. Use "Editar playlist" para adicionar.';
    playlistPlayer.appendChild(aviso);
    return;
  }

  videos.forEach((video, indice) => {
    const youtubeId = obterYoutubeIdVideo(video);
    const titulo = String(video.titulo || video.nome || 'Vídeo sem título');
    const pergunta = perguntaDoVideo(video);
    const meta = !youtubeId
      ? 'Link inválido do YouTube'
      : pergunta
        ? 'Com pergunta'
        : 'Sem pergunta';

    const item = document.createElement('li');
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'spr-play-modal-video-btn';
    botao.setAttribute('aria-label', `Assistir vídeo ${indice + 1}: ${titulo}`);
    botao.innerHTML = `
      ${htmlThumb(youtubeId)}
      <span class="spr-play-modal-video-info">
        <span class="spr-play-modal-video-titulo">${escaparHtml(titulo)}</span>
        <span class="spr-play-modal-video-meta">${escaparHtml(meta)}</span>
      </span>
      <span class="spr-play-modal-video-num" aria-hidden="true">${indice + 1}</span>
    `;
    ativarFallbackThumbs(botao);
    botao.addEventListener('click', () => selecionarVideoModal(indice));
    item.appendChild(botao);
    playlistModalVideos.appendChild(item);
  });

  selecionarVideoModal(0);
}

function fecharModalPlaylist() {
  if (!modalPlaylist) return;
  modalPlaylist.classList.add('spr-hidden');
  if (playlistPlayer) playlistPlayer.innerHTML = '';
  if (playlistVideoAtual) playlistVideoAtual.innerHTML = '';
  if (playlistModalVideos) playlistModalVideos.innerHTML = '';
  playlistModal = null;
  videosModalAtuais = [];
  indiceVideoModal = 0;
}

function abrirModalPlaylist(idPlaylist) {
  if (!usuarioAtual || !modalPlaylist) return;
  const playlist = obterPlaylistsDoProfessor(usuarioAtual).find((p) => p.id === idPlaylist);
  if (!playlist) return;

  playlistModal = playlist;

  const videos = videosDaPlaylist(playlist);
  const totalPerguntas = videos.filter((v) => perguntaDoVideo(v)).length;

  if (modalPlaylistTitulo) modalPlaylistTitulo.textContent = nomeDaPlaylist(playlist);
  if (modalPlaylistMeta) {
    modalPlaylistMeta.textContent = [
      obterNomeAluno(playlist.alunoId),
      rotuloContagem(videos.length, 'vídeo', 'vídeos'),
      rotuloContagem(totalPerguntas, 'pergunta', 'perguntas')
    ].join(' · ');
  }

  renderizarModalPlaylist(videos);
  modalPlaylist.classList.remove('spr-hidden');
  if (btnFecharModalPlaylist) btnFecharModalPlaylist.focus();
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
      if (tela === 'playlists') {
        fecharMenu();
        return;
      }
      const rota = ROTAS_MENU[tela];
      if (rota) window.location.href = rota;
    });
  });

  // --- Formulário ---
  if (formPlaylist) {
    formPlaylist.addEventListener('submit', salvarPlaylist);

    const limparCampoInvalido = (evento) => {
      const campo = evento.target;
      if (campo && typeof campo.hasAttribute === 'function' && campo.hasAttribute('aria-invalid')) {
        campo.removeAttribute('aria-invalid');
      }
      if (formErro && !formErro.classList.contains('spr-hidden')) {
        definirMensagem(null, '');
      }
    };
    formPlaylist.addEventListener('input', limparCampoInvalido);
    formPlaylist.addEventListener('change', limparCampoInvalido);
  }

  if (btnAddVideo) {
    btnAddVideo.addEventListener('click', () => {
      limparInvalidos();
      definirMensagem(null, '');
      const linha = adicionarVideo({});
      const inputTitulo = linha ? linha.querySelector('[data-campo="titulo"]') : null;
      if (inputTitulo) {
        try { inputTitulo.focus({ preventScroll: false }); } catch (_) { inputTitulo.focus(); }
      }
    });
  }

  if (btnCancelar) {
    btnCancelar.addEventListener('click', () => {
      resetarFormulario(true);
    });
  }

  // --- Modal de playlist ---
  if (btnFecharModalPlaylist) btnFecharModalPlaylist.addEventListener('click', fecharModalPlaylist);
  if (btnModalPlaylistFechar) btnModalPlaylistFechar.addEventListener('click', fecharModalPlaylist);
  if (btnModalPlaylistEditar) {
    btnModalPlaylistEditar.addEventListener('click', () => {
      const id = playlistModal ? playlistModal.id : null;
      fecharModalPlaylist();
      if (id) iniciarEdicao(id);
    });
  }
  if (modalPlaylist) {
    modalPlaylist.addEventListener('click', (evento) => {
      if (evento.target === modalPlaylist) fecharModalPlaylist();
    });
  }

  document.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape') return;
    if (modalPlaylist && !modalPlaylist.classList.contains('spr-hidden')) {
      fecharModalPlaylist();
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

  // Mantém lista, contadores, modal e edição coerentes se outra aba alterar
  // matrículas/alunos/playlists ou ao voltar do cache do navegador (bfcache).
  const atualizarEmSegundoPlano = () => {
    if (!usuarioAtual) return;
    renderizarTudo();
    if (editandoId && !obterPlaylistsDoProfessor(usuarioAtual).some((p) => p && p.id === editandoId)) {
      resetarFormulario(true);
    }
    if (playlistModal && !obterPlaylistsDoProfessor(usuarioAtual).some((p) => p && p.id === playlistModal.id)) {
      fecharModalPlaylist();
    }
  };
  const chaves = [ALUNOS_KEY, VINCULOS_KEY, PLAYLISTS_KEY];
  window.addEventListener('storage', (evento) => {
    if (!evento.key || chaves.includes(evento.key)) atualizarEmSegundoPlano();
  });
  window.addEventListener('pageshow', (evento) => {
    if (evento.persisted) atualizarEmSegundoPlano();
  });
});
