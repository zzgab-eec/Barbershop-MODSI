'use client';

import { useT } from '@/lib/i18n';

export default function EstadoCarregamento({ aCarregar, erro, vazio, onTentar, children }) {
  const t = useT();

  if (aCarregar) return <p className="aviso" role="status">{t('geral.aCarregar')}</p>;
  if (erro) {
    return (
      <div className="aviso avisoErro" role="alert">
        <p className="avisoTexto">{t('geral.erroCarregar')}</p>
        {onTentar && (
          <button type="button" className="botao botaoSecundario" onClick={onTentar}>
            {t('geral.tentarOutraVez')}
          </button>
        )}
      </div>
    );
  }
  if (vazio) return <p className="aviso" role="status">{t('geral.vazio')}</p>;
  return children;
}
