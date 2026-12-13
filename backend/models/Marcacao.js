const pool = require('../config/db');
const Barbeiro = require('./Barbeiro');
const Servico = require('./Servico');
const Disponibilidade = require('./Disponibilidade');
const { registarAtividade } = require('./Atividade');
const { erroHttp } = require('../middlewares/erros');
const { podeGerirBarbeiro } = require('../middlewares/acesso');

const MAX_MARCACOES_FUTURAS = 3;
const LIMITE_HISTORICO = 100;

async function emTransacao(trabalho) {
  const ligacao = await pool.getConnection();
  try {
    await ligacao.beginTransaction();
    const resultado = await trabalho(ligacao);
    await ligacao.commit();
    return resultado;
  } catch (erro) {
    await ligacao.rollback();
    throw erro;
  } finally {
    ligacao.release();
  }
}

async function bloquearParaFechar(ligacao, idMarcacao, utilizador) {
  const [linhas] = await ligacao.execute(
    `SELECT id_marcacao, id_barbeiro, estado, inicio <= NOW() AS ja_comecou
     FROM marcacao
     WHERE id_marcacao = ?
     FOR UPDATE`,
    [idMarcacao]
  );
  const marcacao = linhas[0];
  if (!marcacao) throw erroHttp(404, 'marcacao_inexistente');
  const barbeiro = await Barbeiro.dadosAcesso(marcacao.id_barbeiro, ligacao);
  if (!podeGerirBarbeiro(utilizador, barbeiro)) throw erroHttp(404, 'marcacao_inexistente');
  if (marcacao.estado !== 'confirmada') throw erroHttp(409, 'marcacao_ja_fechada');
  if (!marcacao.ja_comecou) throw erroHttp(409, 'marcacao_ainda_nao_comecou');
}

function concluir(req, idMarcacao, diario) {
  return emTransacao(async (ligacao) => {
    await bloquearParaFechar(ligacao, idMarcacao, req.utilizador);
    await ligacao.execute(`UPDATE marcacao SET estado = 'concluida' WHERE id_marcacao = ?`, [idMarcacao]);
    if (diario) {
      await ligacao.execute(
        `INSERT INTO diario_atendimento (id_marcacao, descricao, produtos_usados, observacoes)
         VALUES (?, ?, ?, ?)`,
        [idMarcacao, diario.descricao, diario.produtos_usados, diario.observacoes]
      );
    }
    await registarAtividade(req, 'marcacao_concluida', `#${idMarcacao}`, ligacao);
  });
}

function marcarFalta(req, idMarcacao) {
  return emTransacao(async (ligacao) => {
    await bloquearParaFechar(ligacao, idMarcacao, req.utilizador);
    await ligacao.execute(`UPDATE marcacao SET estado = 'falta' WHERE id_marcacao = ?`, [idMarcacao]);
    await registarAtividade(req, 'marcacao_falta', `#${idMarcacao}`, ligacao);
  });
}

function criar(req, { idBarbeiro, idServico, inicio, notas }) {
  const idCliente = req.utilizador.id_utilizador;
  return emTransacao(async (ligacao) => {
    if (!(await Barbeiro.bloquear(ligacao, idBarbeiro))) throw erroHttp(404, 'barbeiro_inexistente');
    await ligacao.execute('SELECT id_utilizador FROM utilizador WHERE id_utilizador = ? FOR UPDATE', [idCliente]);
    const [[ativas]] = await ligacao.execute(
      `SELECT COUNT(*) AS total FROM marcacao
       WHERE id_cliente = ? AND estado = 'confirmada' AND inicio >= NOW()`,
      [idCliente]
    );
    if (Number(ativas.total) >= MAX_MARCACOES_FUTURAS) throw erroHttp(409, 'limite_marcacoes');
    const servico = await Servico.paraMarcacao(idServico, idBarbeiro, idCliente, ligacao);
    if (!servico) throw erroHttp(404, 'servico_inexistente');

    const encaixe = await Disponibilidade.verificarEncaixe(ligacao, {
      idBarbeiro,
      idCliente,
      inicio,
      duracao: servico.duracao_min,
    });
    if (!encaixe.ok) throw erroHttp(409, encaixe.motivo);

    const [resultado] = await ligacao.execute(
      `INSERT INTO marcacao (id_cliente, id_barbeiro, id_servico, inicio, fim, duracao_min, preco, notas_cliente)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [idCliente, idBarbeiro, idServico, inicio, encaixe.fim, servico.duracao_min, servico.preco, notas]
    );
    await registarAtividade(req, 'marcacao_criada', `#${resultado.insertId} barbeiro ${idBarbeiro} ${inicio}`, ligacao);
    return { id_marcacao: resultado.insertId, inicio, fim: encaixe.fim, duracao_min: servico.duracao_min, preco: servico.preco };
  });
}

async function bloquearDoCliente(ligacao, idMarcacao, idCliente) {
  const [linhas] = await ligacao.execute(
    `SELECT id_marcacao, id_barbeiro, duracao_min, estado,
            inicio > NOW() + INTERVAL 2 HOUR AS a_tempo
     FROM marcacao
     WHERE id_marcacao = ? AND id_cliente = ?
     FOR UPDATE`,
    [idMarcacao, idCliente]
  );
  const marcacao = linhas[0];
  if (!marcacao) throw erroHttp(404, 'marcacao_inexistente');
  if (marcacao.estado !== 'confirmada') throw erroHttp(409, 'marcacao_ja_fechada');
  if (!marcacao.a_tempo) throw erroHttp(409, 'fora_do_prazo');
  return marcacao;
}

async function idBarbeiroDe(idMarcacao, idCliente) {
  const [linhas] = await pool.execute(
    'SELECT id_barbeiro FROM marcacao WHERE id_marcacao = ? AND id_cliente = ?',
    [idMarcacao, idCliente]
  );
  if (!linhas[0]) throw erroHttp(404, 'marcacao_inexistente');
  return linhas[0].id_barbeiro;
}

async function reagendar(req, idMarcacao, inicio) {
  const idCliente = req.utilizador.id_utilizador;
  const idBarbeiro = await idBarbeiroDe(idMarcacao, idCliente);
  return emTransacao(async (ligacao) => {
    if (!(await Barbeiro.bloquear(ligacao, idBarbeiro))) throw erroHttp(409, 'horario_indisponivel');
    await ligacao.execute('SELECT id_utilizador FROM utilizador WHERE id_utilizador = ? FOR UPDATE', [idCliente]);
    const marcacao = await bloquearDoCliente(ligacao, idMarcacao, idCliente);

    const encaixe = await Disponibilidade.verificarEncaixe(ligacao, {
      idBarbeiro: marcacao.id_barbeiro,
      idCliente,
      inicio,
      duracao: marcacao.duracao_min,
      ignorarMarcacao: idMarcacao,
    });
    if (!encaixe.ok) throw erroHttp(409, encaixe.motivo);

    await ligacao.execute('UPDATE marcacao SET inicio = ?, fim = ? WHERE id_marcacao = ?', [inicio, encaixe.fim, idMarcacao]);
    await registarAtividade(req, 'marcacao_reagendada', `#${idMarcacao} para ${inicio}`, ligacao);
    return { id_marcacao: idMarcacao, inicio, fim: encaixe.fim };
  });
}

function cancelar(req, idMarcacao) {
  const idCliente = req.utilizador.id_utilizador;
  return emTransacao(async (ligacao) => {
    await bloquearDoCliente(ligacao, idMarcacao, idCliente);
    await ligacao.execute(`UPDATE marcacao SET estado = 'cancelada' WHERE id_marcacao = ?`, [idMarcacao]);
    await registarAtividade(req, 'marcacao_cancelada', `#${idMarcacao}`, ligacao);
  });
}

function avaliar(req, idMarcacao, { classificacao, comentario }) {
  const idCliente = req.utilizador.id_utilizador;
  return emTransacao(async (ligacao) => {
    const [linhas] = await ligacao.execute(
      'SELECT estado FROM marcacao WHERE id_marcacao = ? AND id_cliente = ? FOR UPDATE',
      [idMarcacao, idCliente]
    );
    if (!linhas[0]) throw erroHttp(404, 'marcacao_inexistente');
    if (linhas[0].estado !== 'concluida') throw erroHttp(409, 'marcacao_nao_concluida');
    try {
      await ligacao.execute(
        'INSERT INTO avaliacao (id_marcacao, classificacao, comentario) VALUES (?, ?, ?)',
        [idMarcacao, classificacao, comentario]
      );
    } catch (erro) {
      if (erro.code === 'ER_DUP_ENTRY') throw erroHttp(409, 'marcacao_ja_avaliada');
      throw erro;
    }
    await registarAtividade(req, 'marcacao_avaliada', `#${idMarcacao} ${classificacao}/5`, ligacao);
  });
}

async function doCliente(idCliente, idioma) {
  const colunas = `m.id_marcacao,
            DATE_FORMAT(m.inicio, '%Y-%m-%d %H:%i') AS inicio,
            DATE_FORMAT(m.fim, '%Y-%m-%d %H:%i')    AS fim,
            m.duracao_min,
            m.preco,
            CASE WHEN m.estado = 'confirmada' AND m.inicio < NOW() THEN 'por_fechar' ELSE m.estado END AS estado,
            m.notas_cliente,
            m.id_servico,
            ${idioma === 'en' ? 's.nome_en' : 's.nome_pt'} AS servico,
            m.id_barbeiro,
            ub.nome AS barbeiro,
            (m.estado = 'confirmada' AND m.inicio > NOW() + INTERVAL 2 HOUR) AS pode_alterar,
            av.classificacao AS avaliacao,
            av.comentario AS comentario_avaliacao
     FROM marcacao m
     JOIN servico s     ON s.id_servico = m.id_servico
     JOIN barbeiro b    ON b.id_barbeiro = m.id_barbeiro
     JOIN utilizador ub ON ub.id_utilizador = b.id_utilizador
     LEFT JOIN avaliacao av ON av.id_marcacao = m.id_marcacao`;
  const [futuras] = await pool.execute(
    `SELECT ${colunas}
     WHERE m.id_cliente = ? AND m.estado = 'confirmada' AND m.inicio >= NOW()
     ORDER BY m.inicio`,
    [idCliente]
  );
  const [historico] = await pool.execute(
    `SELECT ${colunas}
     WHERE m.id_cliente = ? AND NOT (m.estado = 'confirmada' AND m.inicio >= NOW())
     ORDER BY m.inicio DESC
     LIMIT ${LIMITE_HISTORICO}`,
    [idCliente]
  );
  const [[contagem]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM marcacao
     WHERE id_cliente = ? AND NOT (estado = 'confirmada' AND inicio >= NOW())`,
    [idCliente]
  );
  const limpar = (m) => ({ ...m, pode_alterar: Boolean(m.pode_alterar) });
  return {
    futuras: futuras.map(limpar),
    historico: historico.map(limpar),
    historico_total: Number(contagem.total),
  };
}

async function paraReagendar(idMarcacao, idCliente) {
  const [linhas] = await pool.execute(
    `SELECT id_marcacao, id_barbeiro, id_servico, duracao_min
     FROM marcacao
     WHERE id_marcacao = ? AND id_cliente = ? AND estado = 'confirmada'`,
    [idMarcacao, idCliente]
  );
  return linhas[0] || null;
}

module.exports = { concluir, marcarFalta, criar, reagendar, cancelar, avaliar, doCliente, paraReagendar };
