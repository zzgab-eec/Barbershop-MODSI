'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { useGestao } from '@/lib/gestao';
import { mensagemErro } from '@/lib/erros';
import { formatoPreco } from '@/lib/formatos';
import CampoFotoBarbeiro from '@/components/CampoFotoBarbeiro';
import EstadoCarregamento from '@/components/EstadoCarregamento';

const DURACOES = Array.from({ length: 35 }, (_, i) => 10 + i * 5);
const VAZIO = { nome_pt: '', nome_en: '', descricao_pt: '', descricao_en: '', duracao_base_min: 30, preco: '10', ativo: true, foto: null };

function FormularioServico({ inicial, onGuardado, onCancelar }) {
  const t = useT();
  const { caminho } = useGestao();
  const [campos, setCampos] = useState(inicial ? { ...inicial, preco: String(inicial.preco), descricao_pt: inicial.descricao_pt ?? '', descricao_en: inicial.descricao_en ?? '' } : VAZIO);
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  function mudar(e) {
    const { name, value, type, checked } = e.target;
    setCampos((atual) => ({ ...atual, [name]: type === 'checkbox' ? checked : value }));
  }

  async function guardar(e) {
    e.preventDefault();
    setErro('');
    const preco = Number(String(campos.preco).replace(',', '.'));
    if (!Number.isFinite(preco) || preco < 0) {
      setErro(t('erro.preco_invalido'));
      return;
    }
    setAEnviar(true);
    try {
      const corpo = {
        nome_pt: campos.nome_pt,
        nome_en: campos.nome_en,
        descricao_pt: campos.descricao_pt.trim() || null,
        descricao_en: campos.descricao_en.trim() || null,
        duracao_base_min: Number(campos.duracao_base_min),
        preco: Math.round(preco * 100) / 100,
        ativo: campos.ativo,
        foto: campos.foto ?? null,
      };
      if (inicial) await api(caminho(`/gestao/servicos/${inicial.id_servico}`), { metodo: 'PUT', corpo });
      else await api(caminho('/gestao/servicos'), { metodo: 'POST', corpo });
      onGuardado(t(inicial ? 'gestao.servicos.alteradoOk' : 'gestao.servicos.criadoOk', { nome: corpo.nome_pt }));
    } catch (falha) {
      setErro(mensagemErro(t, falha));
      setAEnviar(false);
    }
  }

  return (
    <form className="cartao blocoFicha formulario" onSubmit={guardar}>
      <h2>{t(inicial ? 'gestao.servicos.editar' : 'gestao.servicos.novo')}</h2>
      <CampoFotoBarbeiro tipo="servicos" foto={campos.foto} onMudar={foto=>setCampos(atual=>({...atual,foto}))} onOcupado={setAEnviar} />
      <div className="grelhaCampos">
        <label className="campo">
          <span>{t('gestao.servicos.nomePt')}</span>
          <input name="nome_pt" value={campos.nome_pt} onChange={mudar} required minLength={2} maxLength={80} />
        </label>
        <label className="campo">
          <span>{t('gestao.servicos.nomeEn')}</span>
          <input name="nome_en" value={campos.nome_en} onChange={mudar} required minLength={2} maxLength={80} />
        </label>
        <label className="campo">
          <span>{t('gestao.servicos.descricaoPt')}</span>
          <input name="descricao_pt" value={campos.descricao_pt} onChange={mudar} maxLength={255} />
        </label>
        <label className="campo">
          <span>{t('gestao.servicos.descricaoEn')}</span>
          <input name="descricao_en" value={campos.descricao_en} onChange={mudar} maxLength={255} />
        </label>
        <label className="campo">
          <span>{t('gestao.servicos.duracao')}</span>
          <select name="duracao_base_min" value={campos.duracao_base_min} onChange={mudar}>
            {DURACOES.map((m) => (
              <option key={m} value={m}>{t('servicos.minutos', { n: m })}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>{t('gestao.servicos.preco')}</span>
          <input name="preco" type="number" min="0" max="9999" step="0.01" inputMode="decimal" value={campos.preco} onChange={mudar} required />
        </label>
      </div>
      <label className="campoCaixa">
        <input type="checkbox" name="ativo" checked={campos.ativo} onChange={mudar} />
        <span>{t('gestao.servicos.ativoAjuda')}</span>
      </label>
      {erro && <p className="mensagemErro" role="alert">{erro}</p>}
      <div className="acoes semMargem">
        <button type="submit" className="botao" disabled={aEnviar}>{aEnviar ? t('geral.aEnviar') : t('gestao.guardar')}</button>
        <button type="button" className="botao botaoSecundario" disabled={aEnviar} onClick={onCancelar}>{t('gestao.cancelar')}</button>
      </div>
    </form>
  );
}

export default function ServicosGestao() {
  const t = useT();
  const { idioma } = useIdioma();
  const { caminho } = useGestao();
  const servicos = useApi(caminho('/gestao/servicos'));
  const [editar, setEditar] = useState(null);
  const [mensagem, setMensagem] = useState('');
  const precos = formatoPreco(idioma);

  function guardado(texto) {
    setEditar(null);
    setMensagem(texto);
    servicos.recarregar();
  }

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('gestao.servicos.titulo')}</h1>
          <p className="painelData">{t('gestao.servicos.subtitulo')}</p>
        </div>
        {editar === null && (
          <button type="button" className="botao" onClick={() => { setMensagem(''); setEditar('novo'); }}>
            + {t('gestao.servicos.novo')}
          </button>
        )}
      </div>

      {mensagem && <p className="mensagemSucesso" role="status">{mensagem}</p>}

      {editar !== null && (
        <div className="margemTopoGrande">
          <FormularioServico
            key={editar === 'novo' ? 'novo' : editar.id_servico}
            inicial={editar === 'novo' ? null : editar}
            onGuardado={guardado}
            onCancelar={() => setEditar(null)}
          />
        </div>
      )}

      <div className="margemTopoGrande">
        <EstadoCarregamento aCarregar={servicos.aCarregar && !servicos.dados} erro={!servicos.dados && servicos.erro} onTentar={servicos.recarregar}>
          <div className="tabelaContentor" role="region" tabIndex={0} aria-label={t('geral.tabela')}>
            <table className="tabela">
              <thead>
                <tr>
                  <th scope="col">{t('gestao.servicos.servico')}</th>
                  <th scope="col" className="numero">{t('gestao.servicos.duracao')}</th>
                  <th scope="col" className="numero">{t('gestao.servicos.preco')}</th>
                  <th scope="col" className="numero">{t('gestao.servicos.marcacoes')}</th>
                  <th scope="col">{t('conta.colEstado')}</th>
                  <th scope="col"><span className="soLeitor">{t('gestao.acoes')}</span></th>
                </tr>
              </thead>
              <tbody>
                {servicos.dados?.map((s) => (
                  <tr key={s.id_servico} className={s.ativo ? '' : 'linhaInativa'}>
                    <td>
                      {s.foto && <img className="fotoServicoMiniatura" src={s.foto} alt="" />}
                      {idioma === 'en' ? s.nome_en : s.nome_pt}
                      <span className="textoSuave celulaSecundaria">{idioma === 'en' ? s.nome_pt : s.nome_en}</span>
                    </td>
                    <td className="numero">{t('servicos.minutos', { n: s.duracao_base_min })}</td>
                    <td className="numero">{precos.format(s.preco)}</td>
                    <td className="numero">{s.total_marcacoes}</td>
                    <td>
                      <span className={`estado ${s.ativo ? 'estado-confirmada' : 'estado-cancelada'}`}>
                        {t(s.ativo ? 'gestao.ativo' : 'gestao.inativo')}
                      </span>
                    </td>
                    <td>
                      <button type="button" className="botao botaoSecundario botaoPequeno" onClick={() => { setMensagem(''); setEditar(s); }}>
                        {t('gestao.editar')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </EstadoCarregamento>
      </div>
    </>
  );
}
