'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useApi } from './useApi';
const Contexto = createContext(null);
const CHAVE = 'barberflow.barbeariaPublica';
export function FornecedorBarbeariaPublica({ children }) {
  const lista = useApi('/barbearias'); const [id, setId] = useState(null);
  useEffect(() => { try { const n=Number(localStorage.getItem(CHAVE)); if(Number.isSafeInteger(n)&&n>0)setId(n); } catch {} }, []);
  const barbearia = lista.dados?.find(b=>b.id_barbearia===id) || lista.dados?.[0] || null;
  useEffect(() => {
    const atualizar = () => lista.recarregar();
    const guardar = e => { if(e.key===CHAVE){const n=Number(e.newValue);if(Number.isSafeInteger(n)&&n>0)setId(n);} if(e.key==='barberflow.barbeariasAtualizadas') atualizar(); };
    window.addEventListener('focus', atualizar); window.addEventListener('storage', guardar); window.addEventListener('barbearias-atualizadas', atualizar);
    const timer=setInterval(()=>{if(!document.hidden)atualizar();},15000);
    return ()=>{clearInterval(timer);window.removeEventListener('focus',atualizar);window.removeEventListener('storage',guardar);window.removeEventListener('barbearias-atualizadas',atualizar);};
  }, [lista.recarregar]);
  function escolher(n){if(!lista.dados?.some(b=>b.id_barbearia===n))return;setId(n);try{localStorage.setItem(CHAVE,String(n));sessionStorage.removeItem('barberflow.rascunhoMarcacao');}catch{}}
  const idBarbearia=barbearia?.id_barbearia;
  const caminho=useCallback(base=>idBarbearia ? base+(base.includes('?')?'&':'?')+'barbearia='+idBarbearia : null,[idBarbearia]);
  return <Contexto.Provider value={{idBarbearia,barbearia,barbearias:lista.dados||[],escolher,caminho,aCarregar:lista.aCarregar&&!lista.dados,erro:lista.erro,recarregar:lista.recarregar}}>{children}</Contexto.Provider>;
}
export function useBarbeariaPublica(){return useContext(Contexto);}
