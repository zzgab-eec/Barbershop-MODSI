const pool = require('../config/db');
const Horario = require('../models/Horario');
const Barbeiro = require('../models/Barbeiro');
const { registarAtividade } = require('../models/Atividade');
const { erroHttp } = require('../middlewares/erros');

const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MAX_BLOCOS = 28;

function minutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

function lerBlocos(corpo) {
  const blocos = corpo?.blocos;
  if (!Array.isArray(blocos) || blocos.length > MAX_BLOCOS) throw erroHttp(400, 'horario_invalido');
  const lidos = blocos.map((bloco) => {
    const dia = bloco?.dia_semana;
    const inicio = typeof bloco?.hora_inicio === 'string' ? bloco.hora_inicio.trim() : '';
    const fim = typeof bloco?.hora_fim === 'string' ? bloco.hora_fim.trim() : '';
    if (!Number.isInteger(dia) || dia < 1 || dia > 7) throw erroHttp(400, 'horario_invalido');
    if (!HORA.test(inicio) || !HORA.test(fim)) throw erroHttp(400, 'horario_invalido');
    if (minutos(inicio) % 15 !== 0 || minutos(fim) % 15 !== 0) throw erroHttp(400, 'horario_invalido');
    if (minutos(fim) <= minutos(inicio)) throw erroHttp(400, 'horario_bloco_invertido');
    return { dia_semana: dia, hora_inicio: inicio, hora_fim: fim };
  });
  lidos.sort((a, b) => a.dia_semana - b.dia_semana || minutos(a.hora_inicio) - minutos(b.hora_inicio));
  const fundidos = [];
  for (const atual of lidos) {
    const anterior = fundidos[fundidos.length - 1];
    if (anterior && anterior.dia_semana === atual.dia_semana) {
      if (minutos(atual.hora_inicio) < minutos(anterior.hora_fim)) throw erroHttp(400, 'horario_blocos_sobrepostos');
      if (atual.hora_inicio === anterior.hora_fim) {
        anterior.hora_fim = atual.hora_fim;
        continue;
      }
    }
    fundidos.push({ ...atual });
  }
  return fundidos;
}

async function obter(req, res, next) {
  try {
    res.json(await Horario.doBarbeiro(req.barbeiro.id_barbeiro));
  } catch (erro) {
    next(erro);
  }
}

async function guardar(req, res, next) {
  const idBarbeiro = req.barbeiro.id_barbeiro;
  let ligacao;
  try {
    const blocos = lerBlocos(req.body);
    ligacao = await pool.getConnection();
    await ligacao.beginTransaction();
    if (!(await Barbeiro.bloquear(ligacao, idBarbeiro))) throw erroHttp(404, 'barbeiro_inexistente');
    const [[barbearia]] = await ligacao.execute(
      `SELECT TIME_FORMAT(hora_abertura, '%H:%i') AS abertura, TIME_FORMAT(hora_fecho, '%H:%i') AS fecho
       FROM barbearia WHERE id_barbearia = ?`,
      [req.barbeiro.id_barbearia]
    );
    if (blocos.some((b) => b.hora_inicio < barbearia.abertura || b.hora_fim > barbearia.fecho)) {
      const erro = erroHttp(400, 'horario_fora_abertura');
      erro.detalhes = { abertura: barbearia.abertura, fecho: barbearia.fecho };
      throw erro;
    }
    const fora = await Horario.substituir(ligacao, idBarbeiro, blocos);
    if (fora > 0) {
      const erro = erroHttp(409, 'horario_com_marcacoes');
      erro.detalhes = { marcacoes: fora };
      throw erro;
    }
    await registarAtividade(req, 'horario_alterado', `barbeiro ${idBarbeiro}: ${blocos.length} blocos`, ligacao);
    await ligacao.commit();
    res.json(await Horario.doBarbeiro(idBarbeiro));
  } catch (erro) {
    if (ligacao) await ligacao.rollback().catch(() => null);
    next(erro);
  } finally {
    if (ligacao) ligacao.release();
  }
}

module.exports = { obter, guardar };
