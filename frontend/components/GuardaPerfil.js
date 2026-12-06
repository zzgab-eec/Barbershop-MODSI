'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useT } from '@/lib/i18n';
import { destinoPorPerfil, useSessao } from '@/lib/sessao';

export default function GuardaPerfil({ perfis, mensagem, children }) {
  const t = useT();
  const router = useRouter();
  const caminho = usePathname();
  const { utilizador, aCarregar } = useSessao();

  useEffect(() => {
    if (!aCarregar && !utilizador) router.replace(`/login?seguinte=${encodeURIComponent(caminho)}`);
  }, [aCarregar, utilizador, caminho, router]);

  if (aCarregar || !utilizador) {
    return (
      <div className="contentor pagina">
        <p className="aviso" role="status">{t('geral.aCarregar')}</p>
      </div>
    );
  }

  if (!perfis.includes(utilizador.perfil)) {
    return (
      <div className="contentor pagina">
        <p className="aviso">
          {t(mensagem)}{' '}
          <Link href={destinoPorPerfil(utilizador.perfil)} className="ligacaoDestaque">{t('conta.irParaArea')}</Link>
        </p>
      </div>
    );
  }

  return children(utilizador);
}
