const pool = require('../config/db');

async function doDia(idBarbeiro, data, idioma) {
  const [linhas] = await pool.execute(
    `SELECT id_marcacao,
            DATE_FORMAT(inicio, '%H:%i') AS hora_inicio,
            DATE_FORMAT(fim, '%H:%i')    AS hora_fim,
            duracao_min,
            preco,
            estado,
            id_cliente,
            cliente,
            telefone_cliente,
            ${idioma === 'en' ? 'servico_en' : 'servico_pt'} AS servico,
            notas_cliente,
            diario_descricao
     FROM v_agenda_barbeiro
     WHERE id_barbeiro = ? AND inicio >= ? AND inicio < ? + INTERVAL 1 DAY
     ORDER BY inicio`,
    [idBarbeiro, data, data]
  );
  return linhas;
}

module.exports = { doDia };
