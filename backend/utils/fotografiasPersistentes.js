const fs = require('node:fs/promises');
const path = require('node:path');
const pool = require('../config/db');
const pasta = path.join(__dirname, '../uploads/barbeiros');
const ativo = () => process.env.FOTOS_NA_BASE === 'true';
const nomeValido = nome => /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(nome);

async function guardar(nome, bytes) {
  if (!nomeValido(nome)) throw new Error('Nome de fotografia inválido');
  if (ativo()) {
    await pool.execute('INSERT INTO ficheiro_upload (nome, conteudo) VALUES (?, ?)', [nome, bytes]);
    return;
  }
  await fs.mkdir(pasta, { recursive: true });
  await fs.writeFile(path.join(pasta, nome), bytes, { flag: 'wx' });
}

async function preparar() {
  if (!ativo()) return;
  await pool.query(`CREATE TABLE IF NOT EXISTS ficheiro_upload (
    nome VARCHAR(150) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    conteudo MEDIUMBLOB NOT NULL
  ) ENGINE=InnoDB`);
  if (process.env.BARBERFLOW_SERVERLESS === '1') return;
  await fs.mkdir(pasta, { recursive: true });
  // As fotografias incluídas na publicação também passam a ter cópia persistente.
  for (const nome of await fs.readdir(pasta)) {
    if (!nomeValido(nome)) continue;
    const bytes = await fs.readFile(path.join(pasta, nome));
    await pool.execute('INSERT IGNORE INTO ficheiro_upload (nome, conteudo) VALUES (?, ?)', [nome, bytes]);
  }
  const [fotos] = await pool.query('SELECT nome, conteudo FROM ficheiro_upload');
  for (const foto of fotos) {
    if (!nomeValido(foto.nome)) continue;
    await fs.writeFile(path.join(pasta, foto.nome), foto.conteudo, { flag: 'wx' }).catch(erro => { if (erro.code !== 'EEXIST') throw erro; });
  }
}

async function existe(nome) {
  if (!nomeValido(nome)) return false;
  if (ativo()) {
    const [linhas] = await pool.execute('SELECT nome FROM ficheiro_upload WHERE nome = ?', [nome]);
    return linhas.length > 0;
  }
  return fs.access(path.join(pasta, nome)).then(() => true, () => false);
}

async function servir(req, res, next) {
  if (!ativo()) return require('express').static(pasta, { dotfiles: 'deny', fallthrough: false })(req, res, next);
  try {
    const nome = req.path.slice(1);
    if (!nomeValido(nome)) return res.status(404).end();
    const [[foto]] = await pool.execute('SELECT conteudo FROM ficheiro_upload WHERE nome = ?', [nome]);
    if (!foto) return res.status(404).end();
    const extensao = path.extname(nome).slice(1).toLowerCase();
    res.set('Content-Type', 'image/' + (extensao === 'jpg' ? 'jpeg' : extensao));
    res.set('Cache-Control', 'public, max-age=86400, immutable');
    res.send(foto.conteudo);
  } catch (erro) { next(erro); }
}
module.exports = { guardar, preparar, existe, servir };
