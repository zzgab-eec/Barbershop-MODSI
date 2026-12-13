'use client';

import { useEffect, useMemo, useState } from 'react';
import { useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { GestaoContexto } from '@/lib/gestao';
import GuardaPerfil from '@/components/GuardaPerfil';
import PainelLateral from '@/components/PainelLateral';

const CHAVE_BARBEARIA = 'barberflow.barbeariaAtiva';

const ligacoes = [
  { href: '/gestao', chave: 'gestao.menu.painel', exata: true },
  { href: '/gestao/marcacoes', chave: 'gestao.menu.marcacoes' },
  { href: '/gestao/servicos', chave: 'gestao.menu.servicos' },
  { href: '/gestao/barbeiros', chave: 'gestao.menu.barbeiros' },
  { href: '/gestao/barbearia', chave: 'gestao.menu.barbearia' },
  { href: '/barbeiro', chave: 'gestao.menu.agendas', externa: true },
];

function lerGuardada() {
  try {
    const valor = Number(sessionStorage.getItem(CHAVE_BARBEARIA));
    return Number.isInteger(valor) && valor > 0 ? valor : null;
  } catch {
    return null;
  }
}

function AreaGestao({ utilizador, children }) {
  const t = useT();
  const ehAdmin = utilizador.perfil === 'admin';
  const barbearias = useApi(ehAdmin ? '/admin/barbearias' : null);
  const [escolhida, setEscolhida] = useState(null);

  useEffect(() => {
    const lista = barbearias.dados?.barbearias;
    if (!ehAdmin || !lista?.length) return;
    const guardada = lerGuardada();
    setEscolhida(lista.some((b) => b.id_barbearia === guardada) ? guardada : lista[0].id_barbearia);
  }, [ehAdmin, barbearias.dados]);

  function escolher(id) {
    setEscolhida(id);
    try {
      sessionStorage.setItem(CHAVE_BARBEARIA, String(id));
    } catch {
      return;
    }
  }

  const contexto = useMemo(() => {
    if (!ehAdmin) return { idBarbearia: null, nomeBarbearia: '', pronto: true };
    const atual = barbearias.dados?.barbearias.find((b) => b.id_barbearia === escolhida);
    return { idBarbearia: atual?.id_barbearia ?? null, nomeBarbearia: atual?.nome ?? '', pronto: Boolean(atual) };
  }, [ehAdmin, barbearias.dados, escolhida]);

  const seletor =
    ehAdmin && barbearias.dados?.barbearias.length > 0 ? (
      <label className="campoCompacto seletorBarbeiro">
        <span>{t('gestao.barbearia')}</span>
        <select value={escolhida ?? ''} onChange={(e) => escolher(Number(e.target.value))}>
          {barbearias.dados.barbearias.map((b) => (
            <option key={b.id_barbearia} value={b.id_barbearia}>{b.nome}</option>
          ))}
        </select>
      </label>
    ) : null;

  const menu = ehAdmin ? [...ligacoes, { href: '/admin', chave: 'gestao.menu.backoffice', externa: true }] : ligacoes;

  return (
    <PainelLateral titulo={t('gestao.titulo')} ligacoes={menu} extra={seletor}>
      {contexto.pronto ? (
        <GestaoContexto.Provider key={contexto.idBarbearia ?? 'propria'} value={contexto}>
          {children}
        </GestaoContexto.Provider>
      ) : (
        <p className="aviso" role="status">{t('geral.aCarregar')}</p>
      )}
    </PainelLateral>
  );
}

export default function LayoutGestao({ children }) {
  return (
    <GuardaPerfil perfis={['gestor', 'admin']} mensagem="gestao.soGestores">
      {(utilizador) => <AreaGestao utilizador={utilizador}>{children}</AreaGestao>}
    </GuardaPerfil>
  );
}
