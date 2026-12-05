const pool = require('../config/db');

async function listarAtivos(idBarbearia) {
  const [linhas] = await pool.execute(
    `SELECT b.id_barbeiro, u.nome, b.especialidade, b.foto
     FROM barbeiro b
     JOIN utilizador u ON u.id_utilizador = b.id_utilizador
     WHERE b.id_barbearia = ? AND b.ativo = TRUE AND u.ativo = TRUE
     ORDER BY u.nome`,
    [idBarbearia]
  );
  return linhas;
}

async function dadosAcesso(idBarbeiro, ligacao = pool) {
  const [linhas] = await ligacao.execute(
    `SELECT b.id_barbeiro, b.id_barbearia, b.ativo, ba.id_gestor
     FROM barbeiro b
     JOIN barbearia ba ON ba.id_barbearia = b.id_barbearia
     WHERE b.id_barbeiro = ?`,
    [idBarbeiro]
  );
  const b = linhas[0];
  return b ? { ...b, ativo: Boolean(b.ativo) } : null;
}

async function bloquear(ligacao, idBarbeiro) {
  const [linhas] = await ligacao.execute(
    'SELECT id_barbeiro FROM barbeiro WHERE id_barbeiro = ? AND ativo = TRUE FOR UPDATE',
    [idBarbeiro]
  );
  return linhas.length > 0;
}

module.exports = { listarAtivos, dadosAcesso, bloquear };
