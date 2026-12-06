'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { useGestao } from '@/lib/gestao';
import { formatoPreco } from '@/lib/formatos';
import { formatarDataCurta } from '@/lib/datas';
import EstadoCarregamento from '@/components/EstadoCarregamento';
import Paginacao from '@/components/Paginacao';

const ESTADOS = ['confirmada', 'por_fechar', 'concluida', 'falta', 'cancelada'];
const FILTROS_VAZIOS = { de: '', ate: '', barbeiro: '', estado: '', pesquisa: '' };

function construirCaminho(filtros, pagina, idioma) {
  const parametros = new URLSearchParams({ pagina: String(pagina), lang: idioma });
  for (const [chave, valor] of Object.entries(filtros)) if (valor) parametros.set(chave, valor);
  return `/gestao/marcacoes?${parametros.toString()}`;
}

function ListaMarcacoes() {
  const t = useT();
  const { idioma } = useIdioma();
  const { caminho } = useGestao();
  const parametros = useSearchParams();
  const estadoInicial = ESTADOS.includes(parametros.get('estado')) ? parametros.get('estado') : '';
  const [rascunho, setRascunho] = useState({ ...FILTROS_VAZIOS, estado: estadoInicial });
  const [filtros, setFiltros] = useState({ ...FILTROS_VAZIOS, estado: estadoInicial });
  const [pagina, setPagina] = useState(1);
  const barbeiros = useApi(caminho('/gestao/barbeiros'));
  const marcacoes = useApi(caminho(construirCaminho(filtros, pagina, idioma)));
  const precos = formatoPreco(idioma);
  const d = marcacoes.dados;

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

  function limpar() {
    setRascunho(FILTROS_VAZIOS);
    setFiltros(FILTROS_VAZIOS);
    setPagina(1);
  }

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('gestao.marcacoes.titulo')}</h1>
          <p className="painelData">{t('gestao.marcacoes.subtitulo')}</p>
        </div>
      </div>

      <form className="cartao filtros margemTopoGrande" onSubmit={aplicar}>
        <label className="campo">
          <span>{t('gestao.marcacoes.de')}</span>
          <input type="date" name="de" value={rascunho.de} onChange={mudar} />
        </label>
        <label className="campo">
          <span>{t('gestao.marcacoes.ate')}</span>
          <input type="date" name="ate" value={rascunho.ate} onChange={mudar} />
        </label>
        <label className="campo">
          <span>{t('gestao.marcacoes.barbeiro')}</span>
          <select name="barbeiro" value={rascunho.barbeiro} onChange={mudar}>
            <option value="">{t('gestao.marcacoes.todos')}</option>
            {barbeiros.dados?.map((b) => (
              <option key={b.id_barbeiro} value={b.id_barbeiro}>{b.nome}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>{t('gestao.marcacoes.estado')}</span>
          <select name="estado" value={rascunho.estado} onChange={mudar}>
            <option value="">{t('gestao.marcacoes.todos')}</option>
            {ESTADOS.map((e) => (
              <option key={e} value={e}>{t(`estado.${e}`)}</option>
            ))}
          </select>
        </label>
        <label className="campo campoLargo">
          <span>{t('gestao.marcacoes.cliente')}</span>
          <input type="search" name="pesquisa" value={rascunho.pesquisa} maxLength={100} placeholder={t('gestao.marcacoes.clienteExemplo')} onChange={mudar} />
        </label>
        <div className="acoes semMargem filtrosAcoes">
          <button type="submit" className="botao">{t('gestao.marcacoes.filtrar')}</button>
          <button type="button" className="botao botaoSecundario" onClick={limpar}>{t('gestao.marcacoes.limpar')}</button>
        </div>
      </form>

      <div className="margemTopoGrande">
        <EstadoCarregamento aCarregar={marcacoes.aCarregar && !d} erro={!d && marcacoes.erro} onTentar={marcacoes.recarregar}>
          {d && (
            <>
              <p className="textoSuave margemBaixo" aria-live="polite">
                {t('gestao.marcacoes.totais', { total: d.total, receita: precos.format(d.receita) })}
              </p>
              {marcacoes.erro && <p className="mensagemErro margemBaixo" role="alert">{t('geral.erroCarregar')}</p>}
              {d.total === 0 ? (
                <p className="aviso" role="status">{t('gestao.marcacoes.semResultados')}</p>
              ) : (
                <div role="region" tabIndex={0} aria-label={t('geral.tabela')} className={`tabelaContentor${marcacoes.aCarregar ? ' aAtualizar' : ''}`}>
                  <table className="tabela">
                    <thead>
                      <tr>
                        <th scope="col">{t('conta.colData')}</th>
                        <th scope="col">{t('gestao.marcacoes.cliente')}</th>
                        <th scope="col">{t('conta.colServico')}</th>
                        <th scope="col">{t('conta.colBarbeiro')}</th>
                        <th scope="col" className="numero colOpcional">{t('conta.colPreco')}</th>
                        <th scope="col" className="colOpcional">{t('conta.colEstado')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.linhas.map((m) => (
                        <tr key={m.id_marcacao}>
                          <td>
                            {formatarDataCurta(m.inicio, idioma)}
                            <span className={`estado estado-${m.estado} soMovel`}>{t(`estado.${m.estado}`)}</span>
                          </td>
                          <td>
                            {m.cliente}
                            {m.telefone_cliente && <span className="textoSuave celulaSecundaria">{m.telefone_cliente}</span>}
                          </td>
                          <td>{m.servico}</td>
                          <td>{m.barbeiro}</td>
                          <td className="numero colOpcional">{precos.format(m.preco)}</td>
                          <td className="colOpcional"><span className={`estado estado-${m.estado}`}>{t(`estado.${m.estado}`)}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <Paginacao pagina={d.pagina} paginas={d.paginas} total={d.total} onMudar={setPagina} />
            </>
          )}
        </EstadoCarregamento>
      </div>
    </>
  );
}

export default function PaginaMarcacoesGestao() {
  return (
    <Suspense fallback={null}>
      <ListaMarcacoes />
    </Suspense>
  );
}
