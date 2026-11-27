const Agenda = require('../models/Agenda');

function erroValidacao(codigo) {
  const erro = new Error(codigo);
  erro.estado = 400;
  erro.codigo = codigo;
  return erro;
}

async function dia(req, res, next) {
  try {
    const idBarbeiro = Number(req.params.idBarbeiro);
    const data = req.query.data;
    if (!Number.isInteger(idBarbeiro) || idBarbeiro <= 0) throw erroValidacao('barbeiro_invalido');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data || '')) throw erroValidacao('data_invalida');

    const idioma = req.query.lang === 'en' ? 'en' : 'pt';
    const marcacoes = await Agenda.doDia(idBarbeiro, data, idioma);
    res.json({ data, marcacoes });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { dia };
