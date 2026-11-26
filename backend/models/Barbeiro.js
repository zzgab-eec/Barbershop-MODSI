// Model: barbeiros ativos, com o nome que está na tabela "utilizador".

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

module.exports = { listarAtivos };
