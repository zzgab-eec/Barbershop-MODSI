const Utilizador = require('../models/Utilizador');
const { erroHttp } = require('./erros');

async function carregarUtilizador(req, res, next) {
  req.utilizador = null;
  const id = req.session?.idUtilizador;
  if (!id) return next();
  try {
    const utilizador = await Utilizador.sessaoPorId(id);
    if (!utilizador || !utilizador.ativo) {
      return req.session.destroy(() => next());
    }
    req.utilizador = utilizador;
    next();
  } catch (erro) {
    next(erro);
  }
}

function exigirSessao(req, res, next) {
  if (!req.utilizador) return next(erroHttp(401, 'nao_autenticado'));
  next();
}

function exigirPerfil(...perfis) {
  return (req, res, next) => {
    if (!req.utilizador) return next(erroHttp(401, 'nao_autenticado'));
    if (!req.utilizador.telefone) return next(erroHttp(403, 'telefone_obrigatorio'));
    if (!perfis.includes(req.utilizador.perfil)) return next(erroHttp(403, 'sem_permissao'));
    next();
  };
}

function iniciarSessao(req, idUtilizador) {
  return new Promise((resolver, rejeitar) => {
    req.session.regenerate((erro) => {
      if (erro) return rejeitar(erro);
      req.session.idUtilizador = idUtilizador;
      req.session.save((erroGuardar) => (erroGuardar ? rejeitar(erroGuardar) : resolver()));
    });
  });
}

function terminarSessao(req, res) {
  return new Promise((resolver, rejeitar) => {
    if (!req.session) return resolver();
    req.session.destroy((erro) => {
      if (erro) return rejeitar(erro);
      res.clearCookie('barberflow.sid');
      resolver();
    });
  });
}

module.exports = { carregarUtilizador, exigirSessao, exigirPerfil, iniciarSessao, terminarSessao };
