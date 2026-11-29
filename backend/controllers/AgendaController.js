const Agenda = require('../models/Agenda');
const { erroHttp, idPositivo } = require('../middlewares/erros');

async function dia(req, res, next) {
  try {
    const idBarbeiro = idPositivo(req.params.idBarbeiro, 'barbeiro_invalido');
    const data = req.query.data;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data || '')) throw erroHttp(400, 'data_invalida');

    const idioma = req.query.lang === 'en' ? 'en' : 'pt';
    const marcacoes = await Agenda.doDia(idBarbeiro, data, idioma);
    res.json({ data, marcacoes });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { dia };
