const pool = require('../config/db');

async function doIntervalo(idBarbeiro, dataInicio, dias, idioma) {
  const [linhas] = await pool.execute(
    `SELECT id_marcacao,
            DATE_FORMAT(inicio, '%Y-%m-%d') AS data,
            DATE_FORMAT(inicio, '%H:%i')    AS hora_inicio,
            DATE_FORMAT(fim, '%H:%i')       AS hora_fim,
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
     WHERE id_barbeiro = ? AND inicio >= ? AND inicio < ? + INTERVAL ? DAY
     ORDER BY inicio`,
    [idBarbeiro, dataInicio, dataInicio, String(dias)]
  );
  return linhas;
}

async function doDia(idBarbeiro, data, idioma) {
  const linhas = await doIntervalo(idBarbeiro, data, 1, idioma);
  return linhas.map(({ data: _data, ...resto }) => resto);
}

module.exports = { doIntervalo, doDia };
