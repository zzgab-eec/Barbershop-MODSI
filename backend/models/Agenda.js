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
            diario_descricao,
            (estado = 'confirmada' AND inicio <= NOW()) AS comecou
     FROM v_agenda_barbeiro
     WHERE id_barbeiro = ? AND inicio >= ? AND inicio < ? + INTERVAL ? DAY
     ORDER BY inicio`,
    [idBarbeiro, dataInicio, dataInicio, String(dias)]
  );
  return linhas.map((l) => ({ ...l, comecou: Boolean(l.comecou) }));
}

async function navegacao(idBarbeiro, data) {
  const [[linha]] = await pool.execute(
    `SELECT
       (SELECT DATE_FORMAT(MIN(inicio), '%Y-%m-%d') FROM marcacao
        WHERE id_barbeiro = ? AND estado <> 'cancelada' AND inicio >= ? + INTERVAL 1 DAY) AS proximo_dia,
       (SELECT DATE_FORMAT(MAX(inicio), '%Y-%m-%d') FROM marcacao
        WHERE id_barbeiro = ? AND estado <> 'cancelada' AND inicio < ?) AS dia_anterior,
       (SELECT COUNT(*) FROM marcacao
        WHERE id_barbeiro = ? AND estado = 'confirmada' AND inicio < ?) AS por_fechar_antes,
       (SELECT DATE_FORMAT(MAX(inicio), '%Y-%m-%d') FROM marcacao
        WHERE id_barbeiro = ? AND estado = 'confirmada' AND inicio < ?) AS ultimo_por_fechar`,
    [idBarbeiro, data, idBarbeiro, data, idBarbeiro, data, idBarbeiro, data]
  );
  return { ...linha, por_fechar_antes: Number(linha.por_fechar_antes) };
}

async function doDia(idBarbeiro, data, idioma) {
  const linhas = await doIntervalo(idBarbeiro, data, 1, idioma);
  return linhas.map(({ data: _data, ...resto }) => resto);
}

module.exports = { doIntervalo, doDia, navegacao };
