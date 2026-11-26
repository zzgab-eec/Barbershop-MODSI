-- =====================================================================
-- BarberFlow — 04_queries.sql
-- Queries SQL usadas pela aplicação (secção 5.6) e as três transações
-- (secção 5.5), escritas com variáveis para se poderem testar no
-- MySQL Workbench. Na aplicação, cada @variável passa a um parâmetro "?".
-- Correr depois de 01, 02 e 03. Não altera dados de forma permanente:
-- as transações de exemplo terminam em ROLLBACK.
-- =====================================================================

USE barberflow;

-- As variáveis (@...) passam a usar a mesma regra de comparação de texto
-- (collation) que as tabelas; sem isto o MySQL 8 dá o erro 1267.
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Q1 — Horários livres (UC03, UC07)
-- Inícios possíveis de 15 em 15 minutos dentro do horário do barbeiro,
-- que cabem na duração calculada para aquele cliente e serviço, sem
-- sobrepor marcações nem ausências.
-- ---------------------------------------------------------------------
SET @barbeiro = 1, @cliente = 6, @servico = 1, @dia = '2026-11-24';

SELECT COALESCE(dc.duracao_min, s.duracao_base_min) INTO @duracao
FROM servico s
LEFT JOIN duracao_cliente dc
       ON dc.id_servico = s.id_servico
      AND dc.id_barbeiro = @barbeiro
      AND dc.id_cliente = @cliente
WHERE s.id_servico = @servico;

WITH RECURSIVE grelha (t) AS (
  SELECT 0
  UNION ALL
  SELECT t + 15 FROM grelha WHERE t + 15 < 24 * 60
),
candidatos AS (
  SELECT TIMESTAMP(@dia) + INTERVAL g.t MINUTE                     AS inicio,
         TIMESTAMP(@dia) + INTERVAL (g.t + @duracao) MINUTE        AS fim
  FROM grelha g
  JOIN horario_barbeiro h
    ON h.id_barbeiro = @barbeiro
   AND h.dia_semana  = WEEKDAY(@dia) + 1
   AND g.t >= TIME_TO_SEC(h.hora_inicio) / 60
   AND g.t + @duracao <= TIME_TO_SEC(h.hora_fim) / 60
)
SELECT DATE_FORMAT(c.inicio, '%H:%i') AS hora_livre
FROM candidatos c
WHERE c.inicio > NOW()
  AND NOT EXISTS (SELECT 1 FROM marcacao m
                  WHERE m.id_barbeiro = @barbeiro
                    AND m.estado IN ('confirmada', 'concluida')
                    AND m.inicio < c.fim AND m.fim > c.inicio)
  AND NOT EXISTS (SELECT 1 FROM ausencia a
                  WHERE a.id_barbeiro = @barbeiro
                    AND a.inicio < c.fim AND a.fim > c.inicio)
ORDER BY c.inicio;

-- ---------------------------------------------------------------------
-- Q2 — Agenda do dia do barbeiro (UC13)
-- ---------------------------------------------------------------------
SELECT DATE_FORMAT(inicio, '%H:%i') AS hora, cliente, servico_pt, duracao_min, estado, diario_descricao
FROM v_agenda_barbeiro
WHERE id_barbeiro = @barbeiro AND DATE(inicio) = @dia
ORDER BY inicio;

-- ---------------------------------------------------------------------
-- Q3 — Histórico do cliente com a entrada do diário (UC10, UC16)
-- ---------------------------------------------------------------------
SELECT m.inicio, s.nome_pt AS servico, ub.nome AS barbeiro, m.preco,
       d.descricao, d.observacoes
FROM marcacao m
JOIN servico s     ON s.id_servico     = m.id_servico
JOIN barbeiro b    ON b.id_barbeiro    = m.id_barbeiro
JOIN utilizador ub ON ub.id_utilizador = b.id_utilizador
LEFT JOIN diario_atendimento d ON d.id_marcacao = m.id_marcacao
WHERE m.id_cliente = @cliente AND m.estado = 'concluida'
ORDER BY m.inicio DESC;

-- ---------------------------------------------------------------------
-- Q4 — Receita por mês (UC22)
-- ---------------------------------------------------------------------
SELECT mes, receita, total_marcacoes, taxa_faltas_pct
FROM v_estatisticas_mensais
WHERE id_barbearia = 1
ORDER BY mes;

-- ---------------------------------------------------------------------
-- Q5 — Top 5 serviços (UC22)
-- ---------------------------------------------------------------------
SELECT nome_pt, total, receita
FROM v_servicos_populares
WHERE id_barbearia = 1
ORDER BY total DESC
LIMIT 5;

-- ---------------------------------------------------------------------
-- Q6 — Pesquisa de marcações com filtros e paginação (UC23)
-- Visualização parcial de tabelas: 20 linhas por página + total.
-- Um filtro a NULL significa "todos".
-- ---------------------------------------------------------------------
SET @f_barbeiro = NULL, @f_estado = 'falta', @f_de = '2026-10-01', @f_ate = '2026-11-30',
    @pagina = 1, @por_pagina = 20;

SELECT COUNT(*) AS total
FROM marcacao m
WHERE (@f_barbeiro IS NULL OR m.id_barbeiro = @f_barbeiro)
  AND (@f_estado   IS NULL OR m.estado      = @f_estado)
  AND m.inicio >= @f_de AND m.inicio < @f_ate + INTERVAL 1 DAY;

SET @offset = (@pagina - 1) * @por_pagina;
PREPARE pesquisa FROM
 'SELECT m.id_marcacao, m.inicio, uc.nome AS cliente, ub.nome AS barbeiro, s.nome_pt AS servico, m.estado, m.preco
  FROM marcacao m
  JOIN utilizador uc ON uc.id_utilizador = m.id_cliente
  JOIN barbeiro b    ON b.id_barbeiro    = m.id_barbeiro
  JOIN utilizador ub ON ub.id_utilizador = b.id_utilizador
  JOIN servico s     ON s.id_servico     = m.id_servico
  WHERE (? IS NULL OR m.id_barbeiro = ?)
    AND (? IS NULL OR m.estado = ?)
    AND m.inicio >= ? AND m.inicio < ? + INTERVAL 1 DAY
  ORDER BY m.inicio DESC
  LIMIT ? OFFSET ?';
EXECUTE pesquisa USING @f_barbeiro, @f_barbeiro, @f_estado, @f_estado, @f_de, @f_ate, @por_pagina, @offset;
DEALLOCATE PREPARE pesquisa;


-- =====================================================================
-- TRANSAÇÕES (secção 5.5)
-- =====================================================================

-- ---------------------------------------------------------------------
-- T1 — Criar marcação sem sobreposição (UC07)
-- O SELECT ... FOR UPDATE bloqueia as marcações do barbeiro nesse
-- intervalo, por isso dois clientes não conseguem ficar com a mesma hora.
-- ---------------------------------------------------------------------
SET @barbeiro = 1, @cliente = 6, @servico = 1, @inicio = '2026-11-24 15:00:00';

START TRANSACTION;

SELECT COALESCE(dc.duracao_min, s.duracao_base_min), s.preco INTO @duracao, @preco
FROM servico s
LEFT JOIN duracao_cliente dc
       ON dc.id_servico = s.id_servico AND dc.id_barbeiro = @barbeiro AND dc.id_cliente = @cliente
WHERE s.id_servico = @servico AND s.ativo = TRUE;

SELECT COUNT(*) INTO @conflitos
FROM marcacao
WHERE id_barbeiro = @barbeiro
  AND estado IN ('confirmada', 'concluida')
  AND inicio < @inicio + INTERVAL @duracao MINUTE
  AND fim    > @inicio
FOR UPDATE;

-- A aplicação só faz o INSERT se @conflitos = 0; caso contrário, ROLLBACK.
INSERT INTO marcacao (id_cliente, id_barbeiro, id_servico, inicio, fim, duracao_min, preco)
SELECT @cliente, @barbeiro, @servico, @inicio, @inicio + INTERVAL @duracao MINUTE, @duracao, @preco
WHERE @conflitos = 0;

SELECT @conflitos AS conflitos, ROW_COUNT() AS inseridas;
ROLLBACK;   -- na aplicação: COMMIT quando inseridas = 1

-- ---------------------------------------------------------------------
-- T2 — Concluir atendimento e escrever no diário (UC17 + UC15)
-- Ou ficam as duas alterações, ou nenhuma.
-- ---------------------------------------------------------------------
SELECT id_marcacao INTO @marcacao
FROM marcacao WHERE estado = 'confirmada' ORDER BY inicio LIMIT 1;

START TRANSACTION;

UPDATE marcacao
SET estado = 'concluida'
WHERE id_marcacao = @marcacao AND estado = 'confirmada';

INSERT INTO diario_atendimento (id_marcacao, descricao, produtos_usados, observacoes)
VALUES (@marcacao, 'Máquina 2 dos lados, tesoura em cima.', 'Pomada mate', 'Prefere sem risca.');

SELECT estado FROM marcacao WHERE id_marcacao = @marcacao;
ROLLBACK;   -- na aplicação: COMMIT

-- ---------------------------------------------------------------------
-- T3 — Reagendar marcação (UC08)
-- Verifica o novo horário e move a marcação na mesma transação.
-- A regra das 2 horas de antecedência é validada também aqui.
-- ---------------------------------------------------------------------
SET @novo_inicio = '2026-11-26 16:00:00';

START TRANSACTION;

SELECT id_barbeiro, duracao_min, inicio INTO @barbeiro, @duracao, @inicio_atual
FROM marcacao
WHERE id_marcacao = @marcacao AND estado = 'confirmada'
FOR UPDATE;

SELECT COUNT(*) INTO @conflitos
FROM marcacao
WHERE id_barbeiro = @barbeiro
  AND id_marcacao <> @marcacao
  AND estado IN ('confirmada', 'concluida')
  AND inicio < @novo_inicio + INTERVAL @duracao MINUTE
  AND fim    > @novo_inicio
FOR UPDATE;

UPDATE marcacao
SET inicio = @novo_inicio,
    fim    = @novo_inicio + INTERVAL @duracao MINUTE
WHERE id_marcacao = @marcacao
  AND @conflitos = 0
  AND @inicio_atual > NOW() + INTERVAL 2 HOUR;

SELECT @conflitos AS conflitos, ROW_COUNT() AS reagendadas;
ROLLBACK;   -- na aplicação: COMMIT quando reagendadas = 1
