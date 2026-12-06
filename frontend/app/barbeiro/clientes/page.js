'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { useBarbeiroAtivo } from '@/lib/barbeiro';
import { formatarData, formatarDataHora } from '@/lib/datas';
import EstadoCarregamento from '@/components/EstadoCarregamento';

const LINHAS_POR_PAGINA = 10;

function normalizar(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

export default function ClientesBarbeiro() {
  const t = useT();
  const { idioma } = useIdioma();
  const { idBarbeiro, nome } = useBarbeiroAtivo();
  const clientes = useApi(`/barbeiros/${idBarbeiro}/clientes`);
  const [pesquisa, setPesquisa] = useState('');
  const [visiveis, setVisiveis] = useState(LINHAS_POR_PAGINA);

  const filtrados = useMemo(() => {
    const termo = normalizar(pesquisa.trim());
    const lista = clientes.dados ?? [];
    if (!termo) return lista;
    return lista.filter((c) => normalizar(c.nome).includes(termo) || (c.telefone || '').replace(/\s/g, '').includes(termo.replace(/\s/g, '')));
  }, [clientes.dados, pesquisa]);

  const mostrados = filtrados.slice(0, visiveis);

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('barbeiro.clientes.titulo')}</h1>
          <p className="painelData">{t('barbeiro.clientes.subtitulo', { nome })}</p>
        </div>
        <label className="campoCompacto campoPesquisa">
          <span>{t('barbeiro.clientes.pesquisar')}</span>
          <input
            type="search"
            className="campoData"
            value={pesquisa}
            placeholder={t('barbeiro.clientes.pesquisarExemplo')}
            onChange={(e) => {
              setPesquisa(e.target.value);
              setVisiveis(LINHAS_POR_PAGINA);
            }}
          />
        </label>
      </div>

      <div className="margemTopoGrande">
        <EstadoCarregamento
          aCarregar={clientes.aCarregar && !clientes.dados}
          erro={!clientes.dados && clientes.erro}
          onTentar={clientes.recarregar}
        >
          {filtrados.length === 0 ? (
            <p className="aviso" role="status">
              {pesquisa ? t('barbeiro.clientes.semResultados') : t('barbeiro.clientes.semClientes')}
            </p>
          ) : (
            <>
              <div className="tabelaContentor" role="region" tabIndex={0} aria-label={t('geral.tabela')}>
                <table className="tabela">
                  <thead>
                    <tr>
                      <th scope="col">{t('barbeiro.clientes.colNome')}</th>
                      <th scope="col">{t('barbeiro.clientes.colTelefone')}</th>
                      <th scope="col" className="numero">{t('barbeiro.clientes.colVisitas')}</th>
                      <th scope="col" className="numero">{t('barbeiro.clientes.colFaltas')}</th>
                      <th scope="col">{t('barbeiro.clientes.colUltima')}</th>
                      <th scope="col">{t('barbeiro.clientes.colProxima')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mostrados.map((c) => (
                      <tr key={c.id_cliente}>
                        <td>
                          <Link href={`/barbeiro/clientes/${c.id_cliente}`} className="ligacaoCliente">{c.nome}</Link>
                        </td>
                        <td>{c.telefone || '—'}</td>
                        <td className="numero">{Number(c.visitas || 0)}</td>
                        <td className="numero">{Number(c.faltas || 0) > 0 ? <span className="textoErro">{Number(c.faltas)}</span> : 0}</td>
                        <td>{c.ultima_visita ? formatarData(c.ultima_visita, idioma) : '—'}</td>
                        <td>{c.proxima_marcacao ? formatarDataHora(c.proxima_marcacao, idioma) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="tabelaRodape">
                <span aria-live="polite">{t('conta.aMostrar', { n: mostrados.length, total: filtrados.length })}</span>
                {visiveis < filtrados.length && (
                  <button type="button" className="botao botaoSecundario" onClick={() => setVisiveis((v) => v + LINHAS_POR_PAGINA)}>
                    {t('conta.mostrarMais')}
                  </button>
                )}
              </div>
            </>
          )}
        </EstadoCarregamento>
      </div>
    </>
  );
}
