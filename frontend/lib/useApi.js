'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

export function useApi(caminho) {
  const [estado, setEstado] = useState({ dados: null, erro: null, aCarregar: true });
  const [versao, setVersao] = useState(0);
  const recursoAnterior = useRef(null);

  useEffect(() => {
    if (!caminho) return undefined;
    let ativo = true;
    const recurso = caminho.split('?')[0];
    const mesmoRecurso = recursoAnterior.current === recurso;
    recursoAnterior.current = recurso;
    setEstado((anterior) => (mesmoRecurso ? { ...anterior, aCarregar: true } : { dados: null, erro: null, aCarregar: true }));
    api(caminho)
      .then((dados) => ativo && setEstado({ dados, erro: null, aCarregar: false }))
      .catch((erro) => ativo && setEstado((anterior) => ({ dados: anterior.dados, erro, aCarregar: false })));
    return () => {
      ativo = false;
    };
  }, [caminho, versao]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  return { ...estado, recarregar };
}
