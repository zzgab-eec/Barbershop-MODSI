'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useT } from '@/lib/i18n';
import RecuperarPassword from '@/components/RecuperarPassword';
function Conteudo(){const token=useSearchParams().get('token');const t=useT();return token && /^[a-f0-9]{64}$/.test(token)?<RecuperarPassword token={token}/>:<div className="paginaEstreita"><div className="cartao cartaoFormulario"><h1>{t('recuperacao.titulo')}</h1><p className="mensagemErro" role="alert">{t('erro.recuperacao_invalida')}</p><Link className="botao" href="/recuperar-password">{t('recuperacao.novoPedido')}</Link></div></div>;}
export default function Pagina(){return <Suspense fallback={null}><Conteudo/></Suspense>;}
