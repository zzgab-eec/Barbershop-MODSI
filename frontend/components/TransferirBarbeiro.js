'use client';
import {useState} from 'react';
import {useSessao} from '@/lib/sessao';
import {useApi} from '@/lib/useApi';
import {useGestao} from '@/lib/gestao';
import {useT} from '@/lib/i18n';
import {api} from '@/lib/api';
import {mensagemErro} from '@/lib/erros';
export default function TransferirBarbeiro({barbeiro,onGuardado}){const t=useT();const {utilizador}=useSessao();const {idBarbearia}=useGestao();const lista=useApi(utilizador?.perfil==='admin'?'/admin/barbearias':null);const [aberto,setAberto]=useState(false);const [destino,setDestino]=useState('');const [erro,setErro]=useState('');const [enviar,setEnviar]=useState(false);if(utilizador?.perfil!=='admin')return null;const opcoes=lista.dados?.barbearias.filter(b=>b.ativa&&b.id_barbearia!==idBarbearia)||[];
async function guardar(e){e.preventDefault();setEnviar(true);setErro('');try{await api('/admin/barbeiros/'+barbeiro.id_barbeiro+'/transferir',{metodo:'POST',corpo:{id_origem:idBarbearia,id_destino:Number(destino)}});onGuardado(t('transferir.ok'));}catch(e){setErro(mensagemErro(t,e));setEnviar(false);}}
return <div className="margemTopo">{!aberto?<button type="button" className="botao botaoSecundario" disabled={!opcoes.length} onClick={()=>setAberto(true)}>{t('transferir.botao')}</button>:<form className="formulario painelAlteracao" onSubmit={guardar}><p>{t('transferir.ajuda')}</p><label className="campo"><span>{t('transferir.destino')}</span><select required value={destino} onChange={e=>setDestino(e.target.value)} disabled={enviar}><option value="">{t('importar.escolher')}</option>{opcoes.map(b=><option key={b.id_barbearia} value={b.id_barbearia}>{b.nome}</option>)}</select></label>{erro&&<p role="alert" className="mensagemErro">{erro}</p>}<div className="acoes"><button className="botao" disabled={enviar||!destino}>{t(enviar?'geral.aEnviar':'transferir.confirmar')}</button><button type="button" className="botao botaoSecundario" disabled={enviar} onClick={()=>setAberto(false)}>{t('gestao.cancelar')}</button></div></form>}</div>;}
