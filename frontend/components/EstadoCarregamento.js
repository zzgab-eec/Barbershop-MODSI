'use client';

import { useT } from '@/lib/i18n';

export default function EstadoCarregamento({ aCarregar, erro, vazio, children }) {
  const t = useT();

  if (aCarregar) return <p className="aviso">{t('geral.aCarregar')}</p>;
  if (erro) return <p className="aviso avisoErro">{t('geral.erroCarregar')}</p>;
  if (vazio) return <p className="aviso">{t('geral.vazio')}</p>;
  return children;
}
