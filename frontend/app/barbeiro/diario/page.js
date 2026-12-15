'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useBarbeiroAtivo } from '@/lib/barbeiro';
import { useApi } from '@/lib/useApi';
import { api } from '@/lib/api';
import { useIdioma, useT } from '@/lib/i18n';
import { mensagemErro } from '@/lib/erros';
import { formatarDataHora } from '@/lib/datas';
import EstadoCarregamento from '@/components/EstadoCarregamento';
function Entrada({ m, idBarbeiro, onGuardado }) {
  const t = useT(); const { idioma } = useIdioma(); const [editar,setEditar]=useState(false);
  const [campos,setCampos]=useState({descricao:m.descricao || '',produtos_usados:m.produtos_usados || '',observacoes:m.observacoes || ''});
  const [erro,setErro]=useState(''); const [enviar,setEnviar]=useState(false);
  async function guardar(e) { e.preventDefault(); setEnviar(true); setErro(''); try { await api('/barbeiros/'+idBarbeiro+'/diario/'+m.id_marcacao,{metodo:'PUT',corpo:campos});setEditar(false);onGuardado();} catch(e){setErro(mensagemErro(t,e));}finally{setEnviar(false);} }
  return <li className="cartao blocoFicha"><h2><Link href={'/barbeiro/clientes/'+m.id_cliente}>{m.cliente}</Link></h2><p>{formatarDataHora(m.inicio,idioma)} · {idioma==='en'?m.nome_en:m.nome_pt}</p>{editar ? <form className="formulario" onSubmit={guardar}>{['descricao','produtos_usados','observacoes'].map(k=><label className="campo" key={k}><span>{t('barbeiro.diario.'+(k==='produtos_usados'?'produtos':k))}</span><textarea value={campos[k]} required={k==='descricao'} maxLength={k==='descricao'?500:255} placeholder={k==='descricao'?t('barbeiro.diario.descricaoExemplo'):undefined} onChange={e=>setCampos(c=>({...c,[k]:e.target.value}))}/></label>)}{erro && <p className="mensagemErro" role="alert">{erro}</p>}<div className="acoes"><button className="botao" disabled={enviar}>{t('gestao.guardar')}</button><button type="button" className="botao botaoSecundario" disabled={enviar} onClick={()=>setEditar(false)}>{t('gestao.cancelar')}</button></div></form> : <>{m.descricao ? <dl className="diario"><dt>{t('barbeiro.diario.descricao')}</dt><dd>{m.descricao}</dd>{m.produtos_usados && <><dt>{t('barbeiro.diario.produtos')}</dt><dd>{m.produtos_usados}</dd></>}{m.observacoes && <><dt>{t('barbeiro.diario.observacoes')}</dt><dd>{m.observacoes}</dd></>}</dl> : <p className="textoSuave">{t('barbeiro.diario.semNota')}</p>}<button type="button" className="botao botaoSecundario" onClick={()=>{setCampos({descricao:m.descricao||'',produtos_usados:m.produtos_usados||'',observacoes:m.observacoes||''});setErro('');setEditar(true);}}>{t(m.descricao?'gestao.editar':'barbeiro.diario.adicionar')}</button></>}</li>;
}
export default function Diario() {
  const t=useT(); const {idBarbeiro}=useBarbeiroAtivo(); const lista=useApi(idBarbeiro?'/barbeiros/'+idBarbeiro+'/diario':null);const [pesquisa,setPesquisa]=useState('');
  const linhas=lista.dados?.filter(m=>m.cliente.toLowerCase().includes(pesquisa.toLowerCase()));
  return <><div className="painelTopo"><div><h1>{t('barbeiro.diario.menu')}</h1><p className="painelData">{t('barbeiro.diario.subtitulo')}</p></div></div><label className="campo margemTopoGrande"><span>{t('barbeiro.clientes.pesquisar')}</span><input type="search" value={pesquisa} onChange={e=>setPesquisa(e.target.value)}/></label><EstadoCarregamento aCarregar={lista.aCarregar} erro={lista.erro} onTentar={lista.recarregar}>{linhas?.length===0?<p className="aviso">{t('barbeiro.diario.vazio')}</p>:<ul className="pilhaPerfil margemTopoGrande">{linhas?.map(m=><Entrada key={m.id_marcacao} m={m} idBarbeiro={idBarbeiro} onGuardado={lista.recarregar}/>)}</ul>}</EstadoCarregamento></>;
}
