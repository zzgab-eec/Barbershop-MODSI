'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export function useApi(caminho) {
  const [estado, setEstado] = useState({ dados: null, erro: null, aCarregar: true });

  useEffect(() => {
    if (!caminho) return undefined;
    let ativo = true;
    setEstado((anterior) => ({ ...anterior, aCarregar: true }));
    api(caminho)
      .then((dados) => ativo && setEstado({ dados, erro: null, aCarregar: false }))
      .catch((erro) => ativo && setEstado({ dados: null, erro, aCarregar: false }));
    return () => {
      ativo = false;
    };
  }, [caminho]);

  return estado;
}
