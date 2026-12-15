'use client';

import Link from 'next/link';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useIdioma, useT } from '@/lib/i18n';
import { destinoPorPerfil, destinoSeguro, ehRotaEquipa, useSessao } from '@/lib/sessao';
import { mensagemErro } from '@/lib/erros';
import BotaoGoogle from '@/components/BotaoGoogle';

const CAMPOS_VAZIOS = { nome: '', email: '', telefone: '', password: '' };

function FormularioEntrada() {
  const t = useT();
  const { idioma } = useIdioma();
  const router = useRouter();
  const parametros = useSearchParams();
  const { utilizador, aCarregar, definirUtilizador } = useSessao();
  const [modo, setModo] = useState(parametros.get('modo') === 'registo' ? 'registo' : 'entrar');
  const [campos, setCampos] = useState(CAMPOS_VAZIOS);
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  const titulo = useRef(null);
  const mudouModo = useRef(false);
  const seguinte = destinoSeguro(parametros.get('seguinte'));
  const registo = modo === 'registo';

  useEffect(() => {
    if (aCarregar || !utilizador) return;
    if (!utilizador.telefone) { router.replace('/perfil'); return; }
    const paraEquipa = seguinte ? ehRotaEquipa(seguinte) : false;
    const destino = seguinte && (utilizador.perfil === 'cliente') !== paraEquipa ? seguinte : destinoPorPerfil(utilizador.perfil);
    router.replace(destino);
  }, [aCarregar, utilizador, seguinte, router]);

  useEffect(() => {
    if (mudouModo.current) titulo.current?.focus();
  }, [modo]);

  function mudarModo(novo) {
    mudouModo.current = true;
    setModo(novo);
    setErro('');
  }

  function mudarCampo(e) {
    const { name, value } = e.target;
    setCampos((atual) => ({ ...atual, [name]: value }));
  }

  async function submeter(e) {
    e.preventDefault();
    setErro('');
    setAEnviar(true);
    try {
      const corpo = registo
        ? {
            nome: campos.nome,
            email: campos.email,
            telefone: campos.telefone.trim() || null,
            password: campos.password,
            idioma,
          }
        : { email: campos.email, password: campos.password };
      const dados = await api(registo ? '/auth/registo' : '/auth/login', { metodo: 'POST', corpo });
      definirUtilizador(dados);
    } catch (falha) {
      setErro(mensagemErro(t, falha));
      setAEnviar(false);
    }
  }

  return (
    <div className="paginaEstreita">
      <div className="cartao cartaoFormulario">
        <div className="separadores" role="group" aria-label={t('login.escolherModo')}>
          <button
            type="button"
            aria-pressed={!registo}
            className={!registo ? 'ativo' : ''}
            onClick={() => mudarModo('entrar')}
          >
            {t('login.separadorEntrar')}
          </button>
          <button
            type="button"
            aria-pressed={registo}
            className={registo ? 'ativo' : ''}
            onClick={() => mudarModo('registo')}
          >
            {t('login.separadorRegisto')}
          </button>
        </div>

        <div>
          <h1 ref={titulo} tabIndex={-1}>{t(registo ? 'login.tituloRegisto' : 'login.tituloEntrar')}</h1>
          <p className="textoSuave">{t(registo ? 'login.subtituloRegisto' : 'login.subtituloEntrar')}</p>
        </div>

        {(
          <>
            <BotaoGoogle
              onEntrar={definirUtilizador}
              onErro={(falha) => setErro(mensagemErro(t, falha))}
            />
            <div className="divisor"><span>{t('login.ou')}</span></div>
          </>
        )}

        <form className="formulario" onSubmit={submeter}>
          {registo && (
            <label className="campo">
              <span>{t('login.nome')}</span>
              <input
                name="nome"
                value={campos.nome}
                onChange={mudarCampo}
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
              />
            </label>
          )}
          <label className="campo">
            <span>{t('login.email')}</span>
            <input
              type="email"
              name="email"
              value={campos.email}
              onChange={mudarCampo}
              autoComplete="email"
              aria-invalid={Boolean(erro) || undefined}
              aria-describedby={erro ? 'erro-login' : undefined}
              required
              maxLength={150}
            />
          </label>
          {registo && (
            <label className="campo">
              <span>{t('login.telefone')}</span>
              <input
                type="tel"
                name="telefone"
                value={campos.telefone}
                onChange={mudarCampo}
                autoComplete="tel"
                required
                maxLength={20}
              />
            </label>
          )}
          <label className="campo">
            <span>{t('login.password')}</span>
            <input
              type="password"
              name="password"
              value={campos.password}
              onChange={mudarCampo}
              autoComplete={registo ? 'new-password' : 'current-password'}
              aria-invalid={Boolean(erro) || undefined}
              aria-describedby={erro ? 'erro-login' : undefined}
              required
              minLength={registo ? 8 : undefined}
            />
            {registo && <small>{t('login.regraPassword')}</small>}
          </label>

          {erro && <p id="erro-login" className="mensagemErro" role="alert">{erro}</p>}

          <button type="submit" className="botao botaoGrande" disabled={aEnviar}>
            {aEnviar ? t('geral.aEnviar') : t(registo ? 'login.botaoRegisto' : 'login.botaoEntrar')}
          </button>
        </form>

        {!registo && <p className="textoCentro"><Link className="ligacaoTexto" href="/recuperar-password">{t('recuperacao.esqueci')}</Link></p>}
        <p className="textoSuave textoCentro">
          {t(registo ? 'login.jaTemConta' : 'login.naoTemConta')}{' '}
          <button type="button" className="ligacaoTexto" onClick={() => mudarModo(registo ? 'entrar' : 'registo')}>
            {t(registo ? 'login.separadorEntrar' : 'login.separadorRegisto')}
          </button>
        </p>
      </div>
    </div>
  );
}

export default function PaginaLogin() {
  return (
    <Suspense fallback={null}>
      <FormularioEntrada />
    </Suspense>
  );
}
