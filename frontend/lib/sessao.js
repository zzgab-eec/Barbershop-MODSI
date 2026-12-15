'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/api';

const SessaoContexto = createContext(null);

export function FornecedorSessao({ children }) {
  const caminho = usePathname();
  const router = useRouter();
  const [utilizador, setUtilizador] = useState(null);
  const [aCarregar, setACarregar] = useState(true);

  useEffect(() => {
    let ativo = true;
    api('/auth/eu')
      .then((dados) => ativo && setUtilizador(dados))
      .catch(() => ativo && setUtilizador(null))
      .finally(() => ativo && setACarregar(false));
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (!aCarregar && utilizador && !utilizador.telefone && caminho !== '/perfil') router.replace('/perfil');
  }, [aCarregar, utilizador, caminho, router]);

  const sair = useCallback(async () => {
    await api('/auth/sair', { metodo: 'POST' }).catch(() => null);
    window.location.assign('/');
  }, []);

  return (
    <SessaoContexto.Provider value={{ utilizador, aCarregar, definirUtilizador: setUtilizador, sair }}>
      {children}
    </SessaoContexto.Provider>
  );
}

export function useSessao() {
  return useContext(SessaoContexto);
}

export function destinoPorPerfil(perfil) {
  if (perfil === 'cliente') return '/minhas-marcacoes';
  if (perfil === 'barbeiro') return '/barbeiro';
  if (perfil === 'gestor') return '/gestao';
  if (perfil === 'admin') return '/admin';
  return '/';
}

const ORIGEM_INTERNA = 'http://barberflow.invalid';

export const ROTAS_EQUIPA = ['/barbeiro', '/gestao', '/admin'];

export function ehRotaEquipa(caminho) {
  return ROTAS_EQUIPA.some((rota) => caminho === rota || caminho.startsWith(`${rota}/`) || caminho.startsWith(`${rota}?`));
}

export function destinoSeguro(valor) {
  if (typeof valor !== 'string' || !valor.startsWith('/')) return null;
  if (/[\u0000-\u0020\\]/.test(valor) || valor.startsWith('//')) return null;
  try {
    const url = new URL(valor, ORIGEM_INTERNA);
    if (url.origin !== ORIGEM_INTERNA) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
