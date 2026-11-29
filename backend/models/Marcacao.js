const pool = require('../config/db');
const { erroHttp } = require('../middlewares/erros');

async function bloquearParaFechar(ligacao, idMarcacao) {
  const [linhas] = await ligacao.execute(
    `SELECT id_marcacao, estado, inicio <= NOW() AS ja_comecou
     FROM marcacao
     WHERE id_marcacao = ?
     FOR UPDATE`,
    [idMarcacao]
  );
  const marcacao = linhas[0];
  if (!marcacao) throw erroHttp(404, 'marcacao_inexistente');
  if (marcacao.estado !== 'confirmada') throw erroHttp(409, 'marcacao_ja_fechada');
  if (!marcacao.ja_comecou) throw erroHttp(409, 'marcacao_ainda_nao_comecou');
}

async function concluir(idMarcacao, diario) {
  const ligacao = await pool.getConnection();
  try {
    await ligacao.beginTransaction();
    await bloquearParaFechar(ligacao, idMarcacao);

    await ligacao.execute(
      `UPDATE marcacao SET estado = 'concluida' WHERE id_marcacao = ?`,
      [idMarcacao]
    );

    if (diario) {
      await ligacao.execute(
        `INSERT INTO diario_atendimento (id_marcacao, descricao, produtos_usados, observacoes)
         VALUES (?, ?, ?, ?)`,
        [idMarcacao, diario.descricao, diario.produtos_usados, diario.observacoes]
      );
    }

    await ligacao.commit();
  } catch (erro) {
    await ligacao.rollback();
    throw erro;
  } finally {
    ligacao.release();
  }
}

async function marcarFalta(idMarcacao) {
  const ligacao = await pool.getConnection();
  try {
    await ligacao.beginTransaction();
    await bloquearParaFechar(ligacao, idMarcacao);
    await ligacao.execute(
      `UPDATE marcacao SET estado = 'falta' WHERE id_marcacao = ?`,
      [idMarcacao]
    );
    await ligacao.commit();
  } catch (erro) {
    await ligacao.rollback();
    throw erro;
  } finally {
    ligacao.release();
  }
}

module.exports = { concluir, marcarFalta };
