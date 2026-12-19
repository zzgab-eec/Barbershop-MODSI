const pool = require('../config/db');
const { POR_PAGINA } = require('../utils/paginacao');

async function servicos(idBarbearia) {
  const [linhas] = await pool.execute(
    `SELECT s.id_servico, s.nome_pt, s.nome_en, s.descricao_pt, s.descricao_en,
            s.duracao_base_min, s.preco, s.ativo, s.foto,
            COALESCE(p.total, 0) AS total_marcacoes
     FROM servico s
     LEFT JOIN v_servicos_populares p ON p.id_servico = s.id_servico
     WHERE s.id_barbearia = ?
     ORDER BY s.ativo DESC, s.id_servico`,
    [idBarbearia]
  );
  return linhas.map((s) => ({ ...s, preco: Number(s.preco), ativo: Boolean(s.ativo), total_marcacoes: Number(s.total_marcacoes) }));
}

async function criarServico(idBarbearia, dados) {
  const [resultado] = await pool.execute(
    `INSERT INTO servico (id_barbearia, nome_pt, nome_en, descricao_pt, descricao_en, duracao_base_min, preco, ativo, foto)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [idBarbearia, dados.nome_pt, dados.nome_en, dados.descricao_pt, dados.descricao_en, dados.duracao_base_min, dados.preco, dados.ativo, dados.foto]
  );
  return resultado.insertId;
}

async function atualizarServico(idBarbearia, idServico, dados) {
  const [resultado] = await pool.execute(
    `UPDATE servico
     SET nome_pt = ?, nome_en = ?, descricao_pt = ?, descricao_en = ?, duracao_base_min = ?, preco = ?, ativo = ?, foto = ?
     WHERE id_servico = ? AND id_barbearia = ?`,
    [dados.nome_pt, dados.nome_en, dados.descricao_pt, dados.descricao_en, dados.duracao_base_min, dados.preco, dados.ativo, dados.foto, idServico, idBarbearia]
  );
  return resultado.affectedRows > 0;
}

async function barbeiros(idBarbearia) {
  const [linhas] = await pool.execute(
    `SELECT b.id_barbeiro, u.id_utilizador, u.nome, u.email, u.telefone, b.especialidade, b.foto,
            b.ativo, u.ativo AS conta_ativa,
            (SELECT COUNT(*) FROM marcacao m
             WHERE m.id_barbeiro = b.id_barbeiro AND m.estado = 'confirmada' AND m.inicio >= NOW()) AS proximas,
            (SELECT COUNT(*) FROM marcacao m
             WHERE m.id_barbeiro = b.id_barbeiro AND m.estado = 'concluida'
               AND m.inicio >= DATE_FORMAT(CURDATE(), '%Y-%m-01')) AS concluidas_mes
     FROM barbeiro b
     JOIN utilizador u ON u.id_utilizador = b.id_utilizador
     WHERE b.id_barbearia = ? AND b.removido_em IS NULL
     ORDER BY b.ativo DESC, u.nome`,
    [idBarbearia]
  );
  return linhas.map((b) => ({
    ...b,
    ativo: Boolean(b.ativo),
    conta_ativa: Boolean(b.conta_ativa),
    proximas: Number(b.proximas),
    concluidas_mes: Number(b.concluidas_mes),
  }));
}

async function criarBarbeiro(ligacao, idBarbearia, dados) {
  const [utilizador] = await ligacao.execute(
    `INSERT INTO utilizador (nome, email, password_hash, telefone, perfil, idioma)
     VALUES (?, ?, ?, ?, 'barbeiro', 'pt')`,
    [dados.nome, dados.email, dados.passwordHash, dados.telefone]
  );
  const [barbeiro] = await ligacao.execute(
    'INSERT INTO barbeiro (id_utilizador, id_barbearia, especialidade, foto) VALUES (?, ?, ?, ?)',
    [utilizador.insertId, idBarbearia, dados.especialidade, dados.foto]
  );
  await ligacao.execute(
    `INSERT INTO horario_barbeiro (id_barbeiro, dia_semana, hora_inicio, hora_fim)
     SELECT ?, d.dia, ba.hora_abertura, ba.hora_fecho
     FROM barbearia ba
     JOIN (SELECT 2 AS dia UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6) d
     WHERE ba.id_barbearia = ?`,
    [barbeiro.insertId, idBarbearia]
  );
  return barbeiro.insertId;
}

async function barbeiroDaBarbearia(ligacao, idBarbearia, idBarbeiro) {
  const [linhas] = await ligacao.execute(
    `SELECT b.id_barbeiro, b.id_utilizador, b.ativo, b.foto
     FROM barbeiro b
     WHERE b.id_barbeiro = ? AND b.id_barbearia = ? AND b.removido_em IS NULL
     FOR UPDATE`,
    [idBarbeiro, idBarbearia]
  );
  return linhas[0] || null;
}

async function marcacoesFuturas(ligacao, idBarbeiro) {
  const [[linha]] = await ligacao.execute(
    `SELECT COUNT(*) AS total FROM marcacao
     WHERE id_barbeiro = ? AND estado = 'confirmada' AND inicio >= NOW()`,
    [idBarbeiro]
  );
  return Number(linha.total);
}

async function atualizarBarbeiro(ligacao, barbeiro, dados) {
  if (dados.email !== undefined) {
    await ligacao.execute('UPDATE utilizador SET email = ? WHERE id_utilizador = ?', [dados.email, barbeiro.id_utilizador]);
  }
  await ligacao.execute('UPDATE utilizador SET ativo = ? WHERE id_utilizador = ?', [dados.ativo, barbeiro.id_utilizador]);
  await ligacao.execute('UPDATE utilizador SET nome = ?, telefone = ? WHERE id_utilizador = ?', [
    dados.nome,
    dados.telefone,
    barbeiro.id_utilizador,
  ]);
  await ligacao.execute('UPDATE barbeiro SET especialidade = ?, ativo = ?, foto = ? WHERE id_barbeiro = ?', [
    dados.especialidade,
    dados.ativo,
    dados.foto,
    barbeiro.id_barbeiro,
  ]);
}

function filtrosMarcacoes(idBarbearia, filtros) {
  const condicoes = ['s.id_barbearia = ?'];
  const valores = [idBarbearia];
  if (filtros.de) {
    condicoes.push('m.inicio >= ?');
    valores.push(filtros.de);
  }
  if (filtros.ate) {
    condicoes.push('m.inicio < ? + INTERVAL 1 DAY');
    valores.push(filtros.ate);
  }
  if (filtros.idBarbeiro) {
    condicoes.push('m.id_barbeiro = ?');
    valores.push(filtros.idBarbeiro);
  }
  if (filtros.estado === 'por_fechar') {
    condicoes.push("m.estado = 'confirmada' AND m.inicio < NOW()");
  } else if (filtros.estado === 'confirmada') {
    condicoes.push("m.estado = 'confirmada' AND m.inicio >= NOW()");
  } else if (filtros.estado) {
    condicoes.push('m.estado = ?');
    valores.push(filtros.estado);
  }
  if (filtros.pesquisa) {
    condicoes.push('(uc.nome LIKE ? OR uc.email LIKE ? OR uc.telefone LIKE ?)');
    const termo = `%${filtros.pesquisa.replace(/[\\%_]/g, '\\$&')}%`;
    valores.push(termo, termo, termo);
  }
  return { onde: condicoes.join(' AND '), valores };
}

async function marcacoes(idBarbearia, filtros, pagina, idioma) {
  const { onde, valores } = filtrosMarcacoes(idBarbearia, filtros);
  const juncoes = `FROM marcacao m
     JOIN barbeiro b    ON b.id_barbeiro = m.id_barbeiro
     JOIN utilizador ub ON ub.id_utilizador = b.id_utilizador
     JOIN utilizador uc ON uc.id_utilizador = m.id_cliente
     JOIN servico s     ON s.id_servico = m.id_servico`;
  const [linhas] = await pool.execute(
    `SELECT m.id_marcacao,
            DATE_FORMAT(m.inicio, '%Y-%m-%d %H:%i') AS inicio,
            m.duracao_min, m.preco,
            CASE WHEN m.estado = 'confirmada' AND m.inicio < NOW() THEN 'por_fechar' ELSE m.estado END AS estado,
            uc.nome AS cliente, uc.telefone AS telefone_cliente,
            ub.nome AS barbeiro,
            ${idioma === 'en' ? 's.nome_en' : 's.nome_pt'} AS servico
     ${juncoes}
     WHERE ${onde}
     ORDER BY m.inicio DESC, m.id_marcacao DESC
     LIMIT ${POR_PAGINA} OFFSET ${(pagina - 1) * POR_PAGINA}`,
    valores
  );
  const [[contagem]] = await pool.execute(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN m.estado = 'concluida' THEN m.preco END), 0) AS receita
     ${juncoes}
     WHERE ${onde}`,
    valores
  );
  return {
    linhas: linhas.map((m) => ({ ...m, preco: Number(m.preco) })),
    total: Number(contagem.total),
    receita: Number(contagem.receita),
  };
}

async function estatisticas(idBarbearia, idioma) {
  const [mensal] = await pool.execute(
    `SELECT mes, total_marcacoes, receita, faltas, taxa_faltas_pct
     FROM v_estatisticas_mensais
     WHERE id_barbearia = ? AND mes >= DATE_FORMAT(CURDATE() - INTERVAL 5 MONTH, '%Y-%m')
     ORDER BY mes`,
    [idBarbearia]
  );
  const [servicosPopulares] = await pool.execute(
    `SELECT ${idioma === 'en' ? 'nome_en' : 'nome_pt'} AS servico, total, receita
     FROM v_servicos_populares
     WHERE id_barbearia = ? AND total > 0
     ORDER BY total DESC
     LIMIT 6`,
    [idBarbearia]
  );
  const [ocupacao] = await pool.execute(
    `SELECT u.nome AS barbeiro,
            ROUND(COALESCE(SUM(o.ocupacao_pct), 0) / 4, 1) AS ocupacao_pct
     FROM barbeiro b
     JOIN utilizador u ON u.id_utilizador = b.id_utilizador
     LEFT JOIN v_ocupacao_barbeiro o
            ON o.id_barbeiro = b.id_barbeiro AND o.id_barbearia = b.id_barbearia
           AND o.semana >= CONCAT(LEFT(YEARWEEK(CURDATE() - INTERVAL 28 DAY, 3), 4), '-', RIGHT(YEARWEEK(CURDATE() - INTERVAL 28 DAY, 3), 2))
           AND o.semana <  CONCAT(LEFT(YEARWEEK(CURDATE(), 3), 4), '-', RIGHT(YEARWEEK(CURDATE(), 3), 2))
     WHERE b.id_barbearia = ? AND b.ativo = TRUE AND u.ativo = TRUE
       AND EXISTS (SELECT 1 FROM horario_barbeiro h WHERE h.id_barbeiro = b.id_barbeiro)
     GROUP BY b.id_barbeiro, u.nome
     ORDER BY ocupacao_pct DESC, u.nome`,
    [idBarbearia]
  );
  const [diasSemana] = await pool.execute(
    `SELECT WEEKDAY(m.inicio) + 1 AS dia_semana, COUNT(*) AS total
     FROM marcacao m
     JOIN servico hs ON hs.id_servico=m.id_servico
     JOIN barbeiro b ON b.id_barbeiro = m.id_barbeiro
     WHERE hs.id_barbearia = ? AND m.estado <> 'cancelada' AND m.inicio >= CURDATE() - INTERVAL 90 DAY AND m.inicio < CURDATE()
     GROUP BY dia_semana
     ORDER BY dia_semana`,
    [idBarbearia]
  );
  const [[indicadores]] = await pool.execute(
    `SELECT
       SUM(m.estado <> 'cancelada' AND DATE(m.inicio) = CURDATE())                              AS marcacoes_hoje,
       SUM(m.estado = 'confirmada' AND m.inicio >= NOW())                                       AS proximas,
       SUM(m.estado = 'confirmada' AND m.inicio < NOW())                                        AS por_fechar,
       COALESCE(SUM(CASE WHEN m.estado = 'concluida' AND m.inicio >= DATE_FORMAT(CURDATE(), '%Y-%m-01') THEN m.preco END), 0) AS receita_mes,
       COALESCE(SUM(CASE WHEN m.estado = 'concluida'
                          AND m.inicio >= DATE_FORMAT(CURDATE() - INTERVAL 1 MONTH, '%Y-%m-01')
                          AND m.inicio < DATE_FORMAT(CURDATE(), '%Y-%m-01') THEN m.preco END), 0) AS receita_mes_anterior,
       COUNT(DISTINCT CASE WHEN m.estado = 'concluida' AND m.inicio >= CURDATE() - INTERVAL 90 DAY THEN m.id_cliente END) AS clientes_90_dias
     FROM marcacao m
     JOIN servico hs ON hs.id_servico=m.id_servico
     JOIN barbeiro b ON b.id_barbeiro = m.id_barbeiro
     WHERE hs.id_barbearia = ?`,
    [idBarbearia]
  );
  const numeros = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v === null ? 0 : v]));
  return {
    indicadores: numeros(indicadores),
    mensal: mensal.map(numeros),
    servicos: servicosPopulares.map(numeros),
    ocupacao: ocupacao.map(numeros),
    dias_semana: diasSemana.map(numeros),
  };
}

async function barbearia(idBarbearia) {
  const [linhas] = await pool.execute(
    `SELECT id_barbearia, nome, morada, telefone,
            TIME_FORMAT(hora_abertura, '%H:%i') AS hora_abertura,
            TIME_FORMAT(hora_fecho, '%H:%i')    AS hora_fecho
     FROM barbearia
     WHERE id_barbearia = ?`,
    [idBarbearia]
  );
  return linhas[0] || null;
}

async function atualizarBarbearia(idBarbearia, dados) {
  const [resultado] = await pool.execute(
    `UPDATE barbearia
     SET nome = ?, morada = ?, telefone = ?, hora_abertura = ?, hora_fecho = ?
     WHERE id_barbearia = ?`,
    [dados.nome, dados.morada, dados.telefone, dados.hora_abertura, dados.hora_fecho, idBarbearia]
  );
  return resultado.affectedRows > 0;
}

module.exports = {
  barbearia,
  atualizarBarbearia,
  servicos,
  criarServico,
  atualizarServico,
  barbeiros,
  criarBarbeiro,
  barbeiroDaBarbearia,
  marcacoesFuturas,
  atualizarBarbeiro,
  marcacoes,
  estatisticas,
};
