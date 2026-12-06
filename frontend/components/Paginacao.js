'use client';

import { useT } from '@/lib/i18n';

export default function Paginacao({ pagina, paginas, total, onMudar }) {
  const t = useT();
  return (
    <nav className="paginacao" aria-label={t('paginacao.rotulo')}>
      <span aria-live="polite">{t('paginacao.resumo', { pagina, paginas, total })}</span>
      <div className="acoes semMargem">
        <button type="button" className="botao botaoSecundario" disabled={pagina <= 1} onClick={() => onMudar(pagina - 1)}>
          ‹ {t('paginacao.anterior')}
        </button>
        <button type="button" className="botao botaoSecundario" disabled={pagina >= paginas} onClick={() => onMudar(pagina + 1)}>
          {t('paginacao.seguinte')} ›
        </button>
      </div>
    </nav>
  );
}
