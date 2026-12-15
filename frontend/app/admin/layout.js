'use client';

import { useT } from '@/lib/i18n';
import GuardaPerfil from '@/components/GuardaPerfil';
import PainelLateral from '@/components/PainelLateral';

const ligacoes = [
  { href: '/admin', chave: 'admin.menu.resumo', exata: true },
  { href: '/admin/estatisticas', chave: 'admin.estatisticas.titulo' },
  { href: '/admin/utilizadores', chave: 'admin.menu.utilizadores' },
  { href: '/admin/servicos', chave: 'gestao.menu.servicos' },
  { href: '/admin/barbeiros', chave: 'gestao.menu.barbeiros' },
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
