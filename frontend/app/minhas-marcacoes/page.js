'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { destinoPorPerfil, useSessao } from '@/lib/sessao';
import { ERROS_DE_ESTADO_ANTIGO, mensagemErro } from '@/lib/erros';
import { formatoPreco } from '@/lib/formatos';
import { formatarData, formatarDataCurta, formatarDataHora } from '@/lib/datas';
import EstadoCarregamento from '@/components/EstadoCarregamento';
import SeletorDia from '@/components/SeletorDia';
import SeletorHora from '@/components/SeletorHora';

const LINHAS_POR_PAGINA = 5;

function CartaoMarcacao({ marcacao, onAlterada, onDesatualizada, onSessaoTerminada }) {
  const t = useT();
  const { idioma } = useIdioma();
  const [modo, setModo] = useState(null);
  const [data, setData] = useState(marcacao.inicio.slice(0, 10));
  const [hora, setHora] = useState(null);
  const [versaoHoras, setVersaoHoras] = useState(0);
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);
  const precos = formatoPreco(idioma);

  function abrir(novo) {
    setErro('');
    setHora(null);
    setModo(novo);
  }

  async function executar(pedido, mensagem) {
    setErro('');
    setAEnviar(true);
    try {
      await pedido();
      onAlterada(mensagem());
    } catch (falha) {
      setErro(mensagemErro(t, falha));
      setAEnviar(false);
      if (falha.estado === 401) {
        onSessaoTerminada();
      } else if (ERROS_DE_ESTADO_ANTIGO.includes(falha.codigo)) {
        onDesatualizada(mensagemErro(t, falha));
      } else if (['horario_indisponivel', 'cliente_ja_tem_marcacao', 'data_fora_do_intervalo'].includes(falha.codigo)) {
        setHora(null);
        setVersaoHoras((v) => v + 1);
      }
    }
  }

  const cancelar = () =>
    executar(
      () => api(`/marcacoes/${marcacao.id_marcacao}/cancelar`, { metodo: 'POST' }),
      () => t('conta.canceladaOk')
    );

  const reagendar = () =>
    executar(
      () => api(`/marcacoes/${marcacao.id_marcacao}`, { metodo: 'PUT', corpo: { inicio: `${data} ${hora}` } }),
      () => t('conta.reagendadaOk', { quando: formatarDataHora(`${data} ${hora}`, idioma) })
    );

  return (
    <li className="cartao marcacao estado-confirmada">
      <div className="marcacaoHora">
        <strong>{marcacao.inicio.slice(11, 16)}</strong>
        <span>{marcacao.fim.slice(11, 16)}</span>
      </div>
      <div className="marcacaoCorpo">
        <div className="marcacaoLinha">
          <h3>{marcacao.servico}</h3>
          <span className="estado estado-confirmada">{t('estado.confirmada')}</span>
        </div>
        <p>
          {formatarData(marcacao.inicio, idioma)} · {marcacao.barbeiro} ·{' '}
          {t('servicos.minutos', { n: marcacao.duracao_min })} · {precos.format(marcacao.preco)}
        </p>
        {marcacao.notas_cliente && <p className="marcacaoNota">“{marcacao.notas_cliente}”</p>}

        {!marcacao.pode_alterar ? (
          <p className="textoSuave margemTopo">{t('conta.semAlteracao')}</p>
        ) : modo === null ? (
          <div className="acoes">
            <button type="button" className="botao botaoSecundario" onClick={() => abrir('reagendar')}>
              {t('conta.reagendar')}
            </button>
            <button type="button" className="botao botaoSecundario botaoPerigo" onClick={() => abrir('cancelar')}>
              {t('conta.cancelar')}
            </button>
          </div>
        ) : modo === 'cancelar' ? (
          <div className="painelAlteracao">
            <p>{t('conta.confirmarCancelar')}</p>
            <div className="acoes">
              <button type="button" className="botao botaoPerigoCheio" disabled={aEnviar} onClick={cancelar}>
                {aEnviar ? t('geral.aEnviar') : t('conta.simCancelar')}
              </button>
              <button type="button" className="botao botaoSecundario" disabled={aEnviar} onClick={() => abrir(null)}>
                {t('conta.voltar')}
              </button>
            </div>
          </div>
        ) : (
          <div className="painelAlteracao">
            <p className="tituloAlteracao">{t('conta.novaData')}</p>
            <SeletorDia
              valor={data}
              onMudar={(novaData) => {
                setData(novaData);
                setHora(null);
                setErro('');
              }}
            />
            <SeletorHora
              key={versaoHoras}
              idBarbeiro={marcacao.id_barbeiro}
              ignorarMarcacao={marcacao.id_marcacao}
              data={data}
              valor={hora}
              onMudarDia={(novaData) => {
                setData(novaData);
                setHora(null);
                setErro('');
              }}
              onEscolher={(novaHora) => setHora(novaHora)}
            />
            <div className="acoes">
              <button type="button" className="botao" disabled={!hora || aEnviar} onClick={reagendar}>
                {aEnviar
                  ? t('geral.aEnviar')
                  : hora
                    ? t('conta.confirmarReagendar', { hora })
                    : t('conta.escolheHora')}
              </button>
              <button type="button" className="botao botaoSecundario" disabled={aEnviar} onClick={() => abrir(null)}>
                {t('conta.voltar')}
              </button>
            </div>
          </div>
        )}

        {erro && <p className="mensagemErro margemTopo" role="alert">{erro}</p>}
      </div>
    </li>
  );
}

function TabelaHistorico({ linhas, total }) {
  const t = useT();
  const { idioma } = useIdioma();
  const [visiveis, setVisiveis] = useState(LINHAS_POR_PAGINA);
  const precos = formatoPreco(idioma);

  if (linhas.length === 0) return <p className="aviso">{t('conta.semHistorico')}</p>;

  const mostradas = linhas.slice(0, visiveis);

  return (
    <>
      <div className="tabelaContentor" role="region" tabIndex={0} aria-label={t('geral.tabela')}>
        <table className="tabela">
          <thead>
            <tr>
              <th scope="col">{t('conta.colData')}</th>
              <th scope="col">{t('conta.colServico')}</th>
              <th scope="col">{t('conta.colBarbeiro')}</th>
              <th scope="col" className="numero">{t('conta.colPreco')}</th>
              <th scope="col">{t('conta.colEstado')}</th>
            </tr>
          </thead>
          <tbody>
            {mostradas.map((m) => (
              <tr key={m.id_marcacao}>
                <td>{formatarDataCurta(m.inicio, idioma)}</td>
                <td>{m.servico}</td>
                <td>{m.barbeiro}</td>
                <td className="numero">{precos.format(m.preco)}</td>
                <td><span className={`estado estado-${m.estado}`}>{t(`estado.${m.estado}`)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tabelaRodape">
        <span aria-live="polite">
          {t('conta.aMostrar', { n: mostradas.length, total })}
          {visiveis >= linhas.length && total > linhas.length && ` · ${t('conta.limiteHistorico', { n: linhas.length })}`}
        </span>
        {visiveis < linhas.length && (
          <button
            type="button"
            className="botao botaoSecundario"
            onClick={() => setVisiveis((v) => v + LINHAS_POR_PAGINA)}
          >
            {t('conta.mostrarMais')}
          </button>
        )}
      </div>
    </>
  );
}

function AreaCliente({ utilizador, onSessaoTerminada }) {
  const t = useT();
  const { idioma } = useIdioma();
  const marcacoes = useApi(`/eu/marcacoes?lang=${idioma}`);
  const [mensagem, setMensagem] = useState('');
  const [avisoDesatualizada, setAvisoDesatualizada] = useState('');
  const futuras = marcacoes.dados?.futuras ?? [];
  const historico = marcacoes.dados?.historico ?? [];

  function aposAlteracao(texto) {
    setMensagem(texto);
    marcacoes.recarregar();
  }

  function aposDesatualizada(texto) {
    setMensagem('');
    setAvisoDesatualizada(texto);
    marcacoes.recarregar();
  }

  return (
    <div className="contentor pagina">
      <div className="painelTopo">
        <div>
          <h1 className="tituloPagina">{t('conta.titulo')}</h1>
          <p className="painelData">{t('conta.ola', { nome: utilizador.nome.split(' ')[0] })}</p>
        </div>
        <Link href="/marcar" className="botao">{t('conta.novaMarcacao')}</Link>
      </div>

      {mensagem && <p className="mensagemSucesso" role="status">{mensagem}</p>}
      {avisoDesatualizada && <p className="mensagemErro margemTopo" role="alert">{avisoDesatualizada}</p>}

      <EstadoCarregamento
        aCarregar={marcacoes.aCarregar && !marcacoes.dados}
        erro={!marcacoes.dados && marcacoes.erro}
        onTentar={marcacoes.recarregar}
      >
        <section className="blocoConta" aria-labelledby="titulo-proximas">
          <h2 id="titulo-proximas">{t('conta.proximas')}</h2>
          {futuras.length === 0 ? (
            <div className="aviso">
              {t('conta.semProximas')} <Link href="/marcar" className="ligacaoDestaque">{t('conta.marcarAgora')}</Link>
            </div>
          ) : (
            <ol className="agenda">
              {futuras.map((m) => (
                <CartaoMarcacao
                  key={`${m.id_marcacao}-${m.inicio}`}
                  marcacao={m}
                  onAlterada={(texto) => {
                    setAvisoDesatualizada('');
                    aposAlteracao(texto);
                  }}
                  onDesatualizada={aposDesatualizada}
                  onSessaoTerminada={onSessaoTerminada}
                />
              ))}
            </ol>
          )}
          <p className="textoSuave margemTopo">{t('conta.regras')}</p>
        </section>

        <section className="blocoConta" aria-labelledby="titulo-historico">
          <h2 id="titulo-historico">{t('conta.historico')}</h2>
          <TabelaHistorico linhas={historico} total={marcacoes.dados?.historico_total ?? historico.length} />
        </section>
      </EstadoCarregamento>
    </div>
  );
}

export default function PaginaMinhasMarcacoes() {
  const t = useT();
  const router = useRouter();
  const { utilizador, aCarregar, definirUtilizador } = useSessao();

  useEffect(() => {
    if (!aCarregar && !utilizador) router.replace('/login?seguinte=/minhas-marcacoes');
  }, [aCarregar, utilizador, router]);

  if (aCarregar || !utilizador) {
    return (
      <div className="contentor pagina">
        <p className="aviso">{t('geral.aCarregar')}</p>
      </div>
    );
  }

  if (utilizador.perfil !== 'cliente') {
    return (
      <div className="contentor pagina">
        <p className="aviso">
          {t('conta.soClientes')}{' '}
          <Link href={destinoPorPerfil(utilizador.perfil)} className="ligacaoDestaque">{t('conta.irParaArea')}</Link>
        </p>
      </div>
    );
  }

  return <AreaCliente utilizador={utilizador} onSessaoTerminada={() => definirUtilizador(null)} />;
}
