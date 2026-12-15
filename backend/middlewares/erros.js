const CODIGOS_DO_PEDIDO = {
  'entity.too.large': 'pedido_demasiado_grande',
  'entity.parse.failed': 'json_invalido',
  'charset.unsupported': 'charset_nao_suportado',
  'encoding.unsupported': 'codificacao_nao_suportada',
};

function erroHttp(estado, codigo) {
  const erro = new Error(codigo);
  erro.estado = estado;
  erro.codigo = codigo;
  return erro;
}

function idPositivo(valor, codigo) {
  let numero = Number.NaN;
  if (typeof valor === 'number') numero = valor;
  else if (typeof valor === 'string' && /^[0-9]{1,10}$/.test(valor)) numero = Number(valor);
  if (!Number.isSafeInteger(numero) || numero <= 0 || numero > 2147483647) throw erroHttp(400, codigo);
  return numero;
}

function rotaInexistente(req, res) {
  res.status(404).json({ erro: 'rota_inexistente' });
}

function tratarErro(erro, req, res, next) {
  if (erro.code === 'ER_DUP_ENTRY' && erro.sqlMessage?.includes('uq_utilizador_telefone')) {
    erro.estado = 409; erro.codigo = 'telefone_em_uso';
  }
  let estado = erro.estado;
  let codigo = erro.codigo;
  if (!estado && erro.type && erro.status >= 400 && erro.status < 500) {
    estado = erro.status;
    codigo = CODIGOS_DO_PEDIDO[erro.type] || 'pedido_invalido';
  }
  estado = estado || 500;
  if (estado >= 500 && !codigo) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, erro);
  } else if (estado >= 500) {
    console.warn(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${estado} ${codigo}`);
  }
  const corpo = { erro: codigo || 'erro_interno' };
  if (erro.tentarDaquiA) corpo.tentar_daqui_a = erro.tentarDaquiA;
  if (erro.detalhes) Object.assign(corpo, erro.detalhes);
  res.status(estado).json(corpo);
}

module.exports = { erroHttp, idPositivo, rotaInexistente, tratarErro };
