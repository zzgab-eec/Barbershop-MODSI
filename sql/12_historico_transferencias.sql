USE barberflow;

CREATE OR REPLACE VIEW v_agenda_barbeiro AS
SELECT m.id_marcacao,
       m.id_barbeiro,
       ub.nome            AS barbeiro,
       m.id_cliente,
       uc.nome            AS cliente,
       uc.telefone        AS telefone_cliente,
       m.id_servico,
       s.nome_pt          AS servico_pt,
       s.nome_en          AS servico_en,
       m.inicio,
       m.fim,
       m.duracao_min,
       m.preco,
       m.estado,
       m.notas_cliente,
       d.descricao        AS diario_descricao,
       d.observacoes      AS diario_observacoes
FROM marcacao m
JOIN barbeiro b             ON b.id_barbeiro    = m.id_barbeiro
JOIN utilizador ub          ON ub.id_utilizador = b.id_utilizador
JOIN utilizador uc          ON uc.id_utilizador = m.id_cliente
JOIN servico s              ON s.id_servico     = m.id_servico
LEFT JOIN diario_atendimento d ON d.id_marcacao = m.id_marcacao
WHERE m.estado <> 'cancelada';

CREATE OR REPLACE VIEW v_estatisticas_mensais AS
SELECT hs.id_barbearia,
       DATE_FORMAT(m.inicio, '%Y-%m')                                AS mes,
       COUNT(*)                                                      AS total_marcacoes,
       SUM(CASE WHEN m.estado = 'concluida' THEN m.preco ELSE 0 END) AS receita,
       SUM(m.estado = 'falta')                                       AS faltas,
       ROUND(100 * SUM(m.estado = 'falta') / COUNT(*), 1)            AS taxa_faltas_pct
FROM marcacao m
JOIN servico hs ON hs.id_servico=m.id_servico
JOIN barbeiro b ON b.id_barbeiro = m.id_barbeiro
WHERE m.estado <> 'cancelada'
GROUP BY hs.id_barbearia, DATE_FORMAT(m.inicio, '%Y-%m');

CREATE OR REPLACE VIEW v_ocupacao_barbeiro AS
SELECT b.id_barbeiro,
       hs.id_barbearia,
       u.nome                                                   AS barbeiro,
       CONCAT(LEFT(YEARWEEK(m.inicio, 3), 4), '-', RIGHT(YEARWEEK(m.inicio, 3), 2)) AS semana,
       SUM(m.duracao_min)                                       AS minutos_marcados,
       h.minutos_disponiveis,
       ROUND(100 * SUM(m.duracao_min) / h.minutos_disponiveis, 1) AS ocupacao_pct
FROM marcacao m
JOIN servico hs ON hs.id_servico=m.id_servico
JOIN barbeiro b   ON b.id_barbeiro   = m.id_barbeiro
JOIN utilizador u ON u.id_utilizador = b.id_utilizador
JOIN (
      SELECT id_barbeiro,
             SUM(TIME_TO_SEC(TIMEDIFF(hora_fim, hora_inicio))) DIV 60 AS minutos_disponiveis
      FROM horario_barbeiro
      GROUP BY id_barbeiro
     ) h ON h.id_barbeiro = b.id_barbeiro
WHERE m.estado IN ('confirmada', 'concluida')
GROUP BY b.id_barbeiro, hs.id_barbearia, u.nome, CONCAT(LEFT(YEARWEEK(m.inicio, 3), 4), '-', RIGHT(YEARWEEK(m.inicio, 3), 2)), h.minutos_disponiveis;

CREATE OR REPLACE VIEW v_servicos_populares AS
SELECT s.id_servico,
       s.id_barbearia,
       s.nome_pt,
       s.nome_en,
       COUNT(m.id_marcacao)                                          AS total,
       COALESCE(SUM(CASE WHEN m.estado = 'concluida' THEN m.preco END), 0) AS receita
FROM servico s
LEFT JOIN marcacao m
       ON m.id_servico = s.id_servico
      AND m.estado <> 'cancelada'
GROUP BY s.id_servico, s.id_barbearia, s.nome_pt, s.nome_en;
