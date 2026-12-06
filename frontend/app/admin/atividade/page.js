'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { formatarDataCurta } from '@/lib/datas';
import EstadoCarregamento from '@/components/EstadoCarregamento';
import Paginacao from '@/components/Paginacao';

function nomeAcao(t, acao) {
  const chave = `acao.${acao}`;
  const texto = t(chave);
  return texto === chave ? acao : texto;
}

function RegistoAtividade() {
  const t = useT();
  const { idioma } = useIdioma();
  const parametrosUrl = useSearchParams();
  const inicial = { pesquisa: '', acao: (parametrosUrl.get('acao') || '').slice(0, 50), de: '', ate: '' };
  const [rascunho, setRascunho] = useState(inicial);
  const [filtros, setFiltros] = useState(inicial);
  const [pagina, setPagina] = useState(1);
  const parametros = new URLSearchParams({ pagina: String(pagina) });
  for (const [chave, valor] of Object.entries(filtros)) if (valor) parametros.set(chave, valor);
  const registo = useApi(`/admin/atividade?${parametros.toString()}`);
  const d = registo.dados;

  useEffect(() => {
    if (d && d.total > 0 && d.pagina > d.paginas) setPagina(d.paginas);
  }, [d]);

  function mudar(e) {
    const { name, value } = e.target;
    setRascunho((atual) => ({ ...atual, [name]: value }));
  }

  function aplicar(e) {
    e.preventDefault();
    setPagina(1);
    setFiltros(rascunho);
  }

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('admin.atividade.titulo')}</h1>
          <p className="painelData">{t('admin.atividade.subtitulo')}</p>
        </div>
      </div>

      <form className="cartao filtros margemTopoGrande" onSubmit={aplicar}>
        <label className="campo campoLargo">
          <span>{t('barbeiro.clientes.pesquisar')}</span>
          <input type="search" name="pesquisa" value={rascunho.pesquisa} maxLength={100} placeholder={t('admin.atividade.pesquisaExemplo')} onChange={mudar} />
        </label>
        <label className="campo">
          <span>{t('admin.atividade.acao')}</span>
          <select name="acao" value={rascunho.acao} onChange={mudar}>
            <option value="">{t('gestao.marcacoes.todos')}</option>
            {(d?.acoes ?? (rascunho.acao ? [rascunho.acao] : [])).map((a) => (
              <option key={a} value={a}>{nomeAcao(t, a)}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>{t('gestao.marcacoes.de')}</span>
          <input type="date" name="de" value={rascunho.de} onChange={mudar} />
        </label>
        <label className="campo">
          <span>{t('gestao.marcacoes.ate')}</span>
          <input type="date" name="ate" value={rascunho.ate} onChange={mudar} />
        </label>
        <div className="acoes semMargem filtrosAcoes">
          <button type="submit" className="botao">{t('gestao.marcacoes.filtrar')}</button>
        </div>
      </form>

      <div className="margemTopoGrande">
        <EstadoCarregamento aCarregar={registo.aCarregar && !d} erro={!d && registo.erro} onTentar={registo.recarregar}>
          {d && (d.linhas.length === 0 && d.total === 0 ? (
            <p className="aviso" role="status">{t('admin.atividade.semResultados')}</p>
          ) : (
            <>
              <div role="region" tabIndex={0} aria-label={t('geral.tabela')} className={`tabelaContentor${registo.aCarregar ? ' aAtualizar' : ''}`}>
                <table className="tabela">
                  <thead>
                    <tr>
                      <th scope="col">{t('conta.colData')}</th>
                      <th scope="col">{t('admin.atividade.utilizador')}</th>
                      <th scope="col">{t('admin.atividade.acao')}</th>
                      <th scope="col">{t('admin.atividade.detalhe')}</th>
                      <th scope="col">IP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.linhas.map((l) => (
                      <tr key={l.id_log}>
                        <td>{formatarDataCurta(l.data, idioma)}</td>
                        <td>
                          {l.nome || <span className="textoSuave">{t('admin.atividade.anonimo')}</span>}
                          {l.perfil && <span className="textoSuave celulaSecundaria">{t(`perfil.${l.perfil}`)}</span>}
                        </td>
                        <td>
                          <span className={`etiquetaAcao${l.acao === 'login_falhado' ? ' etiquetaAlerta' : ''}`}>{nomeAcao(t, l.acao)}</span>
                        </td>
                        <td className="celulaDetalhe" title={l.detalhe || undefined}>{l.detalhe || '—'}</td>
                        <td className="textoSuave">{l.ip || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Paginacao pagina={d.pagina} paginas={d.paginas} total={d.total} onMudar={setPagina} />
            </>
          ))}
        </EstadoCarregamento>
      </div>
    </>
  );
}

export default function PaginaAtividade() {
  return (
    <Suspense fallback={null}>
      <RegistoAtividade />
    </Suspense>
  );
}
