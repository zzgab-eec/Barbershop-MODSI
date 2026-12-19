const pool=require('../config/db');
const {erroHttp,idPositivo}=require('../middlewares/erros');
async function transferir(req,res,next){let c;try{
 const id=idPositivo(req.params.idBarbeiro,'barbeiro_invalido');const destino=idPositivo(req.body?.id_destino,'barbearia_invalida');const origem=idPositivo(req.body?.id_origem,'barbearia_invalida');
 if(destino===origem)throw erroHttp(400,'transferencia_mesma_barbearia');
 c=await pool.getConnection();await c.beginTransaction();
 const [[b]]=await c.execute('SELECT id_barbearia FROM barbeiro WHERE id_barbeiro=? AND removido_em IS NULL FOR UPDATE',[id]);if(!b)throw erroHttp(404,'barbeiro_inexistente');if(b.id_barbearia!==origem)throw erroHttp(409,'transferencia_desatualizada');
 const [[ba]]=await c.execute('SELECT hora_abertura,hora_fecho FROM barbearia WHERE id_barbearia=? AND ativa=TRUE FOR UPDATE',[destino]);if(!ba)throw erroHttp(404,'barbearia_inexistente');
 const [[f]]=await c.execute("SELECT COUNT(*) AS n FROM marcacao WHERE id_barbeiro=? AND estado='confirmada' AND inicio>=NOW()",[id]);if(Number(f.n))throw erroHttp(409,'transferencia_marcacoes');
 await c.execute('UPDATE barbeiro SET id_barbearia=? WHERE id_barbeiro=?',[destino,id]);
 await c.execute('DELETE FROM horario_barbeiro WHERE id_barbeiro=? AND (hora_fim<=? OR hora_inicio>=?)',[id,ba.hora_abertura,ba.hora_fecho]);
 await c.execute('UPDATE horario_barbeiro SET hora_inicio=GREATEST(hora_inicio,?),hora_fim=LEAST(hora_fim,?) WHERE id_barbeiro=?',[ba.hora_abertura,ba.hora_fecho,id]);
 await require('../models/Atividade').registarAtividade(req,'barbeiro_transferido','#'+id+': '+origem+' -> '+destino,c);await c.commit();res.json({id_barbeiro:id,id_barbearia:destino});
 }catch(e){if(c)await c.rollback().catch(()=>null);next(e);}finally{c?.release();}}
module.exports={transferir};
