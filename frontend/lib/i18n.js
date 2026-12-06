'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import pt from '@/locales/pt.json';
import en from '@/locales/en.json';

const dicionarios = { pt, en };
const IdiomaContexto = createContext(null);

function lerCookie() {
  const m = document.cookie.match(/(?:^|; )lang=(pt|en)/);
  return m ? m[1] : null;
}

export function FornecedorIdioma({ idiomaInicial = 'pt', children }) {
  const [idioma, setIdioma] = useState(idiomaInicial === 'en' ? 'en' : 'pt');

  useEffect(() => {
    const guardado = lerCookie();
    if (guardado && guardado !== idioma) setIdioma(guardado);
  }, []);

  useEffect(() => {
    document.documentElement.lang = idioma;
  }, [idioma]);

  const mudarIdioma = useCallback((novo) => {
    document.cookie = `lang=${novo}; path=/; max-age=31536000; SameSite=Lax`;
    setIdioma(novo);
  }, []);

  return (
    <IdiomaContexto.Provider value={{ idioma, mudarIdioma }}>
      {children}
    </IdiomaContexto.Provider>
  );
}

export function useIdioma() {
  return useContext(IdiomaContexto);
}

export function useT() {
  const { idioma } = useIdioma();
  return useCallback(
    (chave, valores = {}) => {
      const texto = dicionarios[idioma][chave] ?? dicionarios.pt[chave] ?? chave;
      return texto.replace(/\{(\w+)\}/g, (_, nome) => valores[nome] ?? '');
    },
    [idioma]
  );
}
