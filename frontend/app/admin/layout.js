'use client';

import { useT } from '@/lib/i18n';
import GuardaPerfil from '@/components/GuardaPerfil';
import PainelLateral from '@/components/PainelLateral';

const ligacoes = [
  { href: '/admin', chave: 'admin.menu.resumo', exata: true },
  { href: '/admin/utilizadores', chave: 'admin.menu.utilizadores' },
  { href: '/admin/barbearias', chave: 'admin.menu.barbearias' },
  { href: '/admin/atividade', chave: 'admin.menu.atividade' },
  { href: '/gestao', chave: 'admin.menu.gestao', externa: true },
];

export default function LayoutAdmin({ children }) {
  const t = useT();
  return (
    <GuardaPerfil perfis={['admin']} mensagem="admin.soAdmin">
      {() => (
        <PainelLateral titulo={t('admin.titulo')} ligacoes={ligacoes}>
          {children}
        </PainelLateral>
      )}
    </GuardaPerfil>
  );
}
