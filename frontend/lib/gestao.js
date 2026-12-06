'use client';

import { createContext, useCallback, useContext } from 'react';

export const GestaoContexto = createContext({ idBarbearia: null, nomeBarbearia: '' });

export function useGestao() {
  const contexto = useContext(GestaoContexto);
  const caminho = useCallback(
    (base) => {
      if (!contexto.idBarbearia) return base;
      return `${base}${base.includes('?') ? '&' : '?'}barbearia=${contexto.idBarbearia}`;
    },
    [contexto.idBarbearia]
  );
  return { ...contexto, caminho };
}
