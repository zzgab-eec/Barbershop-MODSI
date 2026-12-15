'use client';
import { useState } from 'react';
export default function FotoServico({ foto, nome }) {
  const [erro, setErro] = useState(false);
  return foto && !erro ? <img className="fotoServico" src={foto} alt={nome} loading="lazy" onError={()=>setErro(true)} /> : null;
}
