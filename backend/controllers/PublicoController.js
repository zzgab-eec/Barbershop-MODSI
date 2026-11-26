const Servico = require('../models/Servico');
const Barbeiro = require('../models/Barbeiro');

const ID_BARBEARIA = Number(process.env.BARBEARIA_ID || 1);

function idiomaDoPedido(req) {
  return req.query.lang === 'en' ? 'en' : 'pt';
}

async function servicos(req, res, next) {
  try {
    const lista = await Servico.listarAtivos(ID_BARBEARIA, idiomaDoPedido(req));
    res.json(lista);
  } catch (erro) {
    next(erro);
  }
}

async function barbeiros(req, res, next) {
  try {
    const lista = await Barbeiro.listarAtivos(ID_BARBEARIA);
    res.json(lista);
  } catch (erro) {
    next(erro);
  }
}

module.exports = { servicos, barbeiros };
