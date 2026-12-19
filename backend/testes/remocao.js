// Integração: usa apenas registos temporários e limpa-os no fim.
const path = require('path');
require('dotenv').config({ path: process.env.BARBERFLOW_ENV_FILE || path.join(__dirname, '../../.env') });
const assert = require('node:assert/strict');
const express = require('express');
const db = require('../config/db');
const { tratarErro } = require('../middlewares/erros');
const Admin = require('../models/Admin');
const Gestao = require('../models/Gestao');
const Barbeiro = require('../models/Barbeiro');
let server, actor, user, shop, barber, service, historical, future, diary;

async function main() {
  const suffix = Date.now();
  const insert = async (sql, values) => (await db.execute(sql, values))[0].insertId;
  try {
    actor = await insert("INSERT INTO utilizador(nome,email,password_hash,perfil) VALUES(?,?,'teste','admin')", ['Teste remoção admin', `remocao-admin-${suffix}@example.test`]);
    user = await insert("INSERT INTO utilizador(nome,email,password_hash,perfil) VALUES(?,?,'teste','barbeiro')", ['Teste remoção barbeiro', `remocao-barbeiro-${suffix}@example.test`]);
    shop = await insert('INSERT INTO barbearia(nome,id_gestor) VALUES(?,?)', ['Teste remoção', actor]);
    barber = await insert('INSERT INTO barbeiro(id_utilizador,id_barbearia) VALUES(?,?)', [user, shop]);
    service = await insert("INSERT INTO servico(id_barbearia,nome_pt,nome_en,duracao_base_min,preco) VALUES(?,'Teste','Test',30,12)", [shop]);
    historical = await insert("INSERT INTO marcacao(id_cliente,id_barbeiro,id_servico,inicio,fim,duracao_min,preco,estado) VALUES(?,?,?,NOW()-INTERVAL 2 DAY,NOW()-INTERVAL 2 DAY+INTERVAL 30 MINUTE,30,12,'concluida')", [actor, barber, service]);
    diary = await insert("INSERT INTO diario_atendimento(id_marcacao,descricao) VALUES(?,'Histórico de teste')", [historical]);
    await db.execute('INSERT INTO avaliacao(id_marcacao,classificacao) VALUES(?,5)', [historical]);
    future = await insert("INSERT INTO marcacao(id_cliente,id_barbeiro,id_servico,inicio,fim,duracao_min,preco) VALUES(?,?,?,NOW()+INTERVAL 1 DAY,NOW()+INTERVAL 1 DAY+INTERVAL 30 MINUTE,30,12)", [actor, barber, service]);

    const app = express();
    app.use(express.json());
    // Identidade só nesta aplicação de teste, nunca no servidor do produto.
    app.use((req, res, next) => { if (req.get('x-test-role')) req.utilizador = { id_utilizador: actor, perfil: req.get('x-test-role'), telefone: '910000000' }; next(); });
    app.use('/admin', require('../routes/admin'));
    app.use(tratarErro);
    server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
    const base = `http://127.0.0.1:${server.address().port}/admin`;
    async function remove(resource, role = 'admin') {
      const r = await fetch(base + resource, { method: 'DELETE', headers: role ? { 'x-test-role': role } : {} });
      return { status: r.status, body: await r.json() };
    }
    assert.equal((await remove(`/barbeiros/${barber}`, null)).status, 401);
    for (const role of ['cliente', 'barbeiro', 'gestor']) assert.equal((await remove(`/barbeiros/${barber}`, role)).status, 403);
    assert.equal((await remove('/barbeiros/0')).status, 400);
    assert.equal((await remove('/barbeiros/2147483647')).status, 404);
    for (const target of [`/barbeiros/${barber}`, `/barbearias/${shop}`]) {
      const r = await remove(target);
      assert.equal(r.status, 409); assert.equal(r.body.erro, 'remocao_com_marcacoes');
    }
    await db.execute('UPDATE marcacao SET inicio=NOW()-INTERVAL 15 MINUTE,fim=NOW()+INTERVAL 15 MINUTE WHERE id_marcacao=?', [future]);
    assert.equal((await remove(`/barbeiros/${barber}`)).body.erro, 'remocao_com_marcacoes');
    await db.execute("UPDATE marcacao SET estado='cancelada' WHERE id_marcacao=?", [future]);
    assert.equal((await remove(`/barbearias/${shop}`)).body.erro, 'remocao_com_barbeiros');
    assert.equal((await remove(`/barbeiros/${barber}`)).status, 200);
    assert.equal((await remove(`/barbeiros/${barber}`)).status, 404);
    assert.equal((await Gestao.barbeiros(shop)).length, 0);
    assert.equal((await Barbeiro.listarAtivos(shop)).length, 0);
    const [[account]] = await db.execute('SELECT ativo FROM utilizador WHERE id_utilizador=?', [user]);
    assert.equal(Number(account.ativo), 0);
    assert.equal(await Barbeiro.bloquear(db, barber), false);
    assert.equal((await remove(`/barbearias/${shop}`)).status, 200);
    assert.equal((await remove(`/barbearias/${shop}`)).status, 404);
    assert.equal((await Admin.barbearias()).some(b => b.id_barbearia === shop), false);
    const [[old]] = await db.execute('SELECT m.preco,d.descricao,a.classificacao FROM marcacao m JOIN diario_atendimento d ON d.id_marcacao=m.id_marcacao JOIN avaliacao a ON a.id_marcacao=m.id_marcacao WHERE m.id_marcacao=?', [historical]);
    assert.equal(Number(old.preco), 12); assert.equal(Number(old.classificacao), 5); assert.equal(old.descricao, 'Histórico de teste');
    const [[revenue]] = await db.execute('SELECT SUM(receita) AS total FROM v_estatisticas_mensais WHERE id_barbearia=?', [shop]);
    assert.equal(Number(revenue.total), 12);
    console.log('PASS: permissões; IDs inválidos; proteção de marcações futuras/em curso; equipa antes da barbearia; remoção; listas públicas/admin; bloqueio de acesso; histórico e faturação preservados.');
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    if (historical) await db.execute('DELETE FROM marcacao WHERE id_marcacao IN (?,?)', [historical, future || 0]);
    if (barber) await db.execute('DELETE FROM barbeiro WHERE id_barbeiro=?', [barber]);
    if (service) await db.execute('DELETE FROM servico WHERE id_servico=?', [service]);
    if (shop) await db.execute('DELETE FROM barbearia WHERE id_barbearia=?', [shop]);
    if (actor) await db.execute('DELETE FROM log_atividade WHERE id_utilizador=?', [actor]);
    if (actor || user) await db.execute('DELETE FROM utilizador WHERE id_utilizador IN (?,?)', [actor || 0, user || 0]);
    await db.end();
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
