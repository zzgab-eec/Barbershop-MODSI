const { erroHttp } = require('./erros');

const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

function normalizar(url) {
  return url.trim().replace(/\/+$/, '').toLowerCase();
}

const permitidas = new Set(
  [process.env.FRONTEND_URL || 'http://localhost:3000', process.env.URL, process.env.DEPLOY_PRIME_URL, `http://localhost:${process.env.API_PORT || 4000}`]
    .filter(Boolean)
    .map(normalizar)
);

function verificarOrigem(req, res, next) {
  if (METODOS_SEGUROS.has(req.method)) return next();
  const origem = req.get('origin');
  if (origem && !permitidas.has(normalizar(origem))) return next(erroHttp(403, 'origem_invalida'));
  if (!origem && req.get('sec-fetch-site') === 'cross-site') return next(erroHttp(403, 'origem_invalida'));
  next();
}

module.exports = { verificarOrigem };
