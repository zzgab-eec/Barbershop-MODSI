function rotaInexistente(req, res) {
  res.status(404).json({ erro: 'rota_inexistente' });
}

function tratarErro(erro, req, res, next) {
  const estado = erro.estado || 500;
  if (estado >= 500) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, erro);
  }
  res.status(estado).json({ erro: erro.codigo || 'erro_interno' });
}

module.exports = { rotaInexistente, tratarErro };
