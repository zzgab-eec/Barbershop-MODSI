'use client';
import { useState } from 'react';
import { useApi } from '@/lib/useApi';
import { api } from '@/lib/api';
import { mensagemErro } from '@/lib/erros';
import { useT } from '@/lib/i18n';
import { GestaoContexto } from '@/lib/gestao';
import Servicos from '@/app/gestao/servicos/page';
function Importacao({ destino, barbearias, onImportado }) {
  const t=useT();const [aberto,setAberto]=useState(false);const [origem,setOrigem]=useState('');const [enviar,setEnviar]=useState(false);const [erro,setErro]=useState('');const [mensagem,setMensagem]=useState('');
  const opcoes=barbearias.filter(b=>b.id_barbearia!==destino.id_barbearia);
  async function importar(e){e.preventDefault();setEnviar(true);setErro('');setMensagem('');try{const d=await api('/admin/barbearias/'+destino.id_barbearia+'/importar-servicos',{metodo:'POST',corpo:{id_origem:Number(origem)}});setMensagem(t('importar.resultado',d));setAberto(false);onImportado();}catch(e){setErro(mensagemErro(t,e));}finally{setEnviar(false);}}
  return <div className="margemTopo">{!aberto?<button type="button" className="botao botaoSecundario" disabled={!opcoes.length} onClick={()=>{setAberto(true);setErro('');setMensagem('');}}>{t('importar.botao')}</button>:<form className="cartao formulario" onSubmit={importar}><h2>{t('importar.botao')}</h2><p className="textoSuave">{t('importar.ajuda',{nome:destino.nome})}</p><label className="campo"><span>{t('importar.origem')}</span><select required value={origem} onChange={e=>setOrigem(e.target.value)} disabled={enviar}><option value="">{t('importar.escolher')}</option>{opcoes.map(b=><option key={b.id_barbearia} value={b.id_barbearia}>{b.nome}</option>)}</select></label><div className="acoes"><button className="botao" disabled={enviar||!origem}>{t(enviar?'geral.aEnviar':'importar.confirmar')}</button><button type="button" className="botao botaoSecundario" disabled={enviar} onClick={()=>setAberto(false)}>{t('gestao.cancelar')}</button></div></form>}{erro&&<p role="alert" className="mensagemErro">{erro}</p>}{mensagem&&<p role="status" className="mensagemSucesso">{mensagem}</p>}</div>;
}
export default function ServicosAdmin() {
  const t=useT();const lista=useApi('/admin/barbearias');const [id,setId]=useState(null);const [versao,setVersao]=useState(0);
  const escolhida=lista.dados?.barbearias.find(b=>b.id_barbearia===id)||lista.dados?.barbearias[0];
  return <>{lista.erro&&<p role="alert">{t('erro.generico')}</p>}{escolhida&&<><label className="campo"><span>{t('gestao.barbearia')}</span><select value={escolhida.id_barbearia} onChange={e=>setId(Number(e.target.value))}>{lista.dados.barbearias.map(b=><option key={b.id_barbearia} value={b.id_barbearia}>{b.nome}</option>)}</select></label><Importacao key={escolhida.id_barbearia} destino={escolhida} barbearias={lista.dados.barbearias} onImportado={()=>setVersao(v=>v+1)}/><GestaoContexto.Provider key={escolhida.id_barbearia+'-'+versao} value={{idBarbearia:escolhida.id_barbearia}}><Servicos/></GestaoContexto.Provider></>}</>;
}
