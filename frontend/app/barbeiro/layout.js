'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT } from '@/lib/i18n';

const ligacoes = [
  { href: '/barbeiro', chave: 'barbeiro.menu.agenda', ativa: true },
  { href: '/barbeiro/clientes', chave: 'barbeiro.menu.clientes', ativa: false },
  { href: '/barbeiro/ausencias', chave: 'barbeiro.menu.ausencias', ativa: false },
  { href: '/barbeiro/horario', chave: 'barbeiro.menu.horario', ativa: false },
];

export default function LayoutBarbeiro({ children }) {
  const t = useT();
  const caminho = usePathname();

  return (
    <div className="contentor painel">
      <aside className="painelMenu">
        <p className="painelMenuTitulo">{t('barbeiro.titulo')}</p>
        <nav>
          {ligacoes.map((ligacao) =>
            ligacao.ativa ? (
              <Link
                key={ligacao.href}
                href={ligacao.href}
                className={caminho === ligacao.href ? 'ativo' : ''}
              >
                {t(ligacao.chave)}
              </Link>
            ) : (
              <span key={ligacao.href} className="desativado" title={t('geral.emBreve')}>
                {t(ligacao.chave)}
                <small>{t('geral.emBreve')}</small>
              </span>
            )
          )}
        </nav>
      </aside>
      <section className="painelConteudo">{children}</section>
    </div>
  );
}
