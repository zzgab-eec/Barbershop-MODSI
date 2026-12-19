const pool = require('../config/db');
const { POR_PAGINA } = require('../utils/paginacao');

function termoLike(texto) {
  return `%${texto.replace(/[\\%_]/g, '\\$&')}%`;
}

async function resumo() {
  const [perfis] = await pool.query(
    `SELECT perfil, COUNT(*) AS total, SUM(ativo) AS ativos FROM utilizador GROUP BY perfil`
  );
  const [[atividade]] = await pool.query(
    `SELECT SUM(acao IN ('login', 'login_google') AND data >= NOW() - INTERVAL 7 DAY) AS logins_7_dias,
            SUM(acao = 'login_falhado' AND data >= NOW() - INTERVAL 7 DAY)          AS falhados_7_dias,
            SUM(acao = 'registo')                                                   AS registos_30_dias
     FROM log_atividade
     WHERE data >= NOW() - INTERVAL 30 DAY`
  );
  const [[barbearias]] = await pool.query('SELECT COUNT(*) AS total, SUM(ativa) AS ativas FROM barbearia');
  const [diario] = await pool.query(
    `SELECT DATE_FORMAT(data, '%Y-%m-%d') AS dia,
            SUM(acao IN ('login', 'login_google')) AS logins,
            SUM(acao = 'login_falhado')            AS falhados
     FROM log_atividade
     WHERE data >= CURDATE() - INTERVAL 13 DAY
     GROUP BY dia
     ORDER BY dia`
  );
  const n = (v) => Number(v || 0);
  const porDia = new Map(diario.map((d) => [d.dia, d]));
  const hoje = new Date();
  const dias = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 13 + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return porDia.get(iso) ?? { dia: iso, logins: 0, falhados: 0 };
  });
  return {
    perfis: perfis.map((p) => ({ perfil: p.perfil, total: n(p.total), ativos: n(p.ativos) })),
    logins_7_dias: n(atividade.logins_7_dias),
    falhados_7_dias: n(atividade.falhados_7_dias),
    registos_30_dias: n(atividade.registos_30_dias),
    barbearias: n(barbearias.total),
    barbearias_ativas: n(barbearias.ativas),
    diario: dias.map((d) => ({ dia: d.dia, logins: n(d.logins), falhados: n(d.falhados) })),
  };
}

async function utilizadores({ pesquisa, perfil, estado }, pagina) {
  const condicoes = ['1 = 1'];
  const valores = [];
  if (pesquisa) {
    condicoes.push('(u.nome LIKE ? OR u.email LIKE ? OR u.telefone LIKE ?)');
    const termo = termoLike(pesquisa);
    valores.push(termo, termo, termo);
  }
  if (perfil) {
    condicoes.push('u.perfil = ?');
    valores.push(perfil);
  }
  if (estado === 'ativos') condicoes.push('u.ativo = TRUE');
  if (estado === 'inativos') condicoes.push('u.ativo = FALSE');
  const onde = condicoes.join(' AND ');
  const [linhas] = await pool.execute(
    `SELECT u.id_utilizador, u.nome, u.email, u.telefone, u.perfil, u.ativo,
            DATE_FORMAT(u.criado_em, '%Y-%m-%d %H:%i') AS criado_em,
            u.google_id IS NOT NULL AS com_google,
            (SELECT COUNT(*) FROM marcacao m WHERE m.id_cliente = u.id_utilizador) AS marcacoes,
            (SELECT DATE_FORMAT(MAX(l.data), '%Y-%m-%d %H:%i') FROM log_atividade l
             WHERE l.id_utilizador = u.id_utilizador AND l.acao IN ('login', 'login_google', 'registo')) AS ultimo_acesso
     FROM utilizador u
     WHERE ${onde}
     ORDER BY u.criado_em DESC, u.id_utilizador DESC
     LIMIT ${POR_PAGINA} OFFSET ${(pagina - 1) * POR_PAGINA}`,
    valores
  );
  const [[contagem]] = await pool.execute(`SELECT COUNT(*) AS total FROM utilizador u WHERE ${onde}`, valores);
  return {
    linhas: linhas.map((u) => ({ ...u, ativo: Boolean(u.ativo), com_google: Boolean(u.com_google), marcacoes: Number(u.marcacoes) })),
    total: Number(contagem.total),
  };
}

async function utilizadorParaAlterar(ligacao, idUtilizador) {
  const [linhas] = await ligacao.execute(
    'SELECT id_utilizador, perfil, ativo, email FROM utilizador WHERE id_utilizador = ? FOR UPDATE',
    [idUtilizador]
  );
  return linhas[0] || null;
}

async function bloquearAdmins(ligacao) {
  const [linhas] = await ligacao.execute(
    "SELECT id_utilizador, ativo FROM utilizador WHERE perfil = 'admin' ORDER BY id_utilizador FOR UPDATE"
  );
  return linhas.filter((l) => l.ativo).length;
}

async function marcacoesFuturasDoUtilizador(ligacao, idUtilizador) {
  const [[linha]] = await ligacao.execute(
    `SELECT COUNT(*) AS total
     FROM marcacao m
     JOIN barbeiro b ON b.id_barbeiro = m.id_barbeiro
     WHERE b.id_utilizador = ? AND m.estado = 'confirmada' AND m.inicio >= NOW()`,
    [idUtilizador]
  );
  return Number(linha.total);
}

async function conflitosBarbearia(idBarbearia, dados) {
  const [[futuras]] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM marcacao m
     JOIN barbeiro b ON b.id_barbeiro = m.id_barbeiro
     WHERE b.id_barbearia = ? AND m.estado = 'confirmada' AND m.inicio >= NOW()
       AND (? = FALSE OR TIME(m.inicio) < ? OR TIME(m.fim) > ?)`,
    [idBarbearia, dados.ativa, dados.hora_abertura, dados.hora_fecho]
  );
  const [[blocos]] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM horario_barbeiro h
     JOIN barbeiro b ON b.id_barbeiro = h.id_barbeiro
     WHERE b.id_barbearia = ? AND b.ativo = TRUE AND (h.hora_inicio < ? OR h.hora_fim > ?)`,
    [idBarbearia, dados.hora_abertura, dados.hora_fecho]
  );
  return { marcacoes: Number(futuras.total), blocos: Number(blocos.total) };
}

async function definirPerfil(ligacao, idUtilizador, perfil) {
  await ligacao.execute('UPDATE utilizador SET perfil = ? WHERE id_utilizador = ?', [perfil, idUtilizador]);
}

async function barbeariasDoGestor(ligacao, idUtilizador) {
  const [[linha]] = await ligacao.execute('SELECT COUNT(*) AS total FROM barbearia WHERE id_gestor = ?', [idUtilizador]);
  return Number(linha.total);
}

async function definirAtivo(ligacao, idUtilizador, ativo) {
  await ligacao.execute('UPDATE utilizador SET ativo = ? WHERE id_utilizador = ?', [ativo, idUtilizador]);
}

async function barbearias() {
  const [linhas] = await pool.query(
    `SELECT ba.id_barbearia, ba.nome, ba.morada, ba.telefone,
            TIME_FORMAT(ba.hora_abertura, '%H:%i') AS hora_abertura,
            TIME_FORMAT(ba.hora_fecho, '%H:%i')    AS hora_fecho,
            ba.ativa, ba.id_gestor, g.nome AS gestor,
            (SELECT COUNT(*) FROM barbeiro b WHERE b.id_barbearia = ba.id_barbearia AND b.ativo = TRUE) AS barbeiros,
            (SELECT COUNT(*) FROM servico s WHERE s.id_barbearia = ba.id_barbearia AND s.ativo = TRUE)  AS servicos
     FROM barbearia ba
     JOIN utilizador g ON g.id_utilizador = ba.id_gestor
     WHERE ba.removido_em IS NULL
     ORDER BY ba.ativa DESC, ba.id_barbearia`
  );
  return linhas.map((b) => ({ ...b, ativa: Boolean(b.ativa), barbeiros: Number(b.barbeiros), servicos: Number(b.servicos) }));
}

async function gestores() {
  const [linhas] = await pool.query(
    "SELECT id_utilizador, nome, email FROM utilizador WHERE perfil = 'gestor' AND ativo = TRUE ORDER BY nome"
  );
  return linhas;
}

async function ehGestorAtivo(idUtilizador) {
  const [linhas] = await pool.execute(
    "SELECT 1 FROM utilizador WHERE id_utilizador = ? AND perfil = 'gestor' AND ativo = TRUE",
    [idUtilizador]
  );
  return linhas.length > 0;
}

async function guardarBarbearia(idBarbearia, dados) {
  if (idBarbearia) {
    const [resultado] = await pool.execute(
      `UPDATE barbearia
       SET nome = ?, morada = ?, telefone = ?, hora_abertura = ?, hora_fecho = ?, id_gestor = ?, ativa = ?
       WHERE id_barbearia = ? AND removido_em IS NULL`,
      [dados.nome, dados.morada, dados.telefone, dados.hora_abertura, dados.hora_fecho, dados.id_gestor, dados.ativa, idBarbearia]
    );
    return resultado.affectedRows > 0 ? idBarbearia : null;
  }
  const [resultado] = await pool.execute(
    `INSERT INTO barbearia (nome, morada, telefone, hora_abertura, hora_fecho, id_gestor, ativa)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [dados.nome, dados.morada, dados.telefone, dados.hora_abertura, dados.hora_fecho, dados.id_gestor, dados.ativa]
  );
  return resultado.insertId;
}

async function atividade({ pesquisa, acao, de, ate }, pagina) {
  const condicoes = ['1 = 1'];
  const valores = [];
  if (pesquisa) {
    condicoes.push('(u.nome LIKE ? OR u.email LIKE ? OR l.detalhe LIKE ? OR l.ip LIKE ?)');
    const termo = termoLike(pesquisa);
    valores.push(termo, termo, termo, termo);
  }
  if (acao) {
    condicoes.push('l.acao = ?');
    valores.push(acao);
  }
  if (de) {
    condicoes.push('l.data >= ?');
    valores.push(de);
  }
  if (ate) {
    condicoes.push('l.data < ? + INTERVAL 1 DAY');
    valores.push(ate);
  }
  const onde = condicoes.join(' AND ');
  const [linhas] = await pool.execute(
    `SELECT l.id_log, l.acao, l.detalhe, l.ip,
            DATE_FORMAT(l.data, '%Y-%m-%d %H:%i:%s') AS data,
            u.nome, u.email, u.perfil
     FROM log_atividade l
     LEFT JOIN utilizador u ON u.id_utilizador = l.id_utilizador
     WHERE ${onde}
     ORDER BY l.data DESC, l.id_log DESC
     LIMIT ${POR_PAGINA} OFFSET ${(pagina - 1) * POR_PAGINA}`,
    valores
  );
  const [[contagem]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM log_atividade l LEFT JOIN utilizador u ON u.id_utilizador = l.id_utilizador WHERE ${onde}`,
    valores
  );
  return { linhas, total: Number(contagem.total) };
}

async function acoes() {
  const [linhas] = await pool.query('SELECT DISTINCT acao FROM log_atividade ORDER BY acao');
  return linhas.map((l) => l.acao);
}

module.exports = {
  resumo,
  utilizadores,
  utilizadorParaAlterar,
  bloquearAdmins,
  marcacoesFuturasDoUtilizador,
  conflitosBarbearia,
  definirAtivo,
  definirPerfil,
  barbeariasDoGestor,
  barbearias,
  gestores,
  ehGestorAtivo,
  guardarBarbearia,
  atividade,
  acoes,
};
