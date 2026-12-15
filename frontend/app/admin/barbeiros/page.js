'use client';
import { useState } from 'react';
import { useApi } from '@/lib/useApi';
import { useT } from '@/lib/i18n';
import { GestaoContexto } from '@/lib/gestao';
import Barbeiros from '@/app/gestao/barbeiros/page';
export default function BarbeirosAdmin() {
  const t = useT();
  const lista = useApi('/admin/barbearias');
  const [id, setId] = useState(null);
  const escolhida = lista.dados?.barbearias.find(b => b.id_barbearia === id) || lista.dados?.barbearias[0];
  return <>{lista.erro && <p role="alert">{t('erro.generico')}</p>}{escolhida && <><label className="campo"><span>{t('gestao.barbearia')}</span><select value={escolhida.id_barbearia} onChange={e=>setId(Number(e.target.value))}>{lista.dados.barbearias.map(b=><option key={b.id_barbearia} value={b.id_barbearia}>{b.nome}</option>)}</select></label><GestaoContexto.Provider key={escolhida.id_barbearia} value={{idBarbearia:escolhida.id_barbearia}}><Barbeiros /></GestaoContexto.Provider></>}</>;
}
