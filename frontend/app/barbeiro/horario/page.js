'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { useBarbeiroAtivo } from '@/lib/barbeiro';
import { mensagemErro } from '@/lib/erros';
import EstadoCarregamento from '@/components/EstadoCarregamento';

const DIAS = [1, 2, 3, 4, 5, 6, 7];
const DIAS_UTEIS = [1, 2, 3, 4, 5];

function agrupar(blocos) {
  const porDia = Object.fromEntries(DIAS.map((d) => [d, []]));
  for (const b of blocos) porDia[b.dia_semana]?.push({ hora_inicio: b.hora_inicio, hora_fim: b.hora_fim });
  return porDia;
}

function achatar(porDia) {
  return DIAS.flatMap((dia) => porDia[dia].map((b) => ({ dia_semana: dia, ...b })));
}

function problemaDoDia(blocos) {
  const ordenados = [...blocos].sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio));
  for (let i = 0; i < ordenados.length; i += 1) {
    if (!ordenados[i].hora_inicio || !ordenados[i].hora_fim) return 'barbeiro.horario.blocoIncompleto';
    if (ordenados[i].hora_fim <= ordenados[i].hora_inicio) return 'erro.horario_bloco_invertido';
    if (i > 0 && ordenados[i].hora_inicio < ordenados[i - 1].hora_fim) return 'erro.horario_blocos_sobrepostos';
  }
  return null;
}

export default function HorarioBarbeiro() {
  const t = useT();
  const { idBarbeiro, nome } = useBarbeiroAtivo();
  const horario = useApi(`/barbeiros/${idBarbeiro}/horario`);
  const [porDia, setPorDia] = useState(null);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [aEnviar, setAEnviar] = useState(false);
  const [alterado, setAlterado] = useState(false);

  useEffect(() => {
    if (horario.dados) {
      setPorDia(agrupar(horario.dados));
      setAlterado(false);
    }
  }, [horario.dados]);

  function alterar(transformar) {
    setMensagem('');
    setErro('');
    setAlterado(true);
    setPorDia((atual) => transformar(structuredClone(atual)));
  }

  function mudarBloco(dia, indice, campo, valor) {
    alterar((novo) => {
      novo[dia][indice][campo] = valor;
      return novo;
    });
  }

  function acrescentar(dia) {
    alterar((novo) => {
      const ultimo = novo[dia][novo[dia].length - 1];
      novo[dia].push(ultimo && ultimo.hora_fim < '20:00' ? { hora_inicio: ultimo.hora_fim, hora_fim: '20:00' } : { hora_inicio: '09:00', hora_fim: '13:00' });
      return novo;
    });
  }

  function remover(dia, indice) {
    alterar((novo) => {
      novo[dia].splice(indice, 1);
      return novo;
    });
  }

  function copiarParaUteis(dia) {
    alterar((novo) => {
      for (const outro of DIAS_UTEIS) if (outro !== dia) novo[outro] = novo[dia].map((b) => ({ ...b }));
      return novo;
    });
  }

  async function guardar() {
    setErro('');
    setMensagem('');
    const problema = DIAS.map((d) => problemaDoDia(porDia[d])).find(Boolean);
    if (problema) {
      setErro(t(problema));
      return;
    }
    setAEnviar(true);
    try {
      const resposta = await api(`/barbeiros/${idBarbeiro}/horario`, { metodo: 'PUT', corpo: { blocos: achatar(porDia) } });
      setPorDia(agrupar(resposta));
      setAlterado(false);
      setMensagem(t('barbeiro.horario.guardadoOk'));
      horario.recarregar();
    } catch (falha) {
      setErro(mensagemErro(t, falha));
    } finally {
      setAEnviar(false);
    }
  }

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('barbeiro.horario.titulo')}</h1>
          <p className="painelData">{t('barbeiro.horario.subtitulo', { nome })}</p>
        </div>
        <div className="acoes semMargem">
          <button type="button" className="botao botaoSecundario" disabled={!alterado || aEnviar} onClick={() => {
              setPorDia(agrupar(horario.dados ?? []));
              setAlterado(false);
              setErro('');
            }}>
            {t('barbeiro.horario.desfazer')}
          </button>
          <button type="button" className="botao" disabled={!alterado || aEnviar} onClick={guardar}>
            {aEnviar ? t('geral.aEnviar') : t('barbeiro.horario.guardar')}
          </button>
        </div>
      </div>

      {erro && <p className="mensagemErro margemTopo" role="alert">{erro}</p>}
      {mensagem && <p className="mensagemSucesso" role="status">{mensagem}</p>}

      <EstadoCarregamento aCarregar={!porDia && !horario.erro} erro={!porDia && horario.erro} onTentar={horario.recarregar}>
        {porDia && (
          <ul className="listaDias margemTopoGrande">
            {DIAS.map((dia) => {
              const problema = problemaDoDia(porDia[dia]);
              return (
                <li key={dia} className={`cartao diaHorario${problema ? ' diaComProblema' : ''}`}>
                  <div className="diaHorarioTopo">
                    <h2>{t(`dia.${dia}`)}</h2>
                    {porDia[dia].length === 0 && <span className="estado estado-concluida">{t('barbeiro.horario.folga')}</span>}
                  </div>
                  <div className="blocos">
                    {porDia[dia].map((bloco, indice) => (
                      <div key={indice} className="bloco">
                        <input
                          type="time"
                          className="campoData"
                          step={900}
                          value={bloco.hora_inicio}
                          aria-label={t('barbeiro.horario.inicioDe', { dia: t(`dia.${dia}`) })}
                          onChange={(e) => mudarBloco(dia, indice, 'hora_inicio', e.target.value)}
                        />
                        <span aria-hidden="true">–</span>
                        <input
                          type="time"
                          className="campoData"
                          step={900}
                          value={bloco.hora_fim}
                          aria-label={t('barbeiro.horario.fimDe', { dia: t(`dia.${dia}`) })}
                          onChange={(e) => mudarBloco(dia, indice, 'hora_fim', e.target.value)}
                        />
                        <button
                          type="button"
                          className="botao botaoSecundario botaoIcone"
                          aria-label={t('barbeiro.horario.remover')}
                          title={t('barbeiro.horario.remover')}
                          onClick={() => remover(dia, indice)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="acoes acoesCompactas">
                    <button type="button" className="botao botaoSecundario" onClick={() => acrescentar(dia)}>
                      + {t('barbeiro.horario.acrescentar')}
                    </button>
                    {DIAS_UTEIS.includes(dia) && porDia[dia].length > 0 && (
                      <button type="button" className="botao botaoSecundario" onClick={() => copiarParaUteis(dia)}>
                        {t('barbeiro.horario.copiarUteis')}
                      </button>
                    )}
                  </div>
                  {problema && <p className="mensagemErro margemTopo">{t(problema)}</p>}
                </li>
              );
            })}
          </ul>
        )}
      </EstadoCarregamento>
    </>
  );
}
