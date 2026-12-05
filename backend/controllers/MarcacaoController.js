const Marcacao = require('../models/Marcacao');
const { erroHttp, idPositivo } = require('../middlewares/erros');
const { lerDataHora, textoOpcional, idiomaDoPedido } = require('../utils/validar');

function lerDiario(corpo) {
  const descricao = textoOpcional(corpo?.descricao, 500, 'diario_descricao_invalida');
  const produtos_usados = textoOpcional(corpo?.produtos_usados, 255, 'diario_produtos_invalidos');
  const observacoes = textoOpcional(corpo?.observacoes, 500, 'diario_observacoes_invalidas');
  if (!descricao && (produtos_usados || observacoes)) throw erroHttp(400, 'diario_sem_descricao');
  return descricao ? { descricao, produtos_usados, observacoes } : null;
}

function lerInicio(valor) {
  const inicio = lerDataHora(valor, 'inicio_invalido');
  if (inicio.minuto % 15 !== 0) throw erroHttp(400, 'inicio_invalido');
  return inicio.sql;
}

async function concluir(req, res, next) {
  try {
    const idMarcacao = idPositivo(req.params.idMarcacao, 'marcacao_invalida');
    const diario = lerDiario(req.body);
    await Marcacao.concluir(req, idMarcacao, diario);
    res.json({ id_marcacao: idMarcacao, estado: 'concluida', com_diario: Boolean(diario) });
  } catch (erro) {
    next(erro);
  }
}

async function falta(req, res, next) {
  try {
    const idMarcacao = idPositivo(req.params.idMarcacao, 'marcacao_invalida');
    await Marcacao.marcarFalta(req, idMarcacao);
    res.json({ id_marcacao: idMarcacao, estado: 'falta' });
  } catch (erro) {
    next(erro);
  }
}

async function criar(req, res, next) {
  try {
    const marcacao = await Marcacao.criar(req, {
      idBarbeiro: idPositivo(req.body?.id_barbeiro, 'barbeiro_invalido'),
      idServico: idPositivo(req.body?.id_servico, 'servico_invalido'),
      inicio: lerInicio(req.body?.inicio),
      notas: textoOpcional(req.body?.notas_cliente, 255, 'notas_invalidas'),
    });
    res.status(201).json({ ...marcacao, estado: 'confirmada' });
  } catch (erro) {
    next(erro);
  }
}

async function reagendar(req, res, next) {
  try {
    const idMarcacao = idPositivo(req.params.idMarcacao, 'marcacao_invalida');
    res.json(await Marcacao.reagendar(req, idMarcacao, lerInicio(req.body?.inicio)));
  } catch (erro) {
    next(erro);
  }
}

async function cancelar(req, res, next) {
  try {
    const idMarcacao = idPositivo(req.params.idMarcacao, 'marcacao_invalida');
    await Marcacao.cancelar(req, idMarcacao);
    res.json({ id_marcacao: idMarcacao, estado: 'cancelada' });
  } catch (erro) {
    next(erro);
  }
}

async function minhas(req, res, next) {
  try {
    res.json(await Marcacao.doCliente(req.utilizador.id_utilizador, idiomaDoPedido(req)));
  } catch (erro) {
    next(erro);
  }
}

module.exports = { concluir, falta, criar, reagendar, cancelar, minhas };
