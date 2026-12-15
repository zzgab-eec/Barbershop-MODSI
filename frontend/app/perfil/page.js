'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { destinoPorPerfil, useSessao } from '@/lib/sessao';
import { mensagemErro } from '@/lib/erros';

const PASSWORD_VAZIA = { atual: '', nova: '', confirmar: '' };

function DadosPessoais({ utilizador, onAtualizado }) {
  const t = useT();
  const { mudarIdioma } = useIdioma();
  const [campos, setCampos] = useState({
    nome: utilizador.nome,
    telefone: utilizador.telefone ?? '',
    idioma: utilizador.idioma,
  });
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  function mudar(e) {
    const { name, value } = e.target;
    setMensagem('');
    setCampos((atual) => ({ ...atual, [name]: value }));
  }

  async function guardar(e) {
    e.preventDefault();
    setErro('');
    setMensagem('');
    setAEnviar(true);
    try {
      const sessao = await api('/eu/perfil', {
        metodo: 'PUT',
        corpo: { nome: campos.nome.trim(), telefone: campos.telefone.trim() || null, idioma: campos.idioma },
      });
      onAtualizado(sessao);
      mudarIdioma(sessao.idioma);
      setMensagem(t('meuPerfil.dadosOk'));
    } catch (falha) {
      setErro(mensagemErro(t, falha));
    } finally {
      setAEnviar(false);
    }
  }

  return (
    <form className="cartao formulario" onSubmit={guardar} aria-labelledby="titulo-dados">
      <h2 id="titulo-dados">{t('meuPerfil.dados')}</h2>
      <div className="grelhaCampos">
        <label className="campo">
          <span>{t('login.nome')}</span>
          <input name="nome" value={campos.nome} onChange={mudar} required minLength={2} maxLength={100} autoComplete="name" />
        </label>
        <label className="campo">
          <span>{t('login.email')}</span>
          <input value={utilizador.email} readOnly disabled />
        </label>
        <label className="campo">
          <span>{t('login.telefone')}</span>
          <input name="telefone" type="tel" value={campos.telefone} onChange={mudar} maxLength={20} autoComplete="tel" required />
        </label>
        <label className="campo">
          <span>{t('meuPerfil.idioma')}</span>
          <select name="idioma" value={campos.idioma} onChange={mudar}>
            <option value="pt">Português</option>
            <option value="en">English</option>
          </select>
        </label>
      </div>
      <p className="textoSuave">{t('meuPerfil.emailAjuda')}</p>
      {erro && <p className="mensagemErro" role="alert">{erro}</p>}
      {mensagem && <p className="mensagemSucesso" role="status">{mensagem}</p>}
      <div className="acoes semMargem">
        <button type="submit" className="botao" disabled={aEnviar}>{aEnviar ? t('geral.aEnviar') : t('gestao.guardar')}</button>
      </div>
    </form>
  );
}

function PalavraPasse() {
  const t = useT();
  const estado = useApi('/eu/perfil');
  const [campos, setCampos] = useState(PASSWORD_VAZIA);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [aEnviar, setAEnviar] = useState(false);
  const temPassword = estado.dados?.tem_password ?? true;

  function mudar(e) {
    const { name, value } = e.target;
    setMensagem('');
    setCampos((atual) => ({ ...atual, [name]: value }));
  }

  async function guardar(e) {
    e.preventDefault();
    setErro('');
    setMensagem('');
    if (campos.nova !== campos.confirmar) {
      setErro(t('meuPerfil.passwordsDiferentes'));
      return;
    }
    setAEnviar(true);
    try {
      await api('/eu/password', { metodo: 'PUT', corpo: { atual: temPassword ? campos.atual : undefined, nova: campos.nova } });
      setCampos(PASSWORD_VAZIA);
      setMensagem(t(temPassword ? 'meuPerfil.passwordOk' : 'meuPerfil.passwordDefinidaOk'));
      estado.recarregar();
    } catch (falha) {
      setErro(mensagemErro(t, falha));
    } finally {
      setAEnviar(false);
    }
  }

  return (
    <form className="cartao formulario" onSubmit={guardar} aria-labelledby="titulo-password">
      <h2 id="titulo-password">{t(temPassword ? 'meuPerfil.password' : 'meuPerfil.definirPassword')}</h2>
      {!temPassword && <p className="textoSuave">{t('meuPerfil.soGoogle')}</p>}
      <div className="grelhaCampos">
        {temPassword && (
          <label className="campo">
            <span>{t('meuPerfil.passwordAtual')}</span>
            <input name="atual" type="password" value={campos.atual} onChange={mudar} required autoComplete="current-password" />
          </label>
        )}
        <label className="campo">
          <span>{t('meuPerfil.passwordNova')}</span>
          <input name="nova" type="password" value={campos.nova} onChange={mudar} required minLength={8} maxLength={72} autoComplete="new-password" />
        </label>
        <label className="campo">
          <span>{t('meuPerfil.passwordConfirmar')}</span>
          <input name="confirmar" type="password" value={campos.confirmar} onChange={mudar} required minLength={8} maxLength={72} autoComplete="new-password" />
        </label>
      </div>
      {erro && <p className="mensagemErro" role="alert">{erro}</p>}
      {mensagem && <p className="mensagemSucesso" role="status">{mensagem}</p>}
      <div className="acoes semMargem">
        <button type="submit" className="botao" disabled={aEnviar || estado.aCarregar}>
          {aEnviar ? t('geral.aEnviar') : t(temPassword ? 'meuPerfil.alterarPassword' : 'meuPerfil.definirPassword')}
        </button>
      </div>
    </form>
  );
}

export default function PaginaPerfil() {
  const t = useT();
  const router = useRouter();
  const { utilizador, aCarregar, definirUtilizador } = useSessao();

  useEffect(() => {
    if (!aCarregar && !utilizador) router.replace('/login?seguinte=/perfil');
  }, [aCarregar, utilizador, router]);

  if (aCarregar || !utilizador) {
    return (
      <div className="contentor pagina">
        <p className="aviso" role="status">{t('geral.aCarregar')}</p>
      </div>
    );
  }

  return (
    <div className="contentor pagina">
      <div className="painelTopo">
        <div>
          <h1 className="tituloPagina">{t('meuPerfil.titulo')}</h1>
          <p className="painelData">{t(`perfil.${utilizador.perfil}`)} · {utilizador.email}</p>
        </div>
        <Link href={destinoPorPerfil(utilizador.perfil)} className="botao botaoSecundario">
          {t(utilizador.perfil === 'cliente' ? 'nav.minhasMarcacoes' : `nav.area.${utilizador.perfil}`)}
        </Link>
      </div>
      {!utilizador.telefone && <p className="aviso" role="status">{t('meuPerfil.completarTelefone')}</p>}
      <div className="pilhaPerfil">
        <DadosPessoais key={utilizador.id_utilizador} utilizador={utilizador} onAtualizado={definirUtilizador} />
        <PalavraPasse />
      </div>
    </div>
  );
}
