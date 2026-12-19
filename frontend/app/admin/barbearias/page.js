'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { mensagemErro } from '@/lib/erros';
import RemoverRegisto from '@/components/RemoverRegisto';
import EstadoCarregamento from '@/components/EstadoCarregamento';

function FormularioBarbearia({ inicial, gestores, onGuardado, onCancelar }) {
  const t = useT();
  const [campos, setCampos] = useState(
    inicial
      ? { ...inicial, morada: inicial.morada ?? '', telefone: inicial.telefone ?? '' }
      : { nome: '', morada: '', telefone: '', hora_abertura: '09:00', hora_fecho: '19:00', id_gestor: gestores[0]?.id_utilizador ?? '', ativa: true }
  );
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  function mudar(e) {
    const { name, value, type, checked } = e.target;
    setCampos((atual) => ({ ...atual, [name]: type === 'checkbox' ? checked : value }));
  }

  async function guardar(e) {
    e.preventDefault();
    setErro('');
    setAEnviar(true);
    try {
      const corpo = {
        nome: campos.nome,
        morada: campos.morada.trim() || null,
        telefone: campos.telefone.trim() || null,
        hora_abertura: campos.hora_abertura,
        hora_fecho: campos.hora_fecho,
        id_gestor: Number(campos.id_gestor),
        ativa: campos.ativa,
      };
      if (inicial) await api(`/admin/barbearias/${inicial.id_barbearia}`, { metodo: 'PUT', corpo });
      else await api('/admin/barbearias', { metodo: 'POST', corpo });
      onGuardado(t(inicial ? 'admin.barbearias.alteradaOk' : 'admin.barbearias.criadaOk', { nome: corpo.nome }));
    } catch (falha) {
      setErro(mensagemErro(t, falha));
      setAEnviar(false);
    }
  }

  return (
    <form className="cartao blocoFicha formulario" onSubmit={guardar}>
      <h2>{t(inicial ? 'admin.barbearias.editar' : 'admin.barbearias.nova')}</h2>
      <div className="grelhaCampos">
        <label className="campo">
          <span>{t('login.nome')}</span>
          <input name="nome" value={campos.nome} onChange={mudar} required minLength={2} maxLength={100} />
        </label>
        <label className="campo">
          <span>{t('admin.barbearias.morada')}</span>
          <input name="morada" value={campos.morada} onChange={mudar} maxLength={200} />
        </label>
        <label className="campo">
          <span>{t('login.telefone')}</span>
          <input name="telefone" type="tel" value={campos.telefone} onChange={mudar} maxLength={20} />
        </label>
        <label className="campo">
          <span>{t('admin.barbearias.gestor')}</span>
          <select name="id_gestor" value={campos.id_gestor} onChange={mudar} required>
            {gestores.map((g) => (
              <option key={g.id_utilizador} value={g.id_utilizador}>{g.nome} ({g.email})</option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>{t('admin.barbearias.abertura')}</span>
          <input name="hora_abertura" type="time" step={900} value={campos.hora_abertura} onChange={mudar} required />
        </label>
        <label className="campo">
          <span>{t('admin.barbearias.fecho')}</span>
          <input name="hora_fecho" type="time" step={900} value={campos.hora_fecho} onChange={mudar} required />
        </label>
      </div>
      <label className="campoCaixa">
        <input type="checkbox" name="ativa" checked={campos.ativa} onChange={mudar} />
        <span>{t('admin.barbearias.ativaAjuda')}</span>
      </label>
      {erro && <p className="mensagemErro" role="alert">{erro}</p>}
      <div className="acoes semMargem">
        <button type="submit" className="botao" disabled={aEnviar}>{aEnviar ? t('geral.aEnviar') : t('gestao.guardar')}</button>
        <button type="button" className="botao botaoSecundario" disabled={aEnviar} onClick={onCancelar}>{t('gestao.cancelar')}</button>
      </div>
    </form>
  );
}

export default function BarbeariasAdmin() {
  const t = useT();
  const dados = useApi('/admin/barbearias');
  const [editar, setEditar] = useState(null);
  const [mensagem, setMensagem] = useState('');

  function guardado(texto) {
    setEditar(null);
    setMensagem(texto);
    dados.recarregar();
  }

  const gestores = dados.dados?.gestores ?? [];

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('admin.barbearias.titulo')}</h1>
          <p className="painelData">{t('admin.barbearias.subtitulo')}</p>
        </div>
        {editar === null && gestores.length > 0 && (
          <button type="button" className="botao" onClick={() => { setMensagem(''); setEditar('nova'); }}>
            + {t('admin.barbearias.nova')}
          </button>
        )}
      </div>

      {mensagem && <p className="mensagemSucesso" role="status">{mensagem}</p>}

      {editar !== null && (
        <div className="margemTopoGrande">
          <FormularioBarbearia
            key={editar === 'nova' ? 'nova' : editar.id_barbearia}
            inicial={editar === 'nova' ? null : editar}
            gestores={gestores}
            onGuardado={guardado}
            onCancelar={() => setEditar(null)}
          />
        </div>
      )}

      <div className="margemTopoGrande">
        <EstadoCarregamento aCarregar={dados.aCarregar && !dados.dados} erro={!dados.dados && dados.erro} onTentar={dados.recarregar}>
          <ul className="grelhaEquipa">
            {dados.dados?.barbearias.map((b) => (
              <li key={b.id_barbearia} className={`cartao cartaoEquipa${b.ativa ? '' : ' linhaInativa'}`}>
                <div className="cartaoEquipaTopo">
                  <div className="cartaoEquipaTexto">
                    <h3>{b.nome}</h3>
                    <span>{b.morada || '—'}</span>
                    <span>{b.telefone || '—'} · {b.hora_abertura}–{b.hora_fecho}</span>
                  </div>
                  <span className={`estado ${b.ativa ? 'estado-confirmada' : 'estado-cancelada'}`}>
                    {t(b.ativa ? 'admin.barbearias.ativa' : 'admin.barbearias.inativa')}
                  </span>
                </div>
                <p className="cartaoEquipaNumeros">
                  {t('admin.barbearias.numeros', { gestor: b.gestor, barbeiros: b.barbeiros, servicos: b.servicos })}
                </p>
                <div className="acoes semMargem">
                  <button type="button" className="botao botaoSecundario" onClick={() => { setMensagem(''); setEditar(b); }}>
                    {t('gestao.editar')}
                  </button>
                </div>
                <RemoverRegisto tipo="barbearias" id={b.id_barbearia} nome={b.nome} onRemovido={guardado} />
              </li>
            ))}
          </ul>
        </EstadoCarregamento>
      </div>
    </>
  );
}
