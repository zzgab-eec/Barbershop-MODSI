'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { useT } from '@/lib/i18n';
import { destinoPorPerfil, useSessao } from '@/lib/sessao';
import SeletorIdioma from '@/components/SeletorIdioma';

export default function Cabecalho() {
  const cabecalho = useRef(null);
  useEffect(() => {
    const atualizar = () => document.documentElement.style.setProperty('--altura-cabecalho', cabecalho.current.getBoundingClientRect().height + 'px');
    const observer = new ResizeObserver(atualizar);
    observer.observe(cabecalho.current);
    atualizar();
    return () => observer.disconnect();
  }, []);
  const t = useT();
  const { utilizador, aCarregar, sair } = useSessao();
  const perfil = utilizador?.perfil;
  const mostrarMarcar = !utilizador || perfil === 'cliente';

  return (
    <header ref={cabecalho} className="cabecalho">
      <div className="contentor cabecalhoInterior">
        <Link href="/" className="marca" aria-label="BarberFlow">
          <span className="marcaSimbolo" aria-hidden="true">B</span>
          <span className="marcaTexto">BarberFlow</span>
        </Link>
        <nav className="navegacao">
          <Link href="/#servicos">{t('nav.servicos')}</Link>
          <Link href="/#barbeiros">{t('nav.barbeiros')}</Link>
          <Link href="/#localizacao">{t('localizacao.menu')}</Link>
        </nav>
        <div className="cabecalhoAcoes">
          <SeletorIdioma />
          {!aCarregar && !utilizador && (
            <Link href="/login" className="botao botaoSecundario">{t('nav.entrar')}</Link>
          )}
          {perfil === 'cliente' && (
            <Link href="/minhas-marcacoes" className="botao botaoSecundario">
              <span className="textoLongo">{t('nav.minhasMarcacoes')}</span>
              <span className="textoCurto">{t('nav.marcacoes')}</span>
            </Link>
          )}
          {['barbeiro', 'gestor', 'admin'].includes(perfil) && (
            <Link href={destinoPorPerfil(perfil)} className="botao botaoSecundario">
              <span className="textoLongo">{t(`nav.area.${perfil}`)}</span>
              <span className="textoCurto">{t('nav.area')}</span>
            </Link>
          )}
          {utilizador && (
            <Link href="/perfil" className="botao botaoSecundario" aria-label={t('nav.perfil')} title={t('nav.perfil')}>
              <span className="textoLongo">{t('nav.perfil')}</span>
              <span className="textoCurto" aria-hidden="true">{utilizador.nome.charAt(0).toUpperCase()}</span>
            </Link>
          )}
          {utilizador && (
            <button type="button" className="botao botaoSecundario" onClick={sair}>
              {t('nav.sair')}
            </button>
          )}
          {mostrarMarcar && (
            <Link href="/marcar" className={`botao${utilizador ? ' ocultarMovel' : ''}`}>{t('nav.marcar')}</Link>
          )}
        </div>
      </div>
    </header>
  );
}
