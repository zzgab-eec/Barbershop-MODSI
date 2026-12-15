'use client';
import { useState } from 'react';
import { iniciais } from '@/lib/texto';
export default function FotoBarbeiro({ nome, foto }) {
  const [falhou, setFalhou] = useState(false);
  return foto && !falhou ? <img className="avatar fotoBarbeiro" src={foto} alt={nome} onError={()=>setFalhou(true)} /> : <span className="avatar" aria-hidden="true">{iniciais(nome)}</span>;
}
