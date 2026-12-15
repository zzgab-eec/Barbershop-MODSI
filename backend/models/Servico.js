const pool = require('../config/db');

async function listarAtivos(idBarbearia, idioma) {
  const en = idioma === 'en';
  const [linhas] = await pool.execute(
    `SELECT id_servico,
            ${en ? 'nome_en' : 'nome_pt'}           AS nome,
            ${en ? 'descricao_en' : 'descricao_pt'} AS descricao,
            duracao_base_min,
            preco, foto
     FROM servico
     WHERE id_barbearia = ? AND ativo = TRUE
     ORDER BY id_servico`,
    [idBarbearia]
  );
  return linhas;
}

async function paraMarcacao(idServico, idBarbeiro, idCliente, ligacao = pool) {
  const [linhas] = await ligacao.execute(
    `SELECT s.id_servico,
            s.preco,
            s.duracao_base_min,
            dc.duracao_min AS duracao_personalizada
     FROM servico s
     JOIN barbeiro b    ON b.id_barbearia = s.id_barbearia
     JOIN utilizador ub ON ub.id_utilizador = b.id_utilizador
     JOIN barbearia ba  ON ba.id_barbearia = b.id_barbearia
     LEFT JOIN duracao_cliente dc
            ON dc.id_servico = s.id_servico
           AND dc.id_barbeiro = b.id_barbeiro
           AND dc.id_cliente = ?
     WHERE s.id_servico = ? AND b.id_barbeiro = ?
       AND s.ativo = TRUE AND b.ativo = TRUE AND ub.ativo = TRUE AND ba.ativa = TRUE`,
    [idCliente ?? 0, idServico, idBarbeiro]
  );
  const s = linhas[0];
  if (!s) return null;
  return {
    id_servico: s.id_servico,
    preco: s.preco,
    duracao_min: s.duracao_personalizada ?? s.duracao_base_min,
    personalizada: s.duracao_personalizada !== null,
  };
}

module.exports = { listarAtivos, paraMarcacao };
