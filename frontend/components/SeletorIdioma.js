'use client';

import { useIdioma, useT } from '@/lib/i18n';

export default function SeletorIdioma() {
  const { idioma, mudarIdioma } = useIdioma();
  const t = useT();

  return (
    <div className="seletorIdioma" role="group" aria-label={t('idioma.mudar')}>
      {['pt', 'en'].map((codigo) => (
        <button
          key={codigo}
          type="button"
          className={codigo === idioma ? 'ativo' : ''}
          aria-pressed={codigo === idioma}
          onClick={() => mudarIdioma(codigo)}
        >
          {codigo.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
