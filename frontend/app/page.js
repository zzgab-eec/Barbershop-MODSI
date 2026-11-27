'use client';

import Link from 'next/link';
import { useT } from '@/lib/i18n';
import ListaServicos from '@/components/ListaServicos';
import ListaBarbeiros from '@/components/ListaBarbeiros';

export default function PaginaInicial() {
  const t = useT();

  return (
    <>
      <section className="destaque">
        <div className="contentor">
          <h1>{t('inicio.titulo')}</h1>
          <p>{t('inicio.subtitulo')}</p>
          <div className="destaqueAcoes">
            <Link href="/marcar" className="botao botaoGrande">{t('inicio.botao')}</Link>
            <Link href="/#servicos" className="botao botaoSecundario botaoGrande">{t('inicio.verServicos')}</Link>
          </div>
        </div>
      </section>

      <section id="servicos" className="seccao">
        <div className="contentor">
          <h2>{t('servicos.titulo')}</h2>
          <p className="seccaoSubtitulo">{t('servicos.subtitulo')}</p>
          <ListaServicos />
        </div>
      </section>

      <section id="barbeiros" className="seccao seccaoAlternada">
        <div className="contentor">
          <h2>{t('barbeiros.titulo')}</h2>
          <p className="seccaoSubtitulo">{t('barbeiros.subtitulo')}</p>
          <ListaBarbeiros />
        </div>
      </section>
    </>
  );
}
