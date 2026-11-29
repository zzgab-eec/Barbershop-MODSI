function erroHttp(estado, codigo) {
  const erro = new Error(codigo);
  erro.estado = estado;
  erro.codigo = codigo;
  return erro;
}

function idPositivo(valor, codigo) {
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero <= 0) throw erroHttp(400, codigo);
  return numero;
}

function rotaInexistente(req, res) {
  res.status(404).json({ erro: 'rota_inexistente' });
}

function tratarErro(erro, req, res, next) {
  if (erro.type === 'entity.parse.failed') {
    erro.estado = 400;
    erro.codigo = 'json_invalido';
  }
  const estado = erro.estado || 500;
  if (estado >= 500) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, erro);
  }
  res.status(estado).json({ erro: erro.codigo || 'erro_interno' });
}

module.exports = { erroHttp, idPositivo, rotaInexistente, tratarErro };
