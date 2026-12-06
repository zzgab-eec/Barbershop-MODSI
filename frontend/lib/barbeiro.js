'use client';

import { createContext, useContext } from 'react';

export const BarbeiroContexto = createContext({ idBarbeiro: null, nome: '' });

export function useBarbeiroAtivo() {
  return useContext(BarbeiroContexto);
}

export const PERFIS_EQUIPA = ['barbeiro', 'gestor', 'admin'];
