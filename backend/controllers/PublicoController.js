const Servico = require('../models/Servico');
const Barbeiro = require('../models/Barbeiro');
const pool = require('../config/db');
const { erroHttp, idPositivo } = require('../middlewares/erros');
async function idEscolhida(req) {
  if (req.query.barbearia !== undefined) {
    const id = idPositivo(req.query.barbearia, 'barbearia_invalida');
    const [[b]] = await pool.execute('SELECT id_barbearia FROM barbearia WHERE id_barbearia = ? AND ativa = TRUE', [id]);
    if (!b) throw erroHttp(404, 'barbearia_inexistente');
    return id;
  }
  const [[b]] = await pool.execute('SELECT id_barbearia FROM barbearia WHERE ativa = TRUE ORDER BY (id_barbearia = ?) DESC, id_barbearia LIMIT 1', [Number(process.env.BARBEARIA_ID || 1)]);
  if (!b) throw erroHttp(404, 'barbearia_inexistente');
  return b.id_barbearia;
}
async function barbearias(req, res, next) {
  try { const [linhas] = await pool.query('SELECT id_barbearia, nome, morada FROM barbearia WHERE ativa = TRUE ORDER BY id_barbearia'); res.set('Cache-Control', 'no-store').json(linhas); } catch (erro) { next(erro); }
}
async function servicos(req, res, next) {
  try { res.json(await Servico.listarAtivos(await idEscolhida(req), req.query.lang === 'en' ? 'en' : 'pt')); } catch (erro) { next(erro); }
}
async function barbeiros(req, res, next) {
  try { res.json(await Barbeiro.listarAtivos(await idEscolhida(req))); } catch (erro) { next(erro); }
}
async function localizacao(req, res, next) {
  try { const dados = await require('../models/Localizacao').obter(await idEscolhida(req)); if (!dados) throw erroHttp(404, 'barbearia_inexistente'); res.json(dados); } catch (erro) { next(erro); }
}
module.exports = { servicos, barbeiros, localizacao, barbearias };
