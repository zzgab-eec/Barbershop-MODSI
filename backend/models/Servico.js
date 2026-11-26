// Model: único ficheiro que fala com a tabela "servico".

const pool = require('../config/db');

// Serviços ativos de uma barbearia, com o nome e a descrição no idioma pedido.
async function listarAtivos(idBarbearia, idioma) {
  const en = idioma === 'en';
  const [linhas] = await pool.execute(
    `SELECT id_servico,
            ${en ? 'nome_en' : 'nome_pt'}           AS nome,
            ${en ? 'descricao_en' : 'descricao_pt'} AS descricao,
            duracao_base_min,
            preco
     FROM servico
     WHERE id_barbearia = ? AND ativo = TRUE
     ORDER BY id_servico`,
    [idBarbearia]
  );
  return linhas;
}

module.exports = { listarAtivos };
