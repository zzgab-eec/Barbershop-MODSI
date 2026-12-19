const pool = require('../config/db');
const { erroHttp, idPositivo } = require('../middlewares/erros');
async function importar(req,res,next) {
  let ligacao;
  try {
    const destino=idPositivo(req.params.idBarbearia,'barbearia_invalida');
    const origem=idPositivo(req.body?.id_origem,'barbearia_invalida');
    if(origem===destino)throw erroHttp(400,'importacao_mesma_barbearia');
    ligacao=await pool.getConnection();await ligacao.beginTransaction();
    const [barbearias]=await ligacao.execute('SELECT id_barbearia FROM barbearia WHERE id_barbearia IN (?, ?) AND removido_em IS NULL ORDER BY id_barbearia FOR UPDATE',[origem,destino]);
    if(barbearias.length!==2)throw erroHttp(404,'barbearia_inexistente');
    const [servicos]=await ligacao.execute('SELECT * FROM servico WHERE id_barbearia = ? AND ativo = TRUE ORDER BY id_servico',[origem]);
    let importados=0;
    for(const s of servicos){
      const [existe]=await ligacao.execute('SELECT id_servico FROM servico WHERE id_barbearia = ? AND (LOWER(TRIM(nome_pt)) = LOWER(TRIM(?)) OR LOWER(TRIM(nome_en)) = LOWER(TRIM(?))) LIMIT 1',[destino,s.nome_pt,s.nome_en]);
      if(existe.length)continue;
      await ligacao.execute('INSERT INTO servico(id_barbearia,nome_pt,nome_en,descricao_pt,descricao_en,duracao_base_min,preco,ativo,foto) VALUES(?,?,?,?,?,?,?,?,?)',[destino,s.nome_pt,s.nome_en,s.descricao_pt,s.descricao_en,s.duracao_base_min,s.preco,s.ativo,s.foto]);importados++;
    }
    await require('../models/Atividade').registarAtividade(req,'servicos_importados','Origem '+origem+' -> '+destino+': '+importados,ligacao);
    await ligacao.commit();res.json({importados,ignorados:servicos.length-importados});
  }catch(erro){if(ligacao)await ligacao.rollback().catch(()=>null);next(erro);}finally{ligacao?.release();}
}
module.exports={importar};
