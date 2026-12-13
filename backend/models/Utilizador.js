const pool = require('../config/db');

async function sessaoPorId(idUtilizador) {
  const [linhas] = await pool.execute(
    `SELECT u.id_utilizador,
            u.nome,
            u.email,
            u.telefone,
            u.perfil,
            u.idioma,
            u.ativo,
            b.id_barbeiro,
            COALESCE(b.id_barbearia, g.id_barbearia) AS id_barbearia
     FROM utilizador u
     LEFT JOIN barbeiro b  ON b.id_utilizador = u.id_utilizador AND b.ativo = TRUE
     LEFT JOIN barbearia g ON g.id_gestor = u.id_utilizador AND g.ativa = TRUE
     WHERE u.id_utilizador = ?
     ORDER BY g.id_barbearia
     LIMIT 1`,
    [idUtilizador]
  );
  const utilizador = linhas[0];
  if (!utilizador) return null;
  return { ...utilizador, ativo: Boolean(utilizador.ativo) };
}

async function paraLogin(email) {
  const [linhas] = await pool.execute(
    `SELECT id_utilizador, password_hash, google_id, ativo
     FROM utilizador
     WHERE email = ?`,
    [email]
  );
  const u = linhas[0];
  return u ? { ...u, ativo: Boolean(u.ativo) } : null;
}

async function porGoogleId(googleId) {
  const [linhas] = await pool.execute(
    'SELECT id_utilizador, ativo FROM utilizador WHERE google_id = ?',
    [googleId]
  );
  const u = linhas[0];
  return u ? { ...u, ativo: Boolean(u.ativo) } : null;
}

async function criarLocal({ nome, email, telefone, passwordHash, idioma }) {
  const [resultado] = await pool.execute(
    `INSERT INTO utilizador (nome, email, password_hash, telefone, perfil, idioma)
     VALUES (?, ?, ?, ?, 'cliente', ?)`,
    [nome, email, passwordHash, telefone, idioma]
  );
  return resultado.insertId;
}

async function criarGoogle({ nome, email, googleId, idioma }) {
  const [resultado] = await pool.execute(
    `INSERT INTO utilizador (nome, email, google_id, perfil, idioma)
     VALUES (?, ?, ?, 'cliente', ?)`,
    [nome, email, googleId, idioma]
  );
  return resultado.insertId;
}

async function ligarGoogle(idUtilizador, googleId) {
  await pool.execute(
    'UPDATE utilizador SET google_id = ? WHERE id_utilizador = ? AND google_id IS NULL',
    [googleId, idUtilizador]
  );
}

async function atualizarDados(idUtilizador, { nome, telefone, idioma }) {
  await pool.execute(
    'UPDATE utilizador SET nome = ?, telefone = ?, idioma = ? WHERE id_utilizador = ?',
    [nome, telefone, idioma, idUtilizador]
  );
}

async function credenciais(idUtilizador) {
  const [linhas] = await pool.execute(
    'SELECT password_hash, google_id FROM utilizador WHERE id_utilizador = ?',
    [idUtilizador]
  );
  return linhas[0] || null;
}

async function definirPassword(idUtilizador, passwordHash) {
  await pool.execute('UPDATE utilizador SET password_hash = ? WHERE id_utilizador = ?', [passwordHash, idUtilizador]);
}

module.exports = {
  sessaoPorId,
  paraLogin,
  porGoogleId,
  criarLocal,
  criarGoogle,
  ligarGoogle,
  atualizarDados,
  credenciais,
  definirPassword,
};
