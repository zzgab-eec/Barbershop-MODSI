const pool = require('../config/db');

async function horasLivres(idBarbeiro, data, duracao, ignorarMarcacao = 0, idCliente = 0) {
  const [linhas] = await pool.query(
    `WITH RECURSIVE grelha (t) AS (
       SELECT 0
       UNION ALL
       SELECT t + 15 FROM grelha WHERE t + 15 < 24 * 60
     ),
     candidatos AS (
       SELECT TIMESTAMPADD(MINUTE, g.t, TIMESTAMP(?))          AS inicio,
              TIMESTAMPADD(MINUTE, g.t + ?, TIMESTAMP(?))     AS fim
       FROM grelha g
       JOIN horario_barbeiro h
         ON h.id_barbeiro = ?
        AND h.dia_semana  = WEEKDAY(?) + 1
        AND g.t >= TIME_TO_SEC(h.hora_inicio) / 60
        AND g.t + ? <= TIME_TO_SEC(h.hora_fim) / 60
     )
     SELECT DISTINCT DATE_FORMAT(c.inicio, '%H:%i') AS hora
     FROM candidatos c
     WHERE c.inicio > NOW()
       AND NOT EXISTS (SELECT 1 FROM marcacao m
                       WHERE m.id_barbeiro = ?
                         AND m.id_marcacao <> ?
                         AND m.estado IN ('confirmada', 'concluida')
                         AND m.inicio < c.fim AND m.fim > c.inicio)
       AND NOT EXISTS (SELECT 1 FROM ausencia a
                       WHERE a.id_barbeiro = ?
                         AND a.inicio < c.fim AND a.fim > c.inicio)
       AND NOT EXISTS (SELECT 1 FROM marcacao mc
                       WHERE mc.id_cliente = ?
                         AND mc.id_marcacao <> ?
                         AND mc.estado = 'confirmada'
                         AND mc.inicio < c.fim AND mc.fim > c.inicio)
     ORDER BY hora`,
    [data, duracao, data, idBarbeiro, data, duracao, idBarbeiro, ignorarMarcacao, idBarbeiro, idCliente || 0, ignorarMarcacao]
  );
  return linhas.map((l) => l.hora);
}

async function verificarEncaixe(ligacao, { idBarbeiro, idCliente, inicio, duracao, ignorarMarcacao = 0 }) {
  const [[tempo]] = await ligacao.query(
    `SELECT ? + INTERVAL ? MINUTE                         AS fim,
            ? > NOW()                                     AS futuro,
            DATE(?) <= CURDATE() + INTERVAL 60 DAY        AS dentro_limite,
            DATE(?) = DATE(? + INTERVAL ? MINUTE)         AS mesmo_dia`,
    [inicio, duracao, inicio, inicio, inicio, inicio, duracao]
  );
  if (!tempo.futuro || !tempo.dentro_limite || !tempo.mesmo_dia) return { ok: false, motivo: 'horario_indisponivel' };
  const fim = tempo.fim;

  const [horario] = await ligacao.query(
    `SELECT 1 FROM horario_barbeiro
     WHERE id_barbeiro = ? AND dia_semana = WEEKDAY(?) + 1
       AND hora_inicio <= TIME(?) AND hora_fim >= TIME(?)
     LIMIT 1`,
    [idBarbeiro, inicio, inicio, fim]
  );
  if (!horario.length) return { ok: false, motivo: 'horario_indisponivel' };

  const [ocupado] = await ligacao.query(
    `SELECT 1 FROM marcacao
     WHERE id_barbeiro = ? AND id_marcacao <> ?
       AND estado IN ('confirmada', 'concluida')
       AND inicio < ? AND fim > ?
     LIMIT 1`,
    [idBarbeiro, ignorarMarcacao, fim, inicio]
  );
  if (ocupado.length) return { ok: false, motivo: 'horario_indisponivel' };

  const [ausente] = await ligacao.query(
    'SELECT 1 FROM ausencia WHERE id_barbeiro = ? AND inicio < ? AND fim > ? LIMIT 1',
    [idBarbeiro, fim, inicio]
  );
  if (ausente.length) return { ok: false, motivo: 'horario_indisponivel' };

  const [doCliente] = await ligacao.query(
    `SELECT 1 FROM marcacao
     WHERE id_cliente = ? AND id_marcacao <> ? AND estado = 'confirmada'
       AND inicio < ? AND fim > ?
     LIMIT 1`,
    [idCliente, ignorarMarcacao, fim, inicio]
  );
  if (doCliente.length) return { ok: false, motivo: 'cliente_ja_tem_marcacao' };

  return { ok: true, fim };
}

async function ausencias(idBarbeiro) {
  const [linhas] = await pool.execute(
    `SELECT id_ausencia,
            DATE_FORMAT(inicio, '%Y-%m-%d %H:%i') AS inicio,
            DATE_FORMAT(fim, '%Y-%m-%d %H:%i')    AS fim,
            motivo,
            fim < NOW() AS passada
     FROM ausencia
     WHERE id_barbeiro = ? AND fim >= NOW() - INTERVAL 60 DAY
     ORDER BY inicio`,
    [idBarbeiro]
  );
  return linhas.map((a) => ({ ...a, passada: Boolean(a.passada) }));
}

async function criarAusencia(idBarbeiro, inicio, fim, motivo) {
  const ligacao = await pool.getConnection();
  try {
    await ligacao.beginTransaction();
    await ligacao.execute('SELECT id_barbeiro FROM barbeiro WHERE id_barbeiro = ? FOR UPDATE', [idBarbeiro]);
    const [conflitos] = await ligacao.execute(
      `SELECT COUNT(*) AS total FROM marcacao
       WHERE id_barbeiro = ? AND estado = 'confirmada' AND inicio < ? AND fim > ?`,
      [idBarbeiro, fim, inicio]
    );
    if (Number(conflitos[0].total) > 0) {
      await ligacao.rollback();
      return { conflitos: Number(conflitos[0].total) };
    }
    const [sobrepostas] = await ligacao.execute(
      'SELECT COUNT(*) AS total FROM ausencia WHERE id_barbeiro = ? AND inicio < ? AND fim > ?',
      [idBarbeiro, fim, inicio]
    );
    if (Number(sobrepostas[0].total) > 0) {
      await ligacao.rollback();
      return { sobreposta: true };
    }
    const [resultado] = await ligacao.execute(
      'INSERT INTO ausencia (id_barbeiro, inicio, fim, motivo) VALUES (?, ?, ?, ?)',
      [idBarbeiro, inicio, fim, motivo]
    );
    await ligacao.commit();
    return { id: resultado.insertId };
  } catch (erro) {
    await ligacao.rollback();
    throw erro;
  } finally {
    ligacao.release();
  }
}

async function apagarAusencia(idBarbeiro, idAusencia) {
  const [resultado] = await pool.execute(
    'DELETE FROM ausencia WHERE id_ausencia = ? AND id_barbeiro = ? AND fim > NOW()',
    [idAusencia, idBarbeiro]
  );
  return resultado.affectedRows > 0;
}

module.exports = { horasLivres, verificarEncaixe, ausencias, criarAusencia, apagarAusencia };
