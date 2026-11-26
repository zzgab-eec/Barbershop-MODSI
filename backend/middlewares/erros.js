// Tratamento central de erros: o cliente recebe sempre JSON com um código
// curto (que o frontend traduz para PT/EN) e nunca vê detalhes internos.

function rotaInexistente(req, res) {
  res.status(404).json({ erro: 'rota_inexistente' });
}

// eslint-disable-next-line no-unused-vars
function tratarErro(erro, req, res, next) {
  const estado = erro.estado || 500;
  if (estado >= 500) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, erro);
  }
  res.status(estado).json({ erro: erro.codigo || 'erro_interno' });
}

module.exports = { rotaInexistente, tratarErro };
