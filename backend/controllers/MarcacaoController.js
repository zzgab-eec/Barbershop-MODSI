const Marcacao = require('../models/Marcacao');
const { erroHttp, idPositivo } = require('../middlewares/erros');

function textoOpcional(valor, maximo, codigo) {
  if (valor === undefined || valor === null) return null;
  if (typeof valor !== 'string') throw erroHttp(400, codigo);
  const limpo = valor.trim();
  if (limpo.length > maximo) throw erroHttp(400, codigo);
  return limpo || null;
}

function lerDiario(corpo) {
  const descricao = textoOpcional(corpo?.descricao, 500, 'diario_descricao_invalida');
  const produtos_usados = textoOpcional(corpo?.produtos_usados, 255, 'diario_produtos_invalidos');
  const observacoes = textoOpcional(corpo?.observacoes, 500, 'diario_observacoes_invalidas');

  if (!descricao && (produtos_usados || observacoes)) throw erroHttp(400, 'diario_sem_descricao');
  return descricao ? { descricao, produtos_usados, observacoes } : null;
}

async function concluir(req, res, next) {
  try {
    const idMarcacao = idPositivo(req.params.idMarcacao, 'marcacao_invalida');
    const diario = lerDiario(req.body);
    await Marcacao.concluir(idMarcacao, diario);
    res.json({ id_marcacao: idMarcacao, estado: 'concluida', com_diario: Boolean(diario) });
  } catch (erro) {
    next(erro);
  }
}

async function falta(req, res, next) {
  try {
    const idMarcacao = idPositivo(req.params.idMarcacao, 'marcacao_invalida');
    await Marcacao.marcarFalta(idMarcacao);
    res.json({ id_marcacao: idMarcacao, estado: 'falta' });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { concluir, falta };
