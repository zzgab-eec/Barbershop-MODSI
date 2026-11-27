'use client';

import Link from 'next/link';
import { useT } from '@/lib/i18n';
import SeletorIdioma from '@/components/SeletorIdioma';

export default function Cabecalho() {
  const t = useT();

  return (
    <header className="cabecalho">
      <div className="contentor cabecalhoInterior">
        <Link href="/" className="marca">
          <span className="marcaSimbolo" aria-hidden="true">B</span>
          BarberFlow
        </Link>
        <nav className="navegacao">
          <Link href="/#servicos">{t('nav.servicos')}</Link>
          <Link href="/#barbeiros">{t('nav.barbeiros')}</Link>
        </nav>
        <div className="cabecalhoAcoes">
          <SeletorIdioma />
          <Link href="/login" className="botao botaoSecundario">{t('nav.entrar')}</Link>
          <Link href="/marcar" className="botao">{t('nav.marcar')}</Link>
        </div>
      </div>
    </header>
  );
}
