const pool = require('../config/db');

async function doBarbeiro(idBarbeiro) {
  const [linhas] = await pool.execute(
    `SELECT u.id_utilizador AS id_cliente,
            u.nome,
            u.telefone,
            SUM(m.estado = 'concluida')                                   AS visitas,
            SUM(m.estado = 'falta')                                       AS faltas,
            DATE_FORMAT(MAX(CASE WHEN m.estado = 'concluida' THEN m.inicio END), '%Y-%m-%d') AS ultima_visita,
            DATE_FORMAT(MIN(CASE WHEN m.estado = 'confirmada' AND m.inicio > NOW() THEN m.inicio END), '%Y-%m-%d %H:%i') AS proxima_marcacao
     FROM marcacao m
     JOIN utilizador u ON u.id_utilizador = m.id_cliente
     WHERE m.id_barbeiro = ? AND m.estado <> 'cancelada'
     GROUP BY u.id_utilizador, u.nome, u.telefone
     ORDER BY u.nome`,
    [idBarbeiro]
  );
  return linhas;
}

async function dados(idCliente) {
  const [linhas] = await pool.execute(
    `SELECT id_utilizador AS id_cliente, nome, email, telefone
     FROM utilizador
     WHERE id_utilizador = ? AND perfil = 'cliente'`,
    [idCliente]
  );
  return linhas[0] || null;
}

async function historico(idBarbeiro, idCliente, idioma) {
  const [linhas] = await pool.execute(
    `SELECT m.id_marcacao,
            DATE_FORMAT(m.inicio, '%Y-%m-%d %H:%i') AS inicio,
            m.duracao_min,
            m.preco,
            m.estado,
            ${idioma === 'en' ? 's.nome_en' : 's.nome_pt'} AS servico,
            d.descricao,
            d.produtos_usados,
            d.observacoes
     FROM marcacao m
     JOIN servico s ON s.id_servico = m.id_servico
     LEFT JOIN diario_atendimento d ON d.id_marcacao = m.id_marcacao
     WHERE m.id_barbeiro = ? AND m.id_cliente = ? AND m.estado <> 'cancelada'
     ORDER BY m.inicio DESC
     LIMIT 50`,
    [idBarbeiro, idCliente]
  );
  return linhas;
}

async function duracoes(idBarbeiro, idCliente, idioma) {
  const [linhas] = await pool.execute(
    `SELECT s.id_servico,
            ${idioma === 'en' ? 's.nome_en' : 's.nome_pt'} AS servico,
            s.duracao_base_min,
            dc.duracao_min AS duracao_personalizada
     FROM servico s
     JOIN barbeiro b ON b.id_barbearia = s.id_barbearia
     LEFT JOIN duracao_cliente dc
            ON dc.id_servico = s.id_servico
           AND dc.id_barbeiro = b.id_barbeiro
           AND dc.id_cliente = ?
     WHERE b.id_barbeiro = ? AND s.ativo = TRUE
     ORDER BY s.id_servico`,
    [idCliente, idBarbeiro]
  );
  return linhas;
}

async function definirDuracao(idBarbeiro, idCliente, idServico, minutos) {
  if (minutos === null) {
    await pool.execute(
      `DELETE FROM duracao_cliente WHERE id_barbeiro = ? AND id_cliente = ? AND id_servico = ?`,
      [idBarbeiro, idCliente, idServico]
    );
    return;
  }
  await pool.execute(
    `INSERT INTO duracao_cliente (id_barbeiro, id_cliente, id_servico, duracao_min)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE duracao_min = VALUES(duracao_min)`,
    [idBarbeiro, idCliente, idServico, minutos]
  );
}

async function temRelacao(idBarbeiro, idCliente) {
  const [linhas] = await pool.execute(
    'SELECT 1 FROM marcacao WHERE id_barbeiro = ? AND id_cliente = ? LIMIT 1',
    [idBarbeiro, idCliente]
  );
  return linhas.length > 0;
}

module.exports = { doBarbeiro, dados, historico, duracoes, definirDuracao, temRelacao };
