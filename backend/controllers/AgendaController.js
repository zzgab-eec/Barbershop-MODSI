const Agenda = require('../models/Agenda');
const { erroHttp } = require('../middlewares/erros');
const { lerData, segundaFeira, somarDias, idiomaDoPedido } = require('../utils/validar');

async function dia(req, res, next) {
  try {
    const idBarbeiro = req.barbeiro.id_barbeiro;
    const idioma = idiomaDoPedido(req);

    if (req.query.semana !== undefined) {
      const inicio = segundaFeira(lerData(req.query.semana));
      const marcacoes = await Agenda.doIntervalo(idBarbeiro, inicio, 7, idioma);
      const dias = Array.from({ length: 7 }, (_, i) => {
        const data = somarDias(inicio, i);
        return { data, marcacoes: marcacoes.filter((m) => m.data === data).map(({ data: _d, ...m }) => m) };
      });
      return res.json({ inicio, fim: somarDias(inicio, 6), dias });
    }

    if (req.query.data === undefined) throw erroHttp(400, 'data_invalida');
    const data = lerData(req.query.data);
    const [marcacoes, navegacao] = await Promise.all([Agenda.doDia(idBarbeiro, data, idioma), Agenda.navegacao(idBarbeiro, data)]);
    res.json({ data, marcacoes, ...navegacao });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { dia };
