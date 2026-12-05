const Cliente = require('../models/Cliente');
const { registarAtividade } = require('../models/Atividade');
const { erroHttp, idPositivo } = require('../middlewares/erros');
const { idiomaDoPedido } = require('../utils/validar');

async function clienteDoBarbeiro(idBarbeiro, idClienteBruto) {
  const idCliente = idPositivo(idClienteBruto, 'cliente_invalido');
  const cliente = await Cliente.dados(idCliente);
  if (!cliente || !(await Cliente.temRelacao(idBarbeiro, idCliente))) throw erroHttp(404, 'cliente_inexistente');
  return cliente;
}

async function lista(req, res, next) {
  try {
    res.json(await Cliente.doBarbeiro(req.barbeiro.id_barbeiro));
  } catch (erro) {
    next(erro);
  }
}

async function ficha(req, res, next) {
  try {
    const idBarbeiro = req.barbeiro.id_barbeiro;
    const cliente = await clienteDoBarbeiro(idBarbeiro, req.params.idCliente);
    const idioma = idiomaDoPedido(req);
    const [historico, duracoes] = await Promise.all([
      Cliente.historico(idBarbeiro, cliente.id_cliente, idioma),
      Cliente.duracoes(idBarbeiro, cliente.id_cliente, idioma),
    ]);
    res.json({ cliente, historico, duracoes });
  } catch (erro) {
    next(erro);
  }
}

async function definirDuracao(req, res, next) {
  try {
    const idBarbeiro = req.barbeiro.id_barbeiro;
    const cliente = await clienteDoBarbeiro(idBarbeiro, req.params.idCliente);
    const idServico = idPositivo(req.params.idServico, 'servico_invalido');

    const minutos = req.body?.duracao_min ?? null;
    if (minutos !== null && (!Number.isInteger(minutos) || minutos < 10 || minutos > 180 || minutos % 5 !== 0)) {
      throw erroHttp(400, 'duracao_invalida');
    }

    const duracoes = await Cliente.duracoes(idBarbeiro, cliente.id_cliente, idiomaDoPedido(req));
    if (!duracoes.some((d) => d.id_servico === idServico)) throw erroHttp(404, 'servico_inexistente');

    await Cliente.definirDuracao(idBarbeiro, cliente.id_cliente, idServico, minutos);
    await registarAtividade(
      req,
      'duracao_cliente',
      `barbeiro ${idBarbeiro}, cliente ${cliente.id_cliente}, serviço ${idServico}: ${minutos ?? 'base'}`
    );
    res.json({ id_servico: idServico, duracao_personalizada: minutos });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { lista, ficha, definirDuracao };
