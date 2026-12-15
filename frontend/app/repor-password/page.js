'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useT } from '@/lib/i18n';
import RecuperarPassword from '@/components/RecuperarPassword';
function Conteudo(){const token=useSearchParams().get('token');const t=useT();return token && /^[a-f0-9]{64}$/.test(token)?<RecuperarPassword token={token}/>:<p className="aviso contentor">{t('erro.recuperacao_invalida')}</p>;}
export default function Pagina(){return <Suspense fallback={null}><Conteudo/></Suspense>;}
