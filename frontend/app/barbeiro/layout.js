'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { destinoPorPerfil, useSessao } from '@/lib/sessao';
import { BarbeiroContexto, PERFIS_EQUIPA } from '@/lib/barbeiro';

const CHAVE_BARBEIRO = 'barberflow.barbeiroAtivo';

const ligacoes = [
  { href: '/barbeiro/diario', chave: 'barbeiro.diario.menu' },
  { href: '/barbeiro', chave: 'barbeiro.menu.agenda', exata: true },
  { href: '/barbeiro/clientes', chave: 'barbeiro.menu.clientes' },
  { href: '/barbeiro/ausencias', chave: 'barbeiro.menu.ausencias' },
  { href: '/barbeiro/horario', chave: 'barbeiro.menu.horario' },
];

function lerGuardado() {
  try {
    const valor = Number(sessionStorage.getItem(CHAVE_BARBEIRO));
    return Number.isInteger(valor) && valor > 0 ? valor : null;
  } catch {
    return null;
  }
}

function AreaEquipa({ utilizador, children }) {
  const t = useT();
  const caminho = usePathname();
  const ehBarbeiro = utilizador.perfil === 'barbeiro';
  const barbeiros = useApi(ehBarbeiro ? null : '/gestao/barbeiros');
  const [escolhido, setEscolhido] = useState(null);

  useEffect(() => {
    if (ehBarbeiro || !barbeiros.dados?.length) return;
    const guardado = lerGuardado();
    const existe = barbeiros.dados.some((b) => b.id_barbeiro === guardado);
    setEscolhido(existe ? guardado : barbeiros.dados[0].id_barbeiro);
  }, [ehBarbeiro, barbeiros.dados]);

  function escolher(id) {
    setEscolhido(id);
    try {
      sessionStorage.setItem(CHAVE_BARBEIRO, String(id));
    } catch {
      return;
    }
  }

  const contexto = useMemo(() => {
    if (ehBarbeiro) return { idBarbeiro: utilizador.id_barbeiro, nome: utilizador.nome };
    const atual = barbeiros.dados?.find((b) => b.id_barbeiro === escolhido);
    return { idBarbeiro: atual?.id_barbeiro ?? null, nome: atual?.nome ?? '' };
  }, [ehBarbeiro, utilizador, barbeiros.dados, escolhido]);

  return (
    <div className="contentor painel">
      <aside className="painelMenu">
        <p className="painelMenuTitulo">{t(ehBarbeiro ? 'barbeiro.titulo' : 'barbeiro.tituloEquipa')}</p>
        {!ehBarbeiro && barbeiros.dados?.length > 0 && (
          <label className="campoCompacto seletorBarbeiro">
            <span>{t('barbeiro.agenda.barbeiro')}</span>
            <select value={escolhido ?? ''} onChange={(e) => escolher(Number(e.target.value))}>
              {barbeiros.dados.map((b) => (
                <option key={b.id_barbeiro} value={b.id_barbeiro}>
                  {b.nome}
                  {b.ativo ? '' : ` (${t('gestao.inativo').toLowerCase()})`}
                </option>
              ))}
            </select>
          </label>
        )}
        <nav aria-label={t('barbeiro.titulo')}>
          {(ehBarbeiro ? ligacoes : [...ligacoes, { href: '/gestao', chave: 'barbeiro.menu.gestao' }]).map((ligacao) => {
            const ativa = ligacao.exata ? caminho === ligacao.href : caminho.startsWith(ligacao.href);
            return (
              <Link
                key={ligacao.href}
                href={ligacao.href}
                className={ativa ? 'ativo' : ''}
                aria-current={ativa ? 'page' : undefined}
              >
                {t(ligacao.chave)}
              </Link>
            );
          })}
        </nav>
      </aside>
      <section className="painelConteudo">
        {contexto.idBarbeiro ? (
          <BarbeiroContexto.Provider key={contexto.idBarbeiro} value={contexto}>
            {children}
          </BarbeiroContexto.Provider>
        ) : (
          <p className="aviso" role="status">
            {!ehBarbeiro && barbeiros.dados?.length === 0 ? t('barbeiro.semBarbeiros') : t('geral.aCarregar')}
          </p>
        )}
      </section>
    </div>
  );
}

export default function LayoutBarbeiro({ children }) {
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

  if (!PERFIS_EQUIPA.includes(utilizador.perfil) || (utilizador.perfil === 'barbeiro' && !utilizador.id_barbeiro)) {
    return (
      <div className="contentor pagina">
        <p className="aviso">
          {t(utilizador.perfil === 'barbeiro' ? 'erro.barbeiro_desativado' : 'barbeiro.soEquipa')}{' '}
          <Link href={destinoPorPerfil(utilizador.perfil)} className="ligacaoDestaque">{t('conta.irParaArea')}</Link>
        </p>
      </div>
    );
  }

  return <AreaEquipa utilizador={utilizador}>{children}</AreaEquipa>;
}
