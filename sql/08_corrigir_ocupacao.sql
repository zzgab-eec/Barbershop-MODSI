USE barberflow;
CREATE OR REPLACE VIEW v_ocupacao_barbeiro AS
SELECT b.id_barbeiro,
       b.id_barbearia,
       u.nome                                                   AS barbeiro,
       CONCAT(LEFT(YEARWEEK(m.inicio, 3), 4), '-', RIGHT(YEARWEEK(m.inicio, 3), 2)) AS semana,
       SUM(m.duracao_min)                                       AS minutos_marcados,
       h.minutos_disponiveis,
       ROUND(100 * SUM(m.duracao_min) / h.minutos_disponiveis, 1) AS ocupacao_pct
FROM marcacao m
JOIN barbeiro b   ON b.id_barbeiro   = m.id_barbeiro
JOIN utilizador u ON u.id_utilizador = b.id_utilizador
JOIN (
      SELECT id_barbeiro,
             SUM(TIME_TO_SEC(TIMEDIFF(hora_fim, hora_inicio))) DIV 60 AS minutos_disponiveis
      FROM horario_barbeiro
      GROUP BY id_barbeiro
     ) h ON h.id_barbeiro = b.id_barbeiro
WHERE m.estado IN ('confirmada', 'concluida')
GROUP BY b.id_barbeiro, b.id_barbearia, u.nome, CONCAT(LEFT(YEARWEEK(m.inicio, 3), 4), '-', RIGHT(YEARWEEK(m.inicio, 3), 2)), h.minutos_disponiveis;
