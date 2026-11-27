'use client';

import { useT } from '@/lib/i18n';

export default function Rodape() {
  const t = useT();

  return (
    <footer className="rodape">
      <div className="contentor">© {new Date().getFullYear()} {t('rodape.direitos')}</div>
    </footer>
  );
}
