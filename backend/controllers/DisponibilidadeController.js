const Barbeiro = require('../models/Barbeiro');
const Servico = require('../models/Servico');
const Disponibilidade = require('../models/Disponibilidade');
const Marcacao = require('../models/Marcacao');
const { registarAtividade } = require('../models/Atividade');
const { erroHttp, idPositivo } = require('../middlewares/erros');
const { lerData, lerDataHora, somarDias, hojeISO, textoOpcional } = require('../utils/validar');

async function horasLivres(req, res, next) {
  try {
    const idBarbeiro = idPositivo(req.params.idBarbeiro, 'barbeiro_invalido');
    const data = lerData(req.query.data);
    const hoje = hojeISO();
    if (data < hoje || data > somarDias(hoje, 60)) throw erroHttp(400, 'data_fora_do_intervalo');

    const barbeiro = await Barbeiro.dadosAcesso(idBarbeiro);
    if (!barbeiro || !barbeiro.aceita_marcacoes) throw erroHttp(404, 'barbeiro_inexistente');

    const idCliente = req.utilizador?.perfil === 'cliente' ? req.utilizador.id_utilizador : null;

    if (req.query.ignorar_marcacao !== undefined) {
      if (!idCliente) throw erroHttp(401, 'nao_autenticado');
      const idMarcacao = idPositivo(req.query.ignorar_marcacao, 'marcacao_invalida');
      const marcacao = await Marcacao.paraReagendar(idMarcacao, idCliente);
      if (!marcacao || marcacao.id_barbeiro !== idBarbeiro) throw erroHttp(404, 'marcacao_inexistente');
      const horas = await Disponibilidade.horasLivres(idBarbeiro, data, marcacao.duracao_min, idMarcacao, idCliente);
      return res.json({
        data,
        id_barbeiro: idBarbeiro,
        id_servico: marcacao.id_servico,
        duracao_min: marcacao.duracao_min,
        personalizada: false,
        horas,
      });
    }

    const idServico = idPositivo(req.query.id_servico, 'servico_invalido');
    const servico = await Servico.paraMarcacao(idServico, idBarbeiro, idCliente);
    if (!servico) throw erroHttp(404, 'servico_inexistente');

    const horas = await Disponibilidade.horasLivres(idBarbeiro, data, servico.duracao_min, 0, idCliente);
    res.json({
      data,
      id_barbeiro: idBarbeiro,
      id_servico: idServico,
      duracao_min: servico.duracao_min,
      personalizada: servico.personalizada,
      horas,
    });
  } catch (erro) {
    next(erro);
  }
}

async function listarAusencias(req, res, next) {
  try {
    res.json(await Disponibilidade.ausencias(req.barbeiro.id_barbeiro));
  } catch (erro) {
    next(erro);
  }
}

async function criarAusencia(req, res, next) {
  try {
    const idBarbeiro = req.barbeiro.id_barbeiro;
    const inicio = lerDataHora(req.body?.inicio, 'ausencia_datas_invalidas').sql;
    const fim = lerDataHora(req.body?.fim, 'ausencia_datas_invalidas').sql;
    if (fim <= inicio) throw erroHttp(400, 'ausencia_intervalo_invertido');
    const motivo = textoOpcional(req.body?.motivo, 150, 'ausencia_motivo_invalido');

    if (fim <= `${hojeISO()} 00:00:00`) throw erroHttp(400, 'ausencia_no_passado');
    const resultado = await Disponibilidade.criarAusencia(idBarbeiro, inicio, fim, motivo);
    if (resultado.conflitos) throw erroHttp(409, 'ausencia_com_marcacoes');
    if (resultado.sobreposta) throw erroHttp(409, 'ausencia_sobreposta');

    await registarAtividade(req, 'ausencia_criada', `barbeiro ${idBarbeiro}: ${inicio} a ${fim}`);
    res.status(201).json({ id_ausencia: resultado.id });
  } catch (erro) {
    next(erro);
  }
}

async function apagarAusencia(req, res, next) {
  try {
    const idBarbeiro = req.barbeiro.id_barbeiro;
    const idAusencia = idPositivo(req.params.idAusencia, 'ausencia_invalida');
    if (!(await Disponibilidade.apagarAusencia(idBarbeiro, idAusencia))) throw erroHttp(404, 'ausencia_inexistente');
    await registarAtividade(req, 'ausencia_apagada', `barbeiro ${idBarbeiro}: #${idAusencia}`);
    res.json({ id_ausencia: idAusencia, apagada: true });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { horasLivres, listarAusencias, criarAusencia, apagarAusencia };
