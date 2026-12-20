/**
 * @fileoverview js/auth.js
 * Lógica de autenticação da Sprint (login unificado com seletor de perfil).
 *
 * CONTRATO: serviços retornam { ok, data, error }.
 * Sem innerHTML com dados externos; usa textContent e createElement.
 */

// -------------------------------------------------------------------------
// Imports Firebase SDK Modular (ESM via CDN)
// -------------------------------------------------------------------------
import { auth, db, firebaseDisponível } from './config/firebase.js';

import {
  signInWithEmailAndPassword,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

// -------------------------------------------------------------------------
// Seletores DOM
// -------------------------------------------------------------------------

const btnPerfilAluno = document.getElementById('btn-perfil-aluno');
const btnPerfilProfessor = document.getElementById('btn-perfil-professor');
const formAluno = document.getElementById('form-aluno');
const formProfessor = document.getElementById('form-professor');
const btnEntrar = document.getElementById('btn-entrar');
const spinnerEntrar = document.getElementById('spinner-entrar');
const msgSucessoEntrar = document.getElementById('msg-sucesso-entrar');

const emailAluno = document.getElementById('email-aluno');
const senhaAluno = document.getElementById('senha-aluno');
const emailProfessor = document.getElementById('email-professor');
const senhaProfessor = document.getElementById('senha-professor');

let perfilAtual = 'aluno'; // 'aluno' | 'professor'

// -------------------------------------------------------------------------
// Helpers de UI
// -------------------------------------------------------------------------

function setLoadingBotao(botao, carregando) {
  if (!botao) return;
  botao.disabled = carregando;
  if (carregando) {
    botao.querySelector('.spr-btn-texto').textContent = 'Entrando...';
    if (spinnerEntrar) spinnerEntrar.classList.remove('spr-hidden');
    if (msgSucessoEntrar) {
      msgSucessoEntrar.style.display = 'flex';
      msgSucessoEntrar.querySelector('span:last-child').textContent = 'Entrando...';
    }
  } else {
    botao.querySelector('.spr-btn-texto').textContent = 'Entrar';
    if (spinnerEntrar) spinnerEntrar.classList.add('spr-hidden');
    if (msgSucessoEntrar) msgSucessoEntrar.style.display = 'none';
  }
}

/**
 * Alterna o perfil ativo (aluno/professor) no seletor tipo chave.
 * @param {string} perfil - 'aluno' | 'professor'
 */
function ativarPerfil(perfil) {
  perfilAtual = perfil;

  const ativo = perfil === 'aluno' ? btnPerfilAluno : btnPerfilProfessor;
  const inativo = perfil === 'aluno' ? btnPerfilProfessor : btnPerfilAluno;
  const formAtivo = perfil === 'aluno' ? formAluno : formProfessor;
  const formInativo = perfil === 'aluno' ? formProfessor : formAluno;

  // Botões do seletor
  ativo.classList.add('ativo');
  ativo.setAttribute('aria-checked', 'true');
  inativo.classList.remove('ativo');
  inativo.setAttribute('aria-checked', 'false');

  // Formulários
  formAtivo.classList.add('ativo');
  formInativo.classList.remove('ativo');

  // Limpa erros anteriores
  document.getElementById('erro-global')?.classList.add('spr-hidden');
}

// -------------------------------------------------------------------------
// Mapeamento de códigos de erro Firebase -> PT-BR
// -------------------------------------------------------------------------

function mapearErroFirebase(codigoFirebase) {
  const mapa = {
    'auth/user-not-found': { codigo: 'usuario-nao-encontrado', mensagem: 'Não encontramos uma conta com este e-mail.' },
    'auth/wrong-password': { codigo: 'senha-incorreta', mensagem: 'Senha incorreta. Tente novamente.' },
    'auth/invalid-email': { codigo: 'email-invalido', mensagem: 'O e-mail informado é inválido.' },
    'auth/email-already-in-use': { codigo: 'email-em-uso', mensagem: 'Este e-mail já está cadastrado.' },
    'auth/weak-password': { codigo: 'senha-fraca', mensagem: 'A senha é muito fraca. Use no mínimo 6 caracteres.' },
    'auth/too-many-requests': { codigo: 'muitas-tentativas', mensagem: 'Muitas tentativas. Tente novamente mais tarde.' },
    'auth/network-request-failed': { codigo: 'sem-rede', mensagem: 'Falha de rede. Verifique sua conexão.' },
    'auth/invalid-credential': { codigo: 'credencial-invalida', mensagem: 'E-mail ou senha inválidos.' },
  };

  return mapa[codigoFirebase] || {
    codigo: 'erro-interno',
    mensagem: 'Ocorreu um erro inesperado. Tente novamente.',
  };
}

function mostrarErros(mensagens) {
  const erroGlobal = document.getElementById('erro-global');
  const erroLista = document.getElementById('erro-lista');
  const erroTitulo = document.getElementById('erro-titulo');

  if (!erroGlobal || !erroLista || !erroTitulo) return;

  erroTitulo.textContent = mensagens.length === 1 ? 'Erro' : 'Erros';
  erroLista.innerHTML = '';
  mensagens.forEach((msg) => {
    const li = document.createElement('li');
    li.textContent = msg;
    erroLista.appendChild(li);
  });

  erroGlobal.classList.remove('spr-hidden');
  erroGlobal.classList.add('spr-auth__erro--visivel');
}

function esconderErros() {
  const erroGlobal = document.getElementById('erro-global');
  if (!erroGlobal) return;
  erroGlobal.classList.remove('spr-auth__erro--visivel');
  erroGlobal.classList.add('spr-hidden');
}

/**
 * Realiza login com base no perfil selecionado.
 * @param {string} perfil - 'aluno' | 'professor'
 * @param {string} email
 * @param {string} senha
 * @returns {Promise<{ok: boolean, data?: object, error?: {codigo, mensagem}}>}
 */
async function fazerLogin(perfil, email, senha) {
  // Fallback offline: se o Firebase não estiver configurado, usa usuários dev
  if (!firebaseDisponível) {
    const USUARIOS_DEV = [
      { email: 'murilofilippe@sprint.dev', senha: '123', uid: 'dev-murilo-001', nome: 'Murilo Filippe', role: 'aluno' },
      { email: 'juliaeduarda@sprint.dev', senha: '123', uid: 'dev-julia-001', nome: 'Julia Eduarda', role: 'professor' },
    ];

    const usuarioDev = USUARIOS_DEV.find(
      (u) => u.email === email.trim() && u.senha === senha && u.role === perfil
    );

    if (usuarioDev) {
      localStorage.setItem('sprint_usuario_dev', JSON.stringify(usuarioDev));
      localStorage.setItem('sprint_auth_dev', 'true');
      return {
        ok: true,
        data: {
          uid: usuarioDev.uid,
          email: usuarioDev.email,
          role: usuarioDev.role,
          nome: usuarioDev.nome,
        },
      };
    }
    return {
      ok: false,
      error: { codigo: 'credencial-invalida', mensagem: 'E-mail ou senha inválidos para este perfil.' },
    };
  }

  try {
    const credencial = await signInWithEmailAndPassword(auth, email.trim(), senha);
    return {
      ok: true,
      data: {
        uid: credencial.user.uid,
        email: credencial.user.email,
        emailVerificado: credencial.user.emailVerified,
      },
    };
  } catch (erro) {
    return {
      ok: false,
      error: mapearErroFirebase(erro.code),
    };
  }
}

// -------------------------------------------------------------------------
// Inicialização de eventos da página
// -------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  // --- Seletor de perfil: Aluno ---
  btnPerfilAluno?.addEventListener('click', () => {
    if (perfilAtual !== 'aluno') {
      ativarPerfil('aluno');
    }
  });

  // --- Seletor de perfil: Professor ---
  btnPerfilProfessor?.addEventListener('click', () => {
    if (perfilAtual !== 'professor') {
      ativarPerfil('professor');
    }
  });

  // --- Botão Entrar ---
  btnEntrar?.addEventListener('click', async () => {
    esconderErros();

    const email = perfilAtual === 'aluno' ? emailAluno.value : emailProfessor.value;
    const senha = perfilAtual === 'aluno' ? senhaAluno.value : senhaProfessor.value;

    if (!email || !senha) {
      mostrarErros(['Preencha e-mail e senha.']);
      return;
    }

    setLoadingBotao(btnEntrar, true);

    try {
      const resultado = await fazerLogin(perfilAtual, email, senha);

      if (resultado.ok) {
        if (msgSucessoEntrar) {
          msgSucessoEntrar.querySelector('span:last-child').textContent = 'Login realizado!';
        }
        // Redireciona para o painel adequado ao perfil
        const destino = resultado.data.role === 'professor' ? 'professor-dashboard.html' : 'dashboard.html';
        setTimeout(() => {
          window.location.href = destino;
        }, 800);
      } else {
        setLoadingBotao(btnEntrar, false);
        if (spinnerEntrar) spinnerEntrar.classList.add('spr-hidden');
        if (msgSucessoEntrar) msgSucessoEntrar.style.display = 'none';
        mostrarErros([resultado.error.mensagem]);
      }
    } catch (erro) {
      setLoadingBotao(btnEntrar, false);
      if (spinnerEntrar) spinnerEntrar.classList.add('spr-hidden');
      if (msgSucessoEntrar) msgSucessoEntrar.style.display = 'none';
      mostrarErros(['Erro inesperado. Tente novamente.']);
    }
  });

  // Suporte a tecla Enter nos formulários
  [emailAluno, senhaAluno, emailProfessor, senhaProfessor].forEach((input) => {
    if (input) {
      input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          btnEntrar.click();
        }
      });
    }
  });
});