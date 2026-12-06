'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT } from '@/lib/i18n';

export default function PainelLateral({ titulo, ligacoes, extra, children }) {
  const t = useT();
  const caminho = usePathname();

  return (
    <div className="contentor painel">
      <aside className="painelMenu">
        <p className="painelMenuTitulo">{titulo}</p>
        {extra}
        <nav aria-label={titulo}>
          {ligacoes.map((ligacao) => {
            const ativa = ligacao.exata ? caminho === ligacao.href : caminho.startsWith(ligacao.href);
            return (
              <Link
                key={ligacao.href}
                href={ligacao.href}
                className={`${ativa ? 'ativo' : ''}${ligacao.externa ? ' ligacaoSecundaria' : ''}`}
                aria-current={ativa ? 'page' : undefined}
              >
                {t(ligacao.chave)}
              </Link>
            );
          })}
        </nav>
      </aside>
      <section className="painelConteudo">{children}</section>
    </div>
  );
}
