const pool = require('../config/db');

async function doBarbeiro(idBarbeiro) {
  const [linhas] = await pool.execute(
    `SELECT dia_semana,
            TIME_FORMAT(hora_inicio, '%H:%i') AS hora_inicio,
            TIME_FORMAT(hora_fim, '%H:%i')    AS hora_fim
     FROM horario_barbeiro
     WHERE id_barbeiro = ?
     ORDER BY dia_semana, hora_inicio`,
    [idBarbeiro]
  );
  return linhas;
}

async function substituir(ligacao, idBarbeiro, blocos) {
  await ligacao.execute('DELETE FROM horario_barbeiro WHERE id_barbeiro = ?', [idBarbeiro]);
  for (const bloco of blocos) {
    await ligacao.execute(
      'INSERT INTO horario_barbeiro (id_barbeiro, dia_semana, hora_inicio, hora_fim) VALUES (?, ?, ?, ?)',
      [idBarbeiro, bloco.dia_semana, bloco.hora_inicio, bloco.hora_fim]
    );
  }
  const [[fora]] = await ligacao.execute(
    `SELECT COUNT(*) AS total
     FROM marcacao m
     WHERE m.id_barbeiro = ?
       AND m.estado = 'confirmada'
       AND m.inicio >= NOW()
       AND NOT EXISTS (SELECT 1 FROM horario_barbeiro h
                       WHERE h.id_barbeiro = m.id_barbeiro
                         AND h.dia_semana = WEEKDAY(m.inicio) + 1
                         AND h.hora_inicio <= TIME(m.inicio)
                         AND h.hora_fim >= TIME(m.fim)
                         AND DATE(m.fim) = DATE(m.inicio))`,
    [idBarbeiro]
  );
  return Number(fora.total);
}

module.exports = { doBarbeiro, substituir };
