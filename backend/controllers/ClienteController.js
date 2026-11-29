const Cliente = require('../models/Cliente');
const { erroHttp, idPositivo } = require('../middlewares/erros');

function idiomaDoPedido(req) {
  return req.query.lang === 'en' ? 'en' : 'pt';
}

async function lista(req, res, next) {
  try {
    const idBarbeiro = idPositivo(req.params.idBarbeiro, 'barbeiro_invalido');
    const clientes = await Cliente.doBarbeiro(idBarbeiro);
    res.json(clientes);
  } catch (erro) {
    next(erro);
  }
}

async function ficha(req, res, next) {
  try {
    const idBarbeiro = idPositivo(req.params.idBarbeiro, 'barbeiro_invalido');
    const idCliente = idPositivo(req.params.idCliente, 'cliente_invalido');
    const idioma = idiomaDoPedido(req);

    const cliente = await Cliente.dados(idCliente);
    if (!cliente) throw erroHttp(404, 'cliente_inexistente');

    const [historico, duracoes] = await Promise.all([
      Cliente.historico(idBarbeiro, idCliente, idioma),
      Cliente.duracoes(idBarbeiro, idCliente, idioma),
    ]);

    res.json({ cliente, historico, duracoes });
  } catch (erro) {
    next(erro);
  }
}

async function definirDuracao(req, res, next) {
  try {
    const idBarbeiro = idPositivo(req.params.idBarbeiro, 'barbeiro_invalido');
    const idCliente = idPositivo(req.params.idCliente, 'cliente_invalido');
    const idServico = idPositivo(req.params.idServico, 'servico_invalido');

    const minutos = req.body?.duracao_min ?? null;
    if (minutos !== null && (!Number.isInteger(minutos) || minutos < 10 || minutos > 180 || minutos % 5 !== 0)) {
      throw erroHttp(400, 'duracao_invalida');
    }

    const cliente = await Cliente.dados(idCliente);
    if (!cliente) throw erroHttp(404, 'cliente_inexistente');

    const duracoes = await Cliente.duracoes(idBarbeiro, idCliente, idiomaDoPedido(req));
    if (!duracoes.some((d) => d.id_servico === idServico)) throw erroHttp(404, 'servico_inexistente');

    await Cliente.definirDuracao(idBarbeiro, idCliente, idServico, minutos);
    res.json({ id_servico: idServico, duracao_personalizada: minutos });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { lista, ficha, definirDuracao };
