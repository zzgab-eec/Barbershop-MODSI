const pool = require('../config/db');
const { erroHttp, idPositivo } = require('../middlewares/erros');
const { registarAtividade } = require('../models/Atividade');

async function executar(req, res, next, tipo) {
  let c;
  try {
    const barbearia = tipo === 'barbearia';
    const id = idPositivo(req.params[barbearia ? 'idBarbearia' : 'idBarbeiro'], barbearia ? 'barbearia_invalida' : 'barbeiro_invalido');
    c = await pool.getConnection();
    await c.beginTransaction();
    // As marcações também bloqueiam o barbeiro antes de verificar a disponibilidade.
    const [equipa] = await c.execute(
      `SELECT id_barbeiro, id_utilizador, removido_em FROM barbeiro
       WHERE ${barbearia ? 'id_barbearia' : 'id_barbeiro'} = ?
       ${barbearia ? '' : 'AND removido_em IS NULL'} ORDER BY id_barbeiro FOR UPDATE`, [id]);
    if (barbearia) {
      const [[alvo]] = await c.execute('SELECT id_barbearia FROM barbearia WHERE id_barbearia = ? AND removido_em IS NULL FOR UPDATE', [id]);
      if (!alvo) throw erroHttp(404, 'barbearia_inexistente');
    } else if (!equipa.length) throw erroHttp(404, 'barbeiro_inexistente');

    const [[futuras]] = await c.execute(
      `SELECT COUNT(*) AS n FROM marcacao m
       JOIN barbeiro b ON b.id_barbeiro = m.id_barbeiro
       JOIN servico s ON s.id_servico = m.id_servico
       WHERE m.estado = 'confirmada' AND m.fim > NOW()
       AND ${barbearia ? '(s.id_barbearia = ? OR b.id_barbearia = ?)' : 'm.id_barbeiro = ?'}`,
      barbearia ? [id, id] : [id]);
    if (Number(futuras.n)) {
      const erro = erroHttp(409, 'remocao_com_marcacoes');
      erro.detalhes = { marcacoes: Number(futuras.n) };
      throw erro;
    }
    if (barbearia && equipa.some(b => !b.removido_em)) {
      throw erroHttp(409, 'remocao_com_barbeiros');
    }
    if (barbearia) {
      await c.execute('UPDATE barbearia SET ativa = FALSE, removido_em = NOW() WHERE id_barbearia = ?', [id]);
    } else {
      await c.execute('UPDATE barbeiro SET ativo = FALSE, removido_em = NOW() WHERE id_barbeiro = ?', [id]);
      await c.execute("UPDATE utilizador SET ativo = FALSE WHERE id_utilizador = ? AND perfil = 'barbeiro'", [equipa[0].id_utilizador]);
    }
    await registarAtividade(req, `${tipo}_removido`, `#${id} (histórico preservado)`, c);
    await c.commit();
    res.json({ removido: true, historico_preservado: true });
  } catch (erro) {
    if (c) await c.rollback().catch(() => null);
    next(erro);
  } finally { c?.release(); }
}

module.exports = {
  barbearia: (req, res, next) => executar(req, res, next, 'barbearia'),
  barbeiro: (req, res, next) => executar(req, res, next, 'barbeiro'),
};
