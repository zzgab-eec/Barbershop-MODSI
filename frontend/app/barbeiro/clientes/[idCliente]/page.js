'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { useBarbeiroAtivo } from '@/lib/barbeiro';
import { mensagemErro } from '@/lib/erros';
import { formatoPreco } from '@/lib/formatos';
import { agoraISO, formatarDataHora } from '@/lib/datas';
import EstadoCarregamento from '@/components/EstadoCarregamento';

const OPCOES_MINUTOS = Array.from({ length: 35 }, (_, i) => 10 + i * 5);

function LinhaDuracao({ duracao, idBarbeiro, idCliente, onGuardada }) {
  const t = useT();
  const [valor, setValor] = useState(String(duracao.duracao_personalizada ?? duracao.duracao_base_min));
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);
  const personalizada = duracao.duracao_personalizada !== null && duracao.duracao_personalizada !== undefined;
  const atual = duracao.duracao_personalizada ?? duracao.duracao_base_min;

  async function guardar(minutos) {
    setErro('');
    setAEnviar(true);
    try {
      await api(`/barbeiros/${idBarbeiro}/clientes/${idCliente}/duracoes/${duracao.id_servico}`, {
        metodo: 'PUT',
        corpo: { duracao_min: minutos },
      });
      onGuardada(minutos === null ? t('barbeiro.ficha.duracaoReposta', { servico: duracao.servico }) : t('barbeiro.ficha.duracaoGuardada', { servico: duracao.servico, n: minutos }));
    } catch (falha) {
      setErro(mensagemErro(t, falha));
    } finally {
      setAEnviar(false);
    }
  }

  return (
    <li className="linhaDuracao">
      <div className="linhaDuracaoTexto">
        <strong>{duracao.servico}</strong>
        <span>
          {personalizada
            ? t('barbeiro.ficha.duracaoPersonalizada', { n: duracao.duracao_personalizada, base: duracao.duracao_base_min })
            : t('barbeiro.ficha.duracaoBase', { n: duracao.duracao_base_min })}
        </span>
      </div>
      <div className="linhaDuracaoAcoes">
        <select
          className="campoData"
          value={valor}
          aria-label={t('barbeiro.ficha.duracaoPara', { servico: duracao.servico })}
          onChange={(e) => setValor(e.target.value)}
        >
          {OPCOES_MINUTOS.map((m) => (
            <option key={m} value={m}>{t('servicos.minutos', { n: m })}</option>
          ))}
        </select>
        <button
          type="button"
          className="botao"
          disabled={aEnviar || Number(valor) === atual}
          onClick={() => guardar(Number(valor))}
        >
          {t('barbeiro.ficha.guardar')}
        </button>
        {personalizada && (
          <button type="button" className="botao botaoSecundario" disabled={aEnviar} onClick={() => guardar(null)}>
            {t('barbeiro.ficha.repor')}
          </button>
        )}
      </div>
      {erro && <p className="mensagemErro" role="alert">{erro}</p>}
    </li>
  );
}

export default function FichaCliente() {
  const t = useT();
  const { idioma } = useIdioma();
  const { idCliente } = useParams();
  const { idBarbeiro } = useBarbeiroAtivo();
  const ficha = useApi(`/barbeiros/${idBarbeiro}/clientes/${idCliente}?lang=${idioma}`);
  const [mensagem, setMensagem] = useState('');
  const precos = formatoPreco(idioma);
  const agora = agoraISO();

  const historico = ficha.dados?.historico ?? [];
  const visitas = historico.filter((m) => m.estado === 'concluida').length;
  const faltas = historico.filter((m) => m.estado === 'falta').length;
  const gasto = historico.filter((m) => m.estado === 'concluida').reduce((total, m) => total + Number(m.preco), 0);

  if (ficha.erro?.codigo === 'cliente_inexistente' || ficha.erro?.codigo === 'cliente_invalido') {
    return (
      <div className="aviso">
        <p className="avisoTexto">{t('barbeiro.ficha.inexistente')}</p>
        <Link href="/barbeiro/clientes" className="botao botaoSecundario">{t('barbeiro.ficha.voltar')}</Link>
      </div>
    );
  }

  return (
    <EstadoCarregamento aCarregar={ficha.aCarregar && !ficha.dados} erro={!ficha.dados && ficha.erro} onTentar={ficha.recarregar}>
      {ficha.dados && (
        <>
          <Link href="/barbeiro/clientes" className="ligacaoVoltar">‹ {t('barbeiro.ficha.voltar')}</Link>
          <div className="painelTopo">
            <div>
              <h1>{ficha.dados.cliente.nome}</h1>
              <p className="painelData">
                {ficha.dados.cliente.email}
                {ficha.dados.cliente.telefone && (
                  <>
                    {' · '}
                    <a href={`tel:${ficha.dados.cliente.telefone.replace(/\s/g, '')}`} className="ligacaoDestaque">
                      {ficha.dados.cliente.telefone}
                    </a>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="resumo margemTopoGrande">
            <div className="cartao resumoItem">
              <span>{t('barbeiro.ficha.visitas')}</span>
              <strong>{visitas}</strong>
            </div>
            <div className="cartao resumoItem">
              <span>{t('barbeiro.ficha.faltas')}</span>
              <strong>{faltas}</strong>
            </div>
            <div className="cartao resumoItem">
              <span>{t('barbeiro.ficha.gasto')}</span>
              <strong>{precos.format(gasto)}</strong>
            </div>
          </div>

          {mensagem && <p className="mensagemSucesso margemBaixo" role="status">{mensagem}</p>}

          <section className="cartao blocoFicha" aria-labelledby="titulo-duracoes">
            <h2 id="titulo-duracoes">{t('barbeiro.ficha.duracoes')}</h2>
            <p className="textoSuave">{t('barbeiro.ficha.duracoesAjuda')}</p>
            <ul className="listaDuracoes">
              {ficha.dados.duracoes.map((d) => (
                <LinhaDuracao
                  key={`${d.id_servico}-${d.duracao_personalizada ?? 'base'}`}
                  duracao={d}
                  idBarbeiro={idBarbeiro}
                  idCliente={ficha.dados.cliente.id_cliente}
                  onGuardada={(texto) => {
                    setMensagem(texto);
                    ficha.recarregar();
                  }}
                />
              ))}
            </ul>
          </section>

          <section className="blocoConta" aria-labelledby="titulo-diario">
            <h2 id="titulo-diario">{t('barbeiro.ficha.historico')}</h2>
            {historico.length === 0 ? (
              <p className="aviso" role="status">{t('barbeiro.ficha.semHistorico')}</p>
            ) : (
              <ol className="agenda">
                {historico.map((m) => {
                  const estado = m.estado === 'confirmada' && m.inicio <= agora ? 'por_fechar' : m.estado;
                  return (
                    <li key={m.id_marcacao} className={`cartao marcacao estado-${estado}`}>
                      <div className="marcacaoCorpo">
                        <div className="marcacaoLinha">
                          <h3>{formatarDataHora(m.inicio, idioma)}</h3>
                          <span className={`estado estado-${estado}`}>{t(`estado.${estado}`)}</span>
                        </div>
                        <p>
                          {m.servico} · {t('servicos.minutos', { n: m.duracao_min })} · {precos.format(m.preco)}
                        </p>
                        {m.descricao ? (
                          <dl className="diario">
                            <dt>{t('barbeiro.diario.descricao')}</dt>
                            <dd>{m.descricao}</dd>
                            {m.produtos_usados && (
                              <>
                                <dt>{t('barbeiro.diario.produtos')}</dt>
                                <dd>{m.produtos_usados}</dd>
                              </>
                            )}
                            {m.observacoes && (
                              <>
                                <dt>{t('barbeiro.diario.observacoes')}</dt>
                                <dd>{m.observacoes}</dd>
                              </>
                            )}
                          </dl>
                        ) : (
                          m.estado === 'concluida' && <p className="textoSuave">{t('barbeiro.ficha.semDiario')}</p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </>
      )}
    </EstadoCarregamento>
  );
}
