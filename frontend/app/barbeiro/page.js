'use client';

import { useEffect, useState } from 'react';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { formatarDiaLongo, hojeISO, somarDias } from '@/lib/datas';
import EstadoCarregamento from '@/components/EstadoCarregamento';

function Resumo({ marcacoes, t, formatoPreco }) {
  const ativas = marcacoes.filter((m) => m.estado !== 'falta');
  const minutos = ativas.reduce((total, m) => total + m.duracao_min, 0);
  const receita = marcacoes
    .filter((m) => m.estado === 'concluida')
    .reduce((total, m) => total + m.preco, 0);

  return (
    <div className="resumo">
      <div className="cartao resumoItem">
        <span>{t('barbeiro.resumo.marcacoes')}</span>
        <strong>{marcacoes.length}</strong>
      </div>
      <div className="cartao resumoItem">
        <span>{t('barbeiro.resumo.tempo')}</span>
        <strong>{Math.floor(minutos / 60)}h{String(minutos % 60).padStart(2, '0')}</strong>
      </div>
      <div className="cartao resumoItem">
        <span>{t('barbeiro.resumo.receita')}</span>
        <strong>{formatoPreco.format(receita)}</strong>
      </div>
    </div>
  );
}

export default function AgendaBarbeiro() {
  const t = useT();
  const { idioma } = useIdioma();
  const [data, setData] = useState(hojeISO());
  const [idBarbeiro, setIdBarbeiro] = useState(null);
  const barbeiros = useApi('/barbeiros');

  useEffect(() => {
    if (!idBarbeiro && barbeiros.dados?.length) {
      setIdBarbeiro(barbeiros.dados[0].id_barbeiro);
    }
  }, [barbeiros.dados, idBarbeiro]);

  const agenda = useApi(idBarbeiro ? `/barbeiros/${idBarbeiro}/agenda?data=${data}&lang=${idioma}` : null);
  const formatoPreco = new Intl.NumberFormat(idioma === 'en' ? 'en-GB' : 'pt-PT', {
    style: 'currency',
    currency: 'EUR',
  });
  const marcacoes = agenda.dados?.marcacoes ?? [];

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('barbeiro.agenda.titulo')}</h1>
          <p className="painelData">{formatarDiaLongo(data, idioma)}</p>
        </div>
        <label className="campoCompacto">
          <span>{t('barbeiro.agenda.barbeiro')}</span>
          <select
            value={idBarbeiro ?? ''}
            onChange={(e) => setIdBarbeiro(Number(e.target.value))}
          >
            {barbeiros.dados?.map((b) => (
              <option key={b.id_barbeiro} value={b.id_barbeiro}>{b.nome}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="navegacaoDias">
        <button type="button" className="botao botaoSecundario" onClick={() => setData(somarDias(data, -1))}>
          ‹ {t('barbeiro.agenda.anterior')}
        </button>
        <button type="button" className="botao botaoSecundario" onClick={() => setData(hojeISO())}>
          {t('barbeiro.agenda.hoje')}
        </button>
        <button type="button" className="botao botaoSecundario" onClick={() => setData(somarDias(data, 1))}>
          {t('barbeiro.agenda.seguinte')} ›
        </button>
        <input
          type="date"
          className="campoData"
          value={data}
          onChange={(e) => e.target.value && setData(e.target.value)}
          aria-label={t('barbeiro.agenda.escolherDia')}
        />
      </div>

      <EstadoCarregamento aCarregar={!idBarbeiro || agenda.aCarregar} erro={barbeiros.erro || agenda.erro}>
        <Resumo marcacoes={marcacoes} t={t} formatoPreco={formatoPreco} />

        {marcacoes.length === 0 ? (
          <p className="aviso">{t('barbeiro.agenda.semMarcacoes')}</p>
        ) : (
          <ol className="agenda">
            {marcacoes.map((m) => (
              <li key={m.id_marcacao} className={`cartao marcacao estado-${m.estado}`}>
                <div className="marcacaoHora">
                  <strong>{m.hora_inicio}</strong>
                  <span>{m.hora_fim}</span>
                </div>
                <div className="marcacaoCorpo">
                  <div className="marcacaoLinha">
                    <h3>{m.cliente}</h3>
                    <span className={`estado estado-${m.estado}`}>{t(`estado.${m.estado}`)}</span>
                  </div>
                  <p>
                    {m.servico} · {t('servicos.minutos', { n: m.duracao_min })} · {formatoPreco.format(m.preco)}
                  </p>
                  {m.notas_cliente && <p className="marcacaoNota">“{m.notas_cliente}”</p>}
                  {m.diario_descricao && (
                    <p className="marcacaoDiario">
                      <span>{t('barbeiro.agenda.diario')}</span> {m.diario_descricao}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </EstadoCarregamento>
    </>
  );
}
