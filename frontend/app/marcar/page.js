'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useIdioma, useT } from '@/lib/i18n';
import { useBarbeariaPublica } from '@/lib/barbearia-publica';
import { useApi } from '@/lib/useApi';
import { useSessao } from '@/lib/sessao';
import { mensagemErro } from '@/lib/erros';
import { formatoPreco } from '@/lib/formatos';
import { formatarDataHora, hojeISO } from '@/lib/datas';
import { iniciais } from '@/lib/texto';
import EstadoCarregamento from '@/components/EstadoCarregamento';
import SeletorDia, { dataDentroDoLimite } from '@/components/SeletorDia';
import SeletorHora from '@/components/SeletorHora';

const CHAVE_RASCUNHO = 'barberflow.rascunhoMarcacao';
const ESCOLHA_INICIAL = { idServico: null, idBarbeiro: null, data: null, hora: null, duracao: null, notas: '' };
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function inteiroPositivo(valor) {
  return Number.isInteger(valor) && valor > 0 ? valor : null;
}

function lerRascunho() {
  try {
    const valor = JSON.parse(sessionStorage.getItem(CHAVE_RASCUNHO) || 'null');
    sessionStorage.removeItem(CHAVE_RASCUNHO);
    if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return null;
    const idServico = inteiroPositivo(valor.idServico);
    const idBarbeiro = idServico ? inteiroPositivo(valor.idBarbeiro) : null;
    const dataValida = idBarbeiro && dataDentroDoLimite(valor.data);
    const horaValida = dataValida && typeof valor.hora === 'string' && HORA.test(valor.hora);
    return {
      idServico,
      idBarbeiro,
      data: idBarbeiro ? (dataValida ? valor.data : hojeISO()) : null,
      hora: horaValida ? valor.hora : null,
      duracao: horaValida ? inteiroPositivo(valor.duracao) : null,
      notas: typeof valor.notas === 'string' ? valor.notas.slice(0, 255) : '',
    };
  } catch {
    return null;
  }
}

function guardarRascunho(escolha) {
  try {
    sessionStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(escolha));
  } catch {
    return;
  }
}

function reduzirMovimento() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function Passo({ numero, titulo, referencia, children }) {
  return (
    <section ref={referencia} className="cartao passo" aria-labelledby={`passo-${numero}`}>
      <div className="passoTopo">
        <span className="passoNumero" aria-hidden="true">{numero}</span>
        <h2 id={`passo-${numero}`}>{titulo}</h2>
      </div>
      {children}
    </section>
  );
}

function Confirmada({ marcacao, t, idioma, onNova }) {
  const titulo = useRef(null);

  useEffect(() => {
    titulo.current?.focus();
  }, []);

  return (
    <div className="paginaEstreita">
      <div className="cartao cartaoFormulario textoCentro" role="status">
        <span className="sucessoIcone" aria-hidden="true">✓</span>
        <h1 ref={titulo} tabIndex={-1}>{t('marcar.confirmadaTitulo')}</h1>
        <p className="textoSuave">
          {t('marcar.confirmadaTexto', {
            servico: marcacao.servico,
            barbeiro: marcacao.barbeiro,
            quando: formatarDataHora(marcacao.inicio, idioma),
          })}
        </p>
        <div className="acoes acoesCentro">
          <Link href="/minhas-marcacoes" className="botao">{t('marcar.verMarcacoes')}</Link>
          <button type="button" className="botao botaoSecundario" onClick={onNova}>{t('marcar.novaMarcacao')}</button>
        </div>
      </div>
    </div>
  );
}

export default function PaginaMarcar() {
  const { idBarbearia } = useBarbeariaPublica();
  return <ConteudoMarcar key={idBarbearia} />;
}
function ConteudoMarcar() {
  const { caminho, barbearia } = useBarbeariaPublica();
  const t = useT();
  const { idioma } = useIdioma();
  const router = useRouter();
  const { utilizador, aCarregar: aCarregarSessao, definirUtilizador } = useSessao();
  const servicos = useApi(caminho(`/servicos?lang=${idioma}`));
  const barbeiros = useApi(caminho('/barbeiros'));
  const [escolha, setEscolha] = useState(ESCOLHA_INICIAL);
  const [autoAvancar, setAutoAvancar] = useState(false);
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);
  const [versaoHoras, setVersaoHoras] = useState(0);
  const [confirmada, setConfirmada] = useState(null);
  const passoConfirmar = useRef(null);
  const horaAnterior = useRef(null);

  useEffect(() => {
    const rascunho = lerRascunho();
    if (rascunho) {
      setEscolha(rascunho);
      setAutoAvancar(!rascunho.hora);
    }
  }, []);

  useEffect(() => {
    if (!servicos.dados || !barbeiros.dados) return;
    setEscolha((atual) => {
      const servicoExiste = servicos.dados.some((s) => s.id_servico === atual.idServico);
      const barbeiroExiste = barbeiros.dados.some((b) => b.id_barbeiro === atual.idBarbeiro);
      if (atual.idServico && !servicoExiste) return { ...ESCOLHA_INICIAL, notas: atual.notas };
      if (atual.idBarbeiro && !barbeiroExiste) return { ...atual, idBarbeiro: null, data: null, hora: null, duracao: null };
      return atual;
    });
  }, [servicos.dados, barbeiros.dados]);

  useEffect(() => {
    if (escolha.hora && escolha.hora !== horaAnterior.current && passoConfirmar.current) {
      passoConfirmar.current.scrollIntoView({ behavior: reduzirMovimento() ? 'auto' : 'smooth', block: 'start' });
    }
    horaAnterior.current = escolha.hora;
  }, [escolha.hora]);

  const precos = formatoPreco(idioma);
  const servico = servicos.dados?.find((s) => s.id_servico === escolha.idServico);
  const barbeiro = barbeiros.dados?.find((b) => b.id_barbeiro === escolha.idBarbeiro);
  const ehCliente = utilizador?.perfil === 'cliente';

  function atualizar(alteracoes) {
    setErro('');
    setEscolha((atual) => ({ ...atual, ...alteracoes }));
  }

  function escolherBarbeiro(idBarbeiro) {
    setAutoAvancar(!escolha.data);
    atualizar({ idBarbeiro, hora: null, duracao: null, data: escolha.data || hojeISO() });
  }

  function escolherDia(data, automatico = false) {
    if (!automatico) setAutoAvancar(false);
    atualizar({ data, hora: null, duracao: null });
  }

  function irParaLogin(modo) {
    guardarRascunho(escolha);
    router.push(`/login?seguinte=/marcar${modo === 'registo' ? '&modo=registo' : ''}`);
  }

  async function confirmar() {
    if (aEnviar) return;
    setErro('');
    setAEnviar(true);
    try {
      const resposta = await api('/marcacoes', {
        metodo: 'POST',
        corpo: {
          id_servico: escolha.idServico,
          id_barbeiro: escolha.idBarbeiro,
          inicio: `${escolha.data} ${escolha.hora}`,
          notas_cliente: escolha.notas.trim() || null,
        },
      });
      setConfirmada({
        ...resposta,
        inicio: `${escolha.data} ${escolha.hora}`,
        servico: servico?.nome ?? '',
        barbeiro: barbeiro?.nome ?? '',
      });
    } catch (falha) {
      setErro(mensagemErro(t, falha));
      if (falha.estado === 401) {
        definirUtilizador(null);
      } else if (['horario_indisponivel', 'cliente_ja_tem_marcacao', 'data_fora_do_intervalo'].includes(falha.codigo)) {
        setEscolha((atual) => ({ ...atual, hora: null, duracao: null }));
        setVersaoHoras((v) => v + 1);
      }
    } finally {
      setAEnviar(false);
    }
  }

  if (confirmada) {
    return (
      <Confirmada
        marcacao={confirmada}
        t={t}
        idioma={idioma}
        onNova={() => {
          setConfirmada(null);
          setEscolha(ESCOLHA_INICIAL);
        }}
      />
    );
  }

  const aCarregarListas = (servicos.aCarregar && !servicos.dados) || (barbeiros.aCarregar && !barbeiros.dados);
  const erroListas = (!servicos.dados && servicos.erro) || (!barbeiros.dados && barbeiros.erro);

  return (
    <div className="contentor pagina paginaMedia">
      <h1 className="tituloPagina">{t('marcar.titulo')}</h1>
      <p className="textoSuave">{t('marcar.subtitulo')}</p>
      {barbearia && <p className="textoSuave"><strong>{barbearia.nome}</strong> · <Link className="ligacaoDestaque" href="/#escolher-barbearia">{t('publico.escolherBarbearia')}</Link></p>}

      <EstadoCarregamento
        aCarregar={aCarregarListas}
        erro={erroListas}
        onTentar={() => {
          servicos.recarregar();
          barbeiros.recarregar();
        }}
      >
        <div className="passos">
          <Passo numero={1} titulo={t('marcar.passoServico')}>
            {servicos.dados?.length === 0 ? (
              <p className="aviso" role="status">{t('marcar.semServicos')}</p>
            ) : (
              <div className="opcoes">
                {servicos.dados?.map((s) => (
                  <button
                    key={s.id_servico}
                    type="button"
                    className={`opcao${s.id_servico === escolha.idServico ? ' ativo' : ''}`}
                    aria-pressed={s.id_servico === escolha.idServico}
                    onClick={() => atualizar({ idServico: s.id_servico, hora: null, duracao: null })}
                  >
                    <span className="opcaoLinha">
                      <strong>{s.nome}</strong>
                      <span className="preco">{precos.format(s.preco)}</span>
                    </span>
                    <span>{t('servicos.minutos', { n: s.duracao_base_min })}</span>
                  </button>
                ))}
              </div>
            )}
          </Passo>

          {escolha.idServico && (
            <Passo numero={2} titulo={t('marcar.passoBarbeiro')}>
              {barbeiros.dados?.length === 0 ? (
                <p className="aviso" role="status">{t('marcar.semBarbeiros')}</p>
              ) : (
                <div className="opcoes">
                  {barbeiros.dados?.map((b) => (
                    <button
                      key={b.id_barbeiro}
                      type="button"
                      className={`opcao opcaoBarbeiro${b.id_barbeiro === escolha.idBarbeiro ? ' ativo' : ''}`}
                      aria-pressed={b.id_barbeiro === escolha.idBarbeiro}
                      onClick={() => escolherBarbeiro(b.id_barbeiro)}
                    >
                      <span className="avatar avatarPequeno" aria-hidden="true">{iniciais(b.nome)}</span>
                      <span className="opcaoTexto">
                        <strong>{b.nome}</strong>
                        {b.especialidade && <span>{b.especialidade}</span>}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </Passo>
          )}

          {escolha.idServico && escolha.idBarbeiro && (
            <Passo numero={3} titulo={t('marcar.passoHora')}>
              <SeletorDia valor={escolha.data} onMudar={(data) => escolherDia(data)} />
              <SeletorHora
                key={`${versaoHoras}-${utilizador?.id_utilizador ?? 0}`}
                idBarbeiro={escolha.idBarbeiro}
                idServico={escolha.idServico}
                data={escolha.data}
                valor={escolha.hora}
                autoAvancar={autoAvancar}
                onMudarDia={(data) => escolherDia(data, true)}
                onEscolher={(hora, duracao) => atualizar({ hora, duracao })}
              />
              {erro && !escolha.hora && <p className="mensagemErro margemTopo" role="alert">{erro}</p>}
            </Passo>
          )}

          {escolha.hora && servico && barbeiro && (
            <Passo numero={4} titulo={t('marcar.passoConfirmar')} referencia={passoConfirmar}>
              <dl className="resumoMarcacao">
                <dt>{t('marcar.servico')}</dt>
                <dd>{servico.nome}</dd>
                <dt>{t('marcar.barbeiro')}</dt>
                <dd>{barbeiro.nome}</dd>
                <dt>{t('marcar.quando')}</dt>
                <dd>{formatarDataHora(`${escolha.data} ${escolha.hora}`, idioma)}</dd>
                {escolha.duracao && (
                  <>
                    <dt>{t('marcar.duracaoRotulo')}</dt>
                    <dd>{t('servicos.minutos', { n: escolha.duracao })}</dd>
                  </>
                )}
                <dt>{t('marcar.preco')}</dt>
                <dd>{precos.format(servico.preco)}</dd>
              </dl>

              <label className="campo">
                <span>{t('marcar.notas')}</span>
                <textarea
                  value={escolha.notas}
                  maxLength={255}
                  placeholder={t('marcar.notasExemplo')}
                  onChange={(e) => setEscolha((atual) => ({ ...atual, notas: e.target.value }))}
                />
              </label>

              {erro && <p className="mensagemErro margemTopo" role="alert">{erro}</p>}

              {aCarregarSessao ? null : !utilizador ? (
                <div className="avisoLogin">
                  <p className="textoSuave">{t('marcar.precisaLogin')}</p>
                  <div className="acoes">
                    <button type="button" className="botao botaoGrande" onClick={() => irParaLogin('entrar')}>
                      {t('marcar.entrarParaConfirmar')}
                    </button>
                    <button type="button" className="botao botaoSecundario botaoGrande" onClick={() => irParaLogin('registo')}>
                      {t('marcar.criarConta')}
                    </button>
                  </div>
                </div>
              ) : !ehCliente ? (
                <p className="aviso margemTopo">{t('marcar.soClientes')}</p>
              ) : (
                <div className="acoes">
                  <button type="button" className="botao botaoGrande" disabled={aEnviar} onClick={confirmar}>
                    {aEnviar ? t('geral.aEnviar') : t('marcar.confirmar')}
                  </button>
                </div>
              )}
            </Passo>
          )}
        </div>
      </EstadoCarregamento>
    </div>
  );
}
