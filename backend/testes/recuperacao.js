// Teste de integração sem enviar emails reais: só o transporte Resend é simulado.
const path = require('path');
require('dotenv').config({ path: process.env.BARBERFLOW_ENV_FILE || path.join(__dirname, '../../.env') });
const assert = require('node:assert/strict');
const { randomBytes, createHash } = require('node:crypto');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const recuperacao = require('../controllers/RecuperacaoController');
const hash = value => createHash('sha256').update(value).digest('hex');
const realFetch = global.fetch;
let id, fail = false;
const messages = [];
const sessionId = 'teste-recuperacao-' + randomBytes(12).toString('hex');
const email = `recuperacao-${Date.now()}@example.test`;
async function invoke(fn, body) {
  let status = 200, data;
  await fn({ body, ip: '127.0.0.1' }, { json: value => { data = value; } }, error => { status = error.estado || 500; data = { erro: error.codigo }; });
  return { status, data };
}
async function main() {
  try {
    process.env.EMAIL_TRANSPORT = 'resend';
    process.env.RESEND_API_KEY = 're_apenas_teste_simulado';
    process.env.EMAIL_FROM = 'BarberFlow <password@barberflow.pt>';
    global.fetch = async (url, options) => {
      assert.equal(url, 'https://api.resend.com/emails');
      if (fail) return new Response('{}', { status: 503 });
      const body = JSON.parse(options.body);
      assert.equal(body.from, process.env.EMAIL_FROM);
      assert.match(options.headers['Idempotency-Key'], /^recuperacao-[a-f0-9]{64}$/);
      messages.push(body);
      return Response.json({ id: 'email-simulado' });
    };
    const [user] = await db.execute("INSERT INTO utilizador(nome,email,password_hash,perfil) VALUES(?,?,?,'cliente')", ['Teste recuperação', email, await bcrypt.hash('AntesTeste2026!', 10)]);
    id = user.insertId;
    const unknown = await invoke(recuperacao.pedir, { email: 'nao-existe-' + email });
    const known = await invoke(recuperacao.pedir, { email });
    assert.deepEqual(known, unknown);
    assert.equal(messages.length, 1);
    assert.equal(messages[0].to[0], email);
    assert.match(messages[0].html, /Definir nova palavra-passe/);
    await invoke(recuperacao.pedir, { email });
    assert.equal(messages.length, 1, 'Tempo de espera impede duplicados');
    await db.execute('DELETE FROM recuperacao_password WHERE id_utilizador=?', [id]);
    fail = true;
    assert.equal((await invoke(recuperacao.pedir, { email })).status, 503);
    const [[pending]] = await db.execute('SELECT COUNT(*) AS n FROM recuperacao_password WHERE id_utilizador=?', [id]);
    assert.equal(Number(pending.n), 0);
    fail = false;
    assert.equal((await invoke(recuperacao.pedir, { email })).status, 200);
    const token = messages.at(-1).text.match(/token=([a-f0-9]{64})/)[1];
    const [[stored]] = await db.execute('SELECT token_hash FROM recuperacao_password WHERE id_utilizador=?', [id]);
    assert.equal(stored.token_hash, hash(token));
    assert.notEqual(stored.token_hash, token);
    assert.equal((await invoke(recuperacao.repor, { token, password: 'curta' })).status, 400);
    await db.execute('UPDATE recuperacao_password SET expira_em=NOW()-INTERVAL 1 MINUTE WHERE id_utilizador=?', [id]);
    assert.equal((await invoke(recuperacao.repor, { token, password: 'DepoisTeste2026!' })).status, 400);
    await db.execute('UPDATE recuperacao_password SET expira_em=NOW()+INTERVAL 30 MINUTE WHERE id_utilizador=?', [id]);
    await db.execute('INSERT INTO sessions(session_id,expires,data) VALUES(?,?,?)', [sessionId, Math.floor(Date.now()/1000)+3600, JSON.stringify({ idUtilizador: id })]);
    assert.equal((await invoke(recuperacao.repor, { token, password: 'DepoisTeste2026!' })).status, 200);
    assert.equal((await invoke(recuperacao.repor, { token, password: 'OutraTeste2026!' })).status, 400);
    const [[account]] = await db.execute('SELECT password_hash FROM utilizador WHERE id_utilizador=?', [id]);
    assert.equal(await bcrypt.compare('DepoisTeste2026!', account.password_hash), true);
    assert.equal(await bcrypt.compare('AntesTeste2026!', account.password_hash), false);
    const [[sessions]] = await db.execute('SELECT COUNT(*) AS n FROM sessions WHERE session_id=?', [sessionId]);
    assert.equal(Number(sessions.n), 0);
    console.log('PASS: integração Resend simulada; resposta genérica; cooldown; falha de envio e nova tentativa; token protegido, expirável e de uso único; nova password; sessões antigas terminadas.');
  } finally {
    global.fetch = realFetch;
    await db.execute('DELETE FROM sessions WHERE session_id=?', [sessionId]);
    if (id) {
      await db.execute('DELETE FROM log_atividade WHERE id_utilizador=?', [id]);
      await db.execute('DELETE FROM utilizador WHERE id_utilizador=?', [id]);
    }
    await db.end();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
