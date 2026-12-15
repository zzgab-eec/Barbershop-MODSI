'use client';

import { useEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';

export default function VideoDestaque() {
  const video = useRef(null);
  const pausadoPeloUtilizador = useRef(false);
  const [aTocar, setATocar] = useState(false);
  const t = useT();

  function reproduzir() {
    const elemento = video.current;
    if (!elemento || pausadoPeloUtilizador.current) return;
    elemento.muted = true;
    elemento.defaultMuted = true;
    elemento.play().catch(() => {});
  }

  useEffect(() => {
    reproduzir();
    const retomar = () => { if (!document.hidden) reproduzir(); };
    document.addEventListener('visibilitychange', retomar);
    window.addEventListener('pageshow', retomar);
    return () => {
      document.removeEventListener('visibilitychange', retomar);
      window.removeEventListener('pageshow', retomar);
    };
  }, []);

  function alternar() {
    const elemento = video.current;
    if (!elemento) return;
    pausadoPeloUtilizador.current = !elemento.paused;
    if (pausadoPeloUtilizador.current) elemento.pause();
    else reproduzir();
  }

  return <>
    <video ref={video} className="destaqueVideo" autoPlay muted loop playsInline preload="auto" poster="/videos/barbearia-fundo.jpg" aria-hidden="true" onLoadedData={reproduzir} onCanPlay={reproduzir} onPlay={() => setATocar(true)} onPause={() => setATocar(false)}>
      <source src="/videos/barbearia-fundo.mp4" type="video/mp4" />
    </video>
    <span className="destaqueSombra" aria-hidden="true" />
    <button type="button" className="destaqueVideoControlo" onClick={alternar} aria-label={t(aTocar ? 'inicio.pausarVideo' : 'inicio.reproduzirVideo')}>{aTocar ? 'Ⅱ' : '▶'}</button>
  </>;
}
