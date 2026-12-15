const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const Utilizador = require('../models/Utilizador');
const { registarAtividade } = require('../models/Atividade');
const { erroHttp } = require('../middlewares/erros');
const { iniciarSessao, terminarSessao } = require('../middlewares/autenticacao');

const CUSTO_BCRYPT = 10;
const HASH_FALSO = bcrypt.hashSync('hash-para-tempo-constante', CUSTO_BCRYPT);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONE = /^\+?[0-9 ]{9,20}$/;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const googleConfigurado = GOOGLE_CLIENT_ID.endsWith('.apps.googleusercontent.com') && !GOOGLE_CLIENT_ID.startsWith('o_teu');
const clienteGoogle = new OAuth2Client();

function sessaoPublica(u) {
  return {
    id_utilizador: u.id_utilizador,
    nome: u.nome,
    email: u.email,
    telefone: u.telefone,
    perfil: u.perfil,
    idioma: u.idioma,
    id_barbeiro: u.id_barbeiro ?? null,
    id_barbearia: u.id_barbearia ?? null,
  };
}

function lerEmail(valor) {
  const email = typeof valor === 'string' ? valor.trim().toLowerCase() : '';
  if (!EMAIL.test(email) || email.length > 150) throw erroHttp(400, 'email_invalido');
  return email;
}

function lerPassword(valor) {
  if (typeof valor !== 'string' || valor.length < 8) throw erroHttp(400, 'password_fraca');
  if (Buffer.byteLength(valor, 'utf8') > 72) throw erroHttp(400, 'password_demasiado_longa');
  return valor;
}

function lerIdioma(valor) {
  return valor === 'en' ? 'en' : 'pt';
}

async function entrar(req, idUtilizador, acao, detalhe) {
  await iniciarSessao(req, idUtilizador);
  req.utilizador = await Utilizador.sessaoPorId(idUtilizador);
  await registarAtividade(req, acao, detalhe);
  return sessaoPublica(req.utilizador);
}

async function registo(req, res, next) {
  try {
    const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';
    if (nome.length < 2 || nome.length > 100) throw erroHttp(400, 'nome_invalido');
    const email = lerEmail(req.body?.email);
    const password = lerPassword(req.body?.password);
    let telefone = req.body?.telefone ?? null;
    if (telefone !== null) {
      if (typeof telefone !== 'string') throw erroHttp(400, 'telefone_invalido');
      telefone = telefone.trim() || null;
      if (telefone && !TELEFONE.test(telefone)) throw erroHttp(400, 'telefone_invalido');
    }

    if (!telefone) throw erroHttp(400, 'telefone_obrigatorio');
    const passwordHash = await bcrypt.hash(password, CUSTO_BCRYPT);
    let id;
    try {
      id = await Utilizador.criarLocal({ nome, email, telefone, passwordHash, idioma: lerIdioma(req.body?.idioma) });
    } catch (erro) {
      if (erro.code === 'ER_DUP_ENTRY') throw erroHttp(409, erro.sqlMessage?.includes('uq_utilizador_telefone') ? 'telefone_em_uso' : 'email_em_uso');
      throw erro;
    }

    res.status(201).json(await entrar(req, id, 'registo', email));
  } catch (erro) {
    next(erro);
  }
}

async function login(req, res, next) {
  try {
    const email = lerEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const conta = await Utilizador.paraLogin(email);
    const valida = await bcrypt.compare(password, conta?.password_hash || HASH_FALSO);
    if (!conta || !conta.password_hash || !valida) {
      await registarAtividade(req, 'login_falhado', email);
      throw erroHttp(401, 'credenciais_invalidas');
    }
    if (!conta.ativo) throw erroHttp(403, 'conta_inativa');

    res.json(await entrar(req, conta.id_utilizador, 'login', email));
  } catch (erro) {
    next(erro);
  }
}

async function google(req, res, next) {
  try {
    if (!googleConfigurado) throw erroHttp(503, 'google_indisponivel');
    const credencial = req.body?.credential;
    if (typeof credencial !== 'string' || credencial.length > 4096) throw erroHttp(400, 'google_invalido');

    let dados;
    try {
      const ticket = await clienteGoogle.verifyIdToken({ idToken: credencial, audience: GOOGLE_CLIENT_ID });
      dados = ticket.getPayload();
    } catch {
      throw erroHttp(401, 'google_invalido');
    }
    if (!dados?.sub || !dados.email || dados.email_verified !== true) throw erroHttp(401, 'google_invalido');

    const email = dados.email.toLowerCase();
    let conta = await Utilizador.porGoogleId(dados.sub);

    if (!conta) {
      const existente = await Utilizador.paraLogin(email);
      if (existente) {
        if (existente.google_id && existente.google_id !== dados.sub) throw erroHttp(409, 'conta_google_diferente');
        await Utilizador.ligarGoogle(existente.id_utilizador, dados.sub);
        conta = existente;
      } else {
        const nome = (dados.name || email.split('@')[0]).slice(0, 100);
        try {
          const id = await Utilizador.criarGoogle({ nome, email, googleId: dados.sub, idioma: lerIdioma(req.body?.idioma) });
          conta = { id_utilizador: id, ativo: true };
        } catch (erro) {
          if (erro.code === 'ER_DUP_ENTRY') throw erroHttp(409, erro.sqlMessage?.includes('uq_utilizador_telefone') ? 'telefone_em_uso' : 'email_em_uso');
          throw erro;
        }
      }
    }
    if (!conta.ativo) throw erroHttp(403, 'conta_inativa');

    res.json(await entrar(req, conta.id_utilizador, 'login_google', email));
  } catch (erro) {
    next(erro);
  }
}

async function eu(req, res) {
  res.json(sessaoPublica(req.utilizador));
}

async function sair(req, res, next) {
  try {
    if (req.utilizador) await registarAtividade(req, 'logout');
    await terminarSessao(req, res);
    res.json({ sessao_terminada: true });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { registo, login, google, eu, sair, sessaoPublica, lerPassword, CUSTO_BCRYPT, TELEFONE };
