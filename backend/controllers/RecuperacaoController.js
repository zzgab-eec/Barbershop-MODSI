const { randomBytes, createHash } = require('node:crypto');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { erroHttp } = require('../middlewares/erros');
const { lerPassword, CUSTO_BCRYPT } = require('./AuthController');
const hash = texto => createHash('sha256').update(texto).digest('hex');
async function pedir(req, res, next) {
  let ligacao;
  let token;
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) throw erroHttp(400, 'email_invalido');
    require('../utils/emailRecuperacao').verificarConfiguracao();
    ligacao = await pool.getConnection(); await ligacao.beginTransaction();
    const [[u]] = await ligacao.execute('SELECT id_utilizador FROM utilizador WHERE email = ? AND ativo = TRUE FOR UPDATE', [email]);
    if (u) {
      const [[recente]] = await ligacao.execute('SELECT COUNT(*) AS n FROM recuperacao_password WHERE id_utilizador = ? AND criado_em > NOW() - INTERVAL 1 MINUTE', [u.id_utilizador]);
      if (!Number(recente.n)) {
        token = randomBytes(32).toString('hex');
        await ligacao.execute('DELETE FROM recuperacao_password WHERE id_utilizador = ? OR expira_em < NOW()', [u.id_utilizador]);
        await ligacao.execute('INSERT INTO recuperacao_password(token_hash, id_utilizador, expira_em) VALUES (?, ?, NOW() + INTERVAL 30 MINUTE)', [hash(token), u.id_utilizador]);
      }
    }
    await ligacao.commit();
    if (token) {
      const origem = process.env.FRONTEND_URL || 'http://localhost:3000';
      await require('../utils/emailRecuperacao').enviar(email, new URL('/repor-password?token=' + token, origem).href);
    }
    res.json({ pedido_recebido: true });
  } catch (erro) {
    if (ligacao) await ligacao.rollback().catch(() => null);
    if (erro.message?.startsWith('email_')) {
      if (token) await pool.execute('DELETE FROM recuperacao_password WHERE token_hash = ?', [hash(token)]).catch(() => null);
      console.error('[recuperacao]', erro.message);
      return next(erroHttp(503, 'email_indisponivel'));
    }
    next(erro);
  } finally { ligacao?.release(); }
}
async function repor(req, res, next) {
  let ligacao;
  try {
    const token = req.body?.token;
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw erroHttp(400, 'recuperacao_invalida');
    const password = lerPassword(req.body?.password);
    const passwordHash = await bcrypt.hash(password, CUSTO_BCRYPT);
    ligacao = await pool.getConnection(); await ligacao.beginTransaction();
    const [[r]] = await ligacao.execute('SELECT r.id_utilizador FROM recuperacao_password r JOIN utilizador u ON u.id_utilizador = r.id_utilizador WHERE r.token_hash = ? AND r.expira_em > NOW() AND u.ativo = TRUE FOR UPDATE', [hash(token)]);
    if (!r) throw erroHttp(400, 'recuperacao_invalida');
    await ligacao.execute('UPDATE utilizador SET password_hash = ? WHERE id_utilizador = ?', [passwordHash, r.id_utilizador]);
    await ligacao.execute('DELETE FROM recuperacao_password WHERE id_utilizador = ?', [r.id_utilizador]);
    await ligacao.execute("DELETE FROM sessions WHERE CASE WHEN JSON_VALID(data) THEN JSON_UNQUOTE(JSON_EXTRACT(data, '$.idUtilizador')) ELSE NULL END = ?", [String(r.id_utilizador)]);
    await require('../models/Atividade').registarAtividade({utilizador:{id_utilizador:r.id_utilizador},ip:req.ip}, 'password_recuperada', null, ligacao);
    await ligacao.commit(); res.json({ password_alterada: true });
  } catch (erro) { if (ligacao) await ligacao.rollback().catch(()=>null); next(erro); } finally { ligacao?.release(); }
}
module.exports = { pedir, repor };
