'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { useBarbeiroAtivo } from '@/lib/barbeiro';
import { ERROS_DE_ESTADO_ANTIGO, mensagemErro } from '@/lib/erros';
import { formatoPreco } from '@/lib/formatos';
import { formatarData, formatarDiaLongo, hojeISO, somarDias } from '@/lib/datas';
import EstadoCarregamento from '@/components/EstadoCarregamento';

const DIARIO_VAZIO = { descricao: '', produtos_usados: '', observacoes: '' };

function Resumo({ marcacoes, t, precos }) {
  const ativas = marcacoes.filter((m) => !['falta', 'cancelada'].includes(m.estado));
  const minutos = ativas.reduce((total, m) => total + m.duracao_min, 0);
  const receita = marcacoes.filter((m) => m.estado === 'concluida').reduce((total, m) => total + Number(m.preco), 0);

  return (
    <div className="resumo">
      <div className="cartao resumoItem">
        <span>{t('barbeiro.resumo.marcacoes')}</span>
        <strong>{ativas.length}</strong>
      </div>
      <div className="cartao resumoItem">
        <span>{t('barbeiro.resumo.tempo')}</span>
        <strong>{Math.floor(minutos / 60)}h{String(minutos % 60).padStart(2, '0')}</strong>
      </div>
      <div className="cartao resumoItem">
        <span>{t('barbeiro.resumo.receita')}</span>
        <strong>{precos.format(receita)}</strong>
      </div>
    </div>
  );
}

function CartaoAgenda({ marcacao, precos, onAlterada, onDesatualizada }) {
  const t = useT();
  const [modo, setModo] = useState(null);
  const [diario, setDiario] = useState(DIARIO_VAZIO);
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);
  const comecou = marcacao.comecou;
  const porFechar = marcacao.estado === 'confirmada' && comecou;
  const estado = porFechar ? 'por_fechar' : marcacao.estado;

  function abrir(novo) {
    setErro('');
    setModo(novo);
  }

  async function executar(caminho, corpo, mensagem) {
    setErro('');
    setAEnviar(true);
    try {
      await api(caminho, { metodo: 'POST', corpo });
      onAlterada(mensagem);
    } catch (falha) {
      setErro(mensagemErro(t, falha));
      setAEnviar(false);
      if (ERROS_DE_ESTADO_ANTIGO.includes(falha.codigo) || falha.codigo === 'marcacao_ainda_nao_comecou') onDesatualizada();
    }
  }

  function concluir(e) {
    e.preventDefault();
    const corpo = {
      descricao: diario.descricao.trim() || null,
      produtos_usados: diario.produtos_usados.trim() || null,
      observacoes: diario.observacoes.trim() || null,
    };
    executar(`/marcacoes/${marcacao.id_marcacao}/concluir`, corpo, t('barbeiro.agenda.concluidaOk', { cliente: marcacao.cliente }));
  }

  return (
    <li className={`cartao marcacao estado-${estado}`}>
      <div className="marcacaoHora">
        <strong>{marcacao.hora_inicio}</strong>
        <span>{marcacao.hora_fim}</span>
      </div>
      <div className="marcacaoCorpo">
        <div className="marcacaoLinha">
          <h3>
            <Link href={`/barbeiro/clientes/${marcacao.id_cliente}`} className="ligacaoCliente">{marcacao.cliente}</Link>
          </h3>
          <span className={`estado estado-${estado}`}>{t(`estado.${estado}`)}</span>
        </div>
        <p>
          {marcacao.servico} · {t('servicos.minutos', { n: marcacao.duracao_min })} · {precos.format(marcacao.preco)}
          {marcacao.telefone_cliente && (
            <>
              {' · '}
              <a href={`tel:${marcacao.telefone_cliente.replace(/\s/g, '')}`} className="ligacaoDestaque">{marcacao.telefone_cliente}</a>
            </>
          )}
        </p>
        {marcacao.notas_cliente && <p className="marcacaoNota">“{marcacao.notas_cliente}”</p>}
        {marcacao.diario_descricao && (
          <p className="marcacaoDiario">
            <span>{t('barbeiro.agenda.diario')}</span> {marcacao.diario_descricao}
          </p>
        )}

        {marcacao.estado === 'confirmada' && !comecou && (
          <p className="textoSuave margemTopo">{t('barbeiro.agenda.aindaNaoComecou', { hora: marcacao.hora_inicio })}</p>
        )}

        {porFechar && modo === null && (
          <div className="acoes">
            <button type="button" className="botao" onClick={() => abrir('concluir')}>{t('barbeiro.agenda.concluir')}</button>
            <button type="button" className="botao botaoSecundario botaoPerigo" onClick={() => abrir('falta')}>
              {t('barbeiro.agenda.marcarFalta')}
            </button>
          </div>
        )}

        {porFechar && modo === 'falta' && (
          <div className="painelAlteracao">
            <p>{t('barbeiro.agenda.confirmarFalta', { cliente: marcacao.cliente })}</p>
            <div className="acoes">
              <button
                type="button"
                className="botao botaoPerigoCheio"
                disabled={aEnviar}
                onClick={() => executar(`/marcacoes/${marcacao.id_marcacao}/falta`, undefined, t('barbeiro.agenda.faltaOk', { cliente: marcacao.cliente }))}
              >
                {aEnviar ? t('geral.aEnviar') : t('barbeiro.agenda.simFalta')}
              </button>
              <button type="button" className="botao botaoSecundario" disabled={aEnviar} onClick={() => abrir(null)}>
                {t('conta.voltar')}
              </button>
            </div>
          </div>
        )}

        {porFechar && modo === 'concluir' && (
          <form className="painelAlteracao formulario" onSubmit={concluir}>
            <p className="tituloAlteracao">{t('barbeiro.agenda.diarioTitulo')}</p>
            <label className="campo">
              <span>{t('barbeiro.diario.descricao')}</span>
              <textarea
                value={diario.descricao}
                maxLength={500}
                placeholder={t('barbeiro.diario.descricaoExemplo')}
                onChange={(e) => setDiario((d) => ({ ...d, descricao: e.target.value }))}
              />
            </label>
            <label className="campo">
              <span>{t('barbeiro.diario.produtos')}</span>
              <input
                value={diario.produtos_usados}
                maxLength={255}
                placeholder={t('barbeiro.diario.produtosExemplo')}
                onChange={(e) => setDiario((d) => ({ ...d, produtos_usados: e.target.value }))}
              />
            </label>
            <label className="campo">
              <span>{t('barbeiro.diario.observacoes')}</span>
              <textarea
                value={diario.observacoes}
                maxLength={500}
                onChange={(e) => setDiario((d) => ({ ...d, observacoes: e.target.value }))}
              />
            </label>
            <p className="textoSuave">{t('barbeiro.diario.ajuda')}</p>
            <div className="acoes">
              <button type="submit" className="botao" disabled={aEnviar}>
                {aEnviar ? t('geral.aEnviar') : t('barbeiro.agenda.guardarConcluir')}
              </button>
              <button type="button" className="botao botaoSecundario" disabled={aEnviar} onClick={() => abrir(null)}>
                {t('conta.voltar')}
              </button>
            </div>
          </form>
        )}

        {erro && <p className="mensagemErro margemTopo" role="alert">{erro}</p>}
      </div>
    </li>
  );
}

export default function AgendaBarbeiro() {
  const t = useT();
  const { idioma } = useIdioma();
  const { idBarbeiro, nome } = useBarbeiroAtivo();
  const [data, setData] = useState(hojeISO());
  const [mensagem, setMensagem] = useState('');
  const agenda = useApi(`/barbeiros/${idBarbeiro}/agenda?data=${data}&lang=${idioma}`);
  const precos = formatoPreco(idioma);
  const doDia = agenda.dados?.data === data ? agenda.dados : null;
  const marcacoes = doDia?.marcacoes ?? [];

  function mudarDia(novo) {
    setMensagem('');
    setData(novo);
  }

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('barbeiro.agenda.titulo')}</h1>
          <p className="painelData">{formatarDiaLongo(data, idioma)} · {nome}</p>
        </div>
      </div>

      <div className="navegacaoDias">
        <button type="button" className="botao botaoSecundario" onClick={() => mudarDia(somarDias(data, -1))}>
          ‹ {t('barbeiro.agenda.anterior')}
        </button>
        <button type="button" className="botao botaoSecundario" onClick={() => mudarDia(hojeISO())}>
          {t('barbeiro.agenda.hoje')}
        </button>
        <button type="button" className="botao botaoSecundario" onClick={() => mudarDia(somarDias(data, 1))}>
          {t('barbeiro.agenda.seguinte')} ›
        </button>
        <input
          type="date"
          className="campoData"
          value={data}
          onChange={(e) => /^\d{4}-\d{2}-\d{2}$/.test(e.target.value) && mudarDia(e.target.value)}
          aria-label={t('barbeiro.agenda.escolherDia')}
        />
      </div>

      {mensagem && <p className="mensagemSucesso margemBaixo" role="status">{mensagem}</p>}

      {doDia?.por_fechar_antes > 0 && (
        <div className="aviso avisoPorFechar margemBaixo" role="status">
          <p className="avisoTexto">{t('barbeiro.agenda.porFecharAntes', { n: doDia.por_fechar_antes })}</p>
          <button type="button" className="botao botaoSecundario" onClick={() => mudarDia(doDia.ultimo_por_fechar)}>
            {t('barbeiro.agenda.irPara', { dia: formatarData(doDia.ultimo_por_fechar, idioma) })}
          </button>
        </div>
      )}

      <EstadoCarregamento
        aCarregar={agenda.aCarregar && agenda.dados?.data !== data}
        erro={agenda.erro}
        onTentar={agenda.recarregar}
      >
        <Resumo marcacoes={marcacoes} t={t} precos={precos} />

        {marcacoes.length === 0 ? (
          <div className="aviso" role="status">
            <p className="avisoTexto">{t('barbeiro.agenda.semMarcacoes')}</p>
            <div className="acoes semMargem">
              {doDia?.dia_anterior && (
                <button type="button" className="botao botaoSecundario" onClick={() => mudarDia(doDia.dia_anterior)}>
                  ‹ {formatarData(doDia.dia_anterior, idioma)}
                </button>
              )}
              {doDia?.proximo_dia && (
                <button type="button" className="botao botaoSecundario" onClick={() => mudarDia(doDia.proximo_dia)}>
                  {t('barbeiro.agenda.proximoDia', { dia: formatarData(doDia.proximo_dia, idioma) })} ›
                </button>
              )}
            </div>
          </div>
        ) : (
          <ol className="agenda">
            {marcacoes.map((m) => (
              <CartaoAgenda
                key={`${m.id_marcacao}-${m.estado}`}
                marcacao={m}
                precos={precos}
                onAlterada={(texto) => {
                  setMensagem(texto);
                  agenda.recarregar();
                }}
                onDesatualizada={agenda.recarregar}
              />
            ))}
          </ol>
        )}
      </EstadoCarregamento>
    </>
  );
}
