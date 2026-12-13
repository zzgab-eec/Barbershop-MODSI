'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { useSessao } from '@/lib/sessao';
import { mensagemErro } from '@/lib/erros';
import { formatarDataCurta } from '@/lib/datas';
import EstadoCarregamento from '@/components/EstadoCarregamento';
import Paginacao from '@/components/Paginacao';

const PERFIS = ['cliente', 'barbeiro', 'gestor', 'admin'];
const PERFIS_ATRIBUIVEIS = ['cliente', 'gestor', 'admin'];

function CelulaPerfil({ u, proprio, onAlterado }) {
  const t = useT();
  const [perfil, setPerfil] = useState(u.perfil);
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  if (proprio || u.perfil === 'barbeiro') {
    return <span className="etiquetaPerfil">{t(`perfil.${u.perfil}`)}</span>;
  }

  async function guardar() {
    setErro('');
    setAEnviar(true);
    try {
      await api(`/admin/utilizadores/${u.id_utilizador}/perfil`, { metodo: 'PUT', corpo: { perfil } });
      onAlterado(t('admin.utilizadores.perfilOk', { nome: u.nome, perfil: t(`perfil.${perfil}`) }));
    } catch (falha) {
      setErro(mensagemErro(t, falha));
      setAEnviar(false);
    }
  }

  return (
    <>
      <span className="acoesLinha">
        <select
          className="seletorPerfil"
          value={perfil}
          disabled={aEnviar}
          aria-label={t('admin.utilizadores.perfilDe', { nome: u.nome })}
          onChange={(e) => {
            setErro('');
            setPerfil(e.target.value);
          }}
        >
          {PERFIS_ATRIBUIVEIS.map((p) => (
            <option key={p} value={p}>{t(`perfil.${p}`)}</option>
          ))}
        </select>
        {perfil !== u.perfil && (
          <>
            <button type="button" className="botao botaoPequeno" disabled={aEnviar} onClick={guardar}>
              {aEnviar ? t('geral.aEnviar') : t('gestao.guardar')}
            </button>
            <button type="button" className="botao botaoSecundario botaoPequeno" disabled={aEnviar} onClick={() => setPerfil(u.perfil)}>
              {t('gestao.cancelar')}
            </button>
          </>
        )}
      </span>
      {erro && <span className="textoErro celulaSecundaria" role="alert">{erro}</span>}
    </>
  );
}

function LinhaUtilizador({ u, proprio, onAlterado }) {
  const t = useT();
  const { idioma } = useIdioma();
  const [aConfirmar, setAConfirmar] = useState(false);
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  async function alterar() {
    setErro('');
    setAEnviar(true);
    try {
      await api(`/admin/utilizadores/${u.id_utilizador}/estado`, { metodo: 'PUT', corpo: { ativo: !u.ativo } });
      onAlterado(t(u.ativo ? 'admin.utilizadores.desativadoOk' : 'admin.utilizadores.ativadoOk', { nome: u.nome }));
    } catch (falha) {
      setErro(mensagemErro(t, falha));
      setAEnviar(false);
      setAConfirmar(false);
    }
  }

  return (
    <tr className={u.ativo ? '' : 'linhaInativa'}>
      <td>
        {u.nome}
        <span className="textoSuave celulaSecundaria">{u.email}{u.com_google ? ' · Google' : ''}</span>
      </td>
      <td><CelulaPerfil u={u} proprio={proprio} onAlterado={onAlterado} /></td>
      <td className="numero">{u.marcacoes}</td>
      <td>{formatarDataCurta(u.criado_em, idioma)}</td>
      <td>{u.ultimo_acesso ? formatarDataCurta(u.ultimo_acesso, idioma) : '—'}</td>
      <td>
        <span className={`estado ${u.ativo ? 'estado-confirmada' : 'estado-cancelada'}`}>
          {t(u.ativo ? 'gestao.ativo' : 'gestao.inativo')}
        </span>
      </td>
      <td>
        {proprio ? (
          <span className="textoSuave">{t('admin.utilizadores.tu')}</span>
        ) : aConfirmar ? (
          <span className="acoesLinha">
            <button type="button" className={`botao botaoPequeno ${u.ativo ? 'botaoPerigoCheio' : ''}`} disabled={aEnviar} onClick={alterar}>
              {aEnviar ? t('geral.aEnviar') : t('admin.utilizadores.confirmar')}
            </button>
            <button type="button" className="botao botaoSecundario botaoPequeno" disabled={aEnviar} onClick={() => setAConfirmar(false)}>
              {t('conta.voltar')}
            </button>
          </span>
        ) : (
          <button
            type="button"
            className={`botao botaoSecundario botaoPequeno${u.ativo ? ' botaoPerigo' : ''}`}
            onClick={() => setAConfirmar(true)}
          >
            {t(u.ativo ? 'admin.utilizadores.desativar' : 'admin.utilizadores.ativar')}
          </button>
        )}
        {erro && <span className="textoErro celulaSecundaria" role="alert">{erro}</span>}
      </td>
    </tr>
  );
}

export default function UtilizadoresAdmin() {
  const t = useT();
  const { utilizador } = useSessao();
  const [rascunho, setRascunho] = useState({ pesquisa: '', perfil: '', estado: '' });
  const [filtros, setFiltros] = useState(rascunho);
  const [pagina, setPagina] = useState(1);
  const [mensagem, setMensagem] = useState('');
  const parametros = new URLSearchParams({ pagina: String(pagina) });
  for (const [chave, valor] of Object.entries(filtros)) if (valor) parametros.set(chave, valor);
  const lista = useApi(`/admin/utilizadores?${parametros.toString()}`);
  const d = lista.dados;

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

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('admin.utilizadores.titulo')}</h1>
          <p className="painelData">{t('admin.utilizadores.subtitulo')}</p>
        </div>
      </div>

      <form className="cartao filtros margemTopoGrande" onSubmit={aplicar}>
        <label className="campo campoLargo">
          <span>{t('barbeiro.clientes.pesquisar')}</span>
          <input type="search" name="pesquisa" value={rascunho.pesquisa} maxLength={100} placeholder={t('admin.utilizadores.pesquisaExemplo')} onChange={mudar} />
        </label>
        <label className="campo">
          <span>{t('admin.utilizadores.perfil')}</span>
          <select name="perfil" value={rascunho.perfil} onChange={mudar}>
            <option value="">{t('gestao.marcacoes.todos')}</option>
            {PERFIS.map((p) => (
              <option key={p} value={p}>{t(`perfil.${p}`)}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>{t('conta.colEstado')}</span>
          <select name="estado" value={rascunho.estado} onChange={mudar}>
            <option value="">{t('gestao.marcacoes.todos')}</option>
            <option value="ativos">{t('admin.utilizadores.ativos')}</option>
            <option value="inativos">{t('admin.utilizadores.inativos')}</option>
          </select>
        </label>
        <div className="acoes semMargem filtrosAcoes">
          <button type="submit" className="botao">{t('gestao.marcacoes.filtrar')}</button>
        </div>
      </form>

      {mensagem && <p className="mensagemSucesso" role="status">{mensagem}</p>}

      <div className="margemTopoGrande">
        <EstadoCarregamento aCarregar={lista.aCarregar && !d} erro={!d && lista.erro} onTentar={lista.recarregar}>
          {d && (d.linhas.length === 0 && d.total === 0 ? (
            <p className="aviso" role="status">{t('admin.utilizadores.semResultados')}</p>
          ) : (
            <>
              <div role="region" tabIndex={0} aria-label={t('geral.tabela')} className={`tabelaContentor${lista.aCarregar ? ' aAtualizar' : ''}`}>
                <table className="tabela">
                  <thead>
                    <tr>
                      <th scope="col">{t('barbeiro.clientes.colNome')}</th>
                      <th scope="col">{t('admin.utilizadores.perfil')}</th>
                      <th scope="col" className="numero">{t('gestao.servicos.marcacoes')}</th>
                      <th scope="col">{t('admin.utilizadores.criado')}</th>
                      <th scope="col">{t('admin.utilizadores.ultimoAcesso')}</th>
                      <th scope="col">{t('conta.colEstado')}</th>
                      <th scope="col"><span className="soLeitor">{t('gestao.acoes')}</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.linhas.map((u) => (
                      <LinhaUtilizador
                        key={`${u.id_utilizador}-${u.ativo}-${u.perfil}`}
                        u={u}
                        proprio={u.id_utilizador === utilizador?.id_utilizador}
                        onAlterado={(texto) => {
                          setMensagem(texto);
                          lista.recarregar();
                        }}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
              <Paginacao pagina={d.pagina} paginas={d.paginas} total={d.total} onMudar={setPagina} />
            </>
          ))}
        </EstadoCarregamento>
      </div>
    </>
  );
}
