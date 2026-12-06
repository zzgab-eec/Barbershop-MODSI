'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { useBarbeiroAtivo } from '@/lib/barbeiro';
import { mensagemErro } from '@/lib/erros';
import { formatarDataHora, hojeISO } from '@/lib/datas';
import EstadoCarregamento from '@/components/EstadoCarregamento';

function formularioInicial() {
  const hoje = hojeISO();
  return { inicio: `${hoje}T09:00`, fim: `${hoje}T13:00`, motivo: '' };
}

function LinhaAusencia({ ausencia, idBarbeiro, onApagada }) {
  const t = useT();
  const { idioma } = useIdioma();
  const [aConfirmar, setAConfirmar] = useState(false);
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  async function apagar() {
    setErro('');
    setAEnviar(true);
    try {
      await api(`/barbeiros/${idBarbeiro}/ausencias/${ausencia.id_ausencia}`, { metodo: 'DELETE' });
      onApagada();
    } catch (falha) {
      setErro(mensagemErro(t, falha));
      setAEnviar(false);
    }
  }

  return (
    <li className={`cartao ausencia${ausencia.passada ? ' ausenciaPassada' : ''}`}>
      <div className="ausenciaTexto">
        <strong>
          {formatarDataHora(ausencia.inicio, idioma)} → {ausencia.inicio.slice(0, 10) === ausencia.fim.slice(0, 10) ? ausencia.fim.slice(11, 16) : formatarDataHora(ausencia.fim, idioma)}
        </strong>
        <span>{ausencia.motivo || t('barbeiro.ausencias.semMotivo')}</span>
      </div>
      {ausencia.passada ? (
        <span className="estado estado-concluida">{t('barbeiro.ausencias.passada')}</span>
      ) : aConfirmar ? (
        <div className="acoes acoesCompactas">
          <button type="button" className="botao botaoPerigoCheio" disabled={aEnviar} onClick={apagar}>
            {aEnviar ? t('geral.aEnviar') : t('barbeiro.ausencias.simApagar')}
          </button>
          <button type="button" className="botao botaoSecundario" disabled={aEnviar} onClick={() => setAConfirmar(false)}>
            {t('conta.voltar')}
          </button>
        </div>
      ) : (
        <button type="button" className="botao botaoSecundario botaoPerigo" onClick={() => setAConfirmar(true)}>
          {t('barbeiro.ausencias.apagar')}
        </button>
      )}
      {erro && <p className="mensagemErro" role="alert">{erro}</p>}
    </li>
  );
}

export default function AusenciasBarbeiro() {
  const t = useT();
  const { idBarbeiro, nome } = useBarbeiroAtivo();
  const ausencias = useApi(`/barbeiros/${idBarbeiro}/ausencias`);
  const [campos, setCampos] = useState(formularioInicial);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  function mudar(e) {
    const { name, value } = e.target;
    setCampos((atual) => ({ ...atual, [name]: value }));
  }

  async function criar(e) {
    e.preventDefault();
    setErro('');
    setMensagem('');
    if (campos.fim <= campos.inicio) {
      setErro(t('erro.ausencia_intervalo_invertido'));
      return;
    }
    setAEnviar(true);
    try {
      await api(`/barbeiros/${idBarbeiro}/ausencias`, {
        metodo: 'POST',
        corpo: {
          inicio: campos.inicio.replace('T', ' '),
          fim: campos.fim.replace('T', ' '),
          motivo: campos.motivo.trim() || null,
        },
      });
      setMensagem(t('barbeiro.ausencias.criadaOk'));
      setCampos(formularioInicial());
      ausencias.recarregar();
    } catch (falha) {
      setErro(mensagemErro(t, falha));
    } finally {
      setAEnviar(false);
    }
  }

  const lista = ausencias.dados ?? [];
  const futuras = lista.filter((a) => !a.passada);
  const passadas = lista.filter((a) => a.passada).reverse();

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('barbeiro.ausencias.titulo')}</h1>
          <p className="painelData">{t('barbeiro.ausencias.subtitulo', { nome })}</p>
        </div>
      </div>

      <form className="cartao blocoFicha formulario margemTopoGrande" onSubmit={criar}>
        <h2>{t('barbeiro.ausencias.nova')}</h2>
        <div className="grelhaCampos">
          <label className="campo">
            <span>{t('barbeiro.ausencias.inicio')}</span>
            <input type="datetime-local" name="inicio" step={900} value={campos.inicio} onChange={mudar} required />
          </label>
          <label className="campo">
            <span>{t('barbeiro.ausencias.fim')}</span>
            <input type="datetime-local" name="fim" step={900} value={campos.fim} onChange={mudar} required />
          </label>
        </div>
        <label className="campo">
          <span>{t('barbeiro.ausencias.motivo')}</span>
          <input name="motivo" value={campos.motivo} maxLength={150} placeholder={t('barbeiro.ausencias.motivoExemplo')} onChange={mudar} />
        </label>
        {erro && <p className="mensagemErro" role="alert">{erro}</p>}
        {mensagem && <p className="mensagemSucesso semMargem" role="status">{mensagem}</p>}
        <div className="acoes semMargem">
          <button type="submit" className="botao" disabled={aEnviar}>
            {aEnviar ? t('geral.aEnviar') : t('barbeiro.ausencias.criar')}
          </button>
        </div>
      </form>

      <EstadoCarregamento
        aCarregar={ausencias.aCarregar && !ausencias.dados}
        erro={!ausencias.dados && ausencias.erro}
        onTentar={ausencias.recarregar}
      >
        <section className="blocoConta" aria-labelledby="titulo-proximas-ausencias">
          <h2 id="titulo-proximas-ausencias">{t('barbeiro.ausencias.proximas')}</h2>
          {futuras.length === 0 ? (
            <p className="aviso" role="status">{t('barbeiro.ausencias.semProximas')}</p>
          ) : (
            <ul className="listaAusencias">
              {futuras.map((a) => (
                <LinhaAusencia key={a.id_ausencia} ausencia={a} idBarbeiro={idBarbeiro} onApagada={() => {
                  setMensagem(t('barbeiro.ausencias.apagadaOk'));
                  ausencias.recarregar();
                }} />
              ))}
            </ul>
          )}
        </section>

        {passadas.length > 0 && (
          <section className="blocoConta" aria-labelledby="titulo-ausencias-passadas">
            <h2 id="titulo-ausencias-passadas">{t('barbeiro.ausencias.recentes')}</h2>
            <ul className="listaAusencias">
              {passadas.map((a) => (
                <LinhaAusencia key={a.id_ausencia} ausencia={a} idBarbeiro={idBarbeiro} onApagada={ausencias.recarregar} />
              ))}
            </ul>
          </section>
        )}
      </EstadoCarregamento>
    </>
  );
}
