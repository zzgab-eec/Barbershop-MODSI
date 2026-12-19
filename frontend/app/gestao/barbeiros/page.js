'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { useGestao } from '@/lib/gestao';
import { mensagemErro } from '@/lib/erros';
import RemoverRegisto from '@/components/RemoverRegisto';
import TransferirBarbeiro from '@/components/TransferirBarbeiro';
import FotoBarbeiro from '@/components/FotoBarbeiro';
import CampoFotoBarbeiro from '@/components/CampoFotoBarbeiro';
import EstadoCarregamento from '@/components/EstadoCarregamento';

function erroBarbeiro(t, falha) {
  return mensagemErro(t, falha);
}

function FormularioNovo({ onGuardado, onCancelar }) {
  const t = useT();
  const { caminho } = useGestao();
  const [campos, setCampos] = useState({ nome: '', email: '', telefone: '', especialidade: '', password: '', foto: null });
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  function mudar(e) {
    const { name, value } = e.target;
    setCampos((atual) => ({ ...atual, [name]: value }));
  }

  async function guardar(e) {
    e.preventDefault();
    setErro('');
    setAEnviar(true);
    try {
      await api(caminho('/gestao/barbeiros'), {
        metodo: 'POST',
        corpo: { ...campos, telefone: campos.telefone.trim() || null, especialidade: campos.especialidade.trim() || null },
      });
      onGuardado(t('gestao.barbeiros.criadoOk', { nome: campos.nome }));
    } catch (falha) {
      setErro(erroBarbeiro(t, falha));
      setAEnviar(false);
    }
  }

  return (
    <form className="cartao blocoFicha formulario" onSubmit={guardar}>
      <h2>{t('gestao.barbeiros.novo')}</h2>
      <CampoFotoBarbeiro foto={campos.foto} onMudar={foto=>setCampos(atual=>({...atual,foto}))} onOcupado={setAEnviar} />
      <div className="grelhaCampos">
        <label className="campo">
          <span>{t('login.nome')}</span>
          <input name="nome" value={campos.nome} onChange={mudar} required minLength={2} maxLength={100} autoComplete="off" />
        </label>
        <label className="campo">
          <span>{t('login.email')}</span>
          <input name="email" type="email" value={campos.email} onChange={mudar} required maxLength={150} autoComplete="off" />
        </label>
        <label className="campo">
          <span>{t('login.telefone')}</span>
          <input name="telefone" type="tel" value={campos.telefone} onChange={mudar} maxLength={20} />
        </label>
        <label className="campo">
          <span>{t('gestao.barbeiros.especialidade')}</span>
          <input name="especialidade" value={campos.especialidade} onChange={mudar} maxLength={100} />
        </label>
        <label className="campo">
          <span>{t('gestao.barbeiros.passwordInicial')}</span>
          <input name="password" type="password" value={campos.password} onChange={mudar} required minLength={8} autoComplete="new-password" />
          <small>{t('gestao.barbeiros.passwordAjuda')}</small>
        </label>
      </div>
      <p className="textoSuave">{t('gestao.barbeiros.horarioAjuda')}</p>
      {erro && <p className="mensagemErro" role="alert">{erro}</p>}
      <div className="acoes semMargem">
        <button type="submit" className="botao" disabled={aEnviar}>{aEnviar ? t('geral.aEnviar') : t('gestao.barbeiros.criar')}</button>
        <button type="button" className="botao botaoSecundario" disabled={aEnviar} onClick={onCancelar}>{t('gestao.cancelar')}</button>
      </div>
    </form>
  );
}

function CartaoBarbeiro({ barbeiro, onGuardado }) {
  const t = useT();
  const router = useRouter();
  const { caminho } = useGestao();

  function abrirArea(destino) {
    try {
      sessionStorage.setItem('barberflow.barbeiroAtivo', String(barbeiro.id_barbeiro));
    } catch {
      return;
    }
    router.push(destino);
  }
  const [aEditar, setAEditar] = useState(false);
  const [campos, setCampos] = useState({
    nome: barbeiro.nome,
    email: barbeiro.email,
    telefone: barbeiro.telefone ?? '',
    especialidade: barbeiro.especialidade ?? '',
    ativo: barbeiro.ativo && barbeiro.conta_ativa,
    foto: barbeiro.foto ?? null,
  });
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
      await api(caminho(`/gestao/barbeiros/${barbeiro.id_barbeiro}`), {
        metodo: 'PUT',
        corpo: { ...campos, telefone: campos.telefone.trim() || null, especialidade: campos.especialidade.trim() || null },
      });
      setAEnviar(false);
      setAEditar(false);
      onGuardado(t('gestao.barbeiros.alteradoOk', { nome: campos.nome }));
    } catch (falha) {
      setErro(erroBarbeiro(t, falha));
      setAEnviar(false);
    }
  }

  return (
    <li className={`cartao cartaoEquipa${barbeiro.ativo ? '' : ' linhaInativa'}`}>
      <div className="cartaoEquipaTopo">
        <FotoBarbeiro key={barbeiro.foto} foto={barbeiro.foto} nome={barbeiro.nome} />
        <div className="cartaoEquipaTexto">
          <h3>{barbeiro.nome}</h3>
          <span>{barbeiro.especialidade || t('gestao.barbeiros.semEspecialidade')}</span>
          <span>{barbeiro.email}{barbeiro.telefone ? ` · ${barbeiro.telefone}` : ''}</span>
        </div>
        <span className={`estado ${barbeiro.ativo ? 'estado-confirmada' : 'estado-cancelada'}`}>
          {t(barbeiro.ativo ? 'gestao.ativo' : 'gestao.inativo')}
        </span>
      </div>
      <p className="cartaoEquipaNumeros">
        {t('gestao.barbeiros.numeros', { proximas: barbeiro.proximas, concluidas: barbeiro.concluidas_mes })}
      </p>
      {aEditar ? (
        <form className="painelAlteracao formulario" onSubmit={guardar}>
          <CampoFotoBarbeiro foto={campos.foto} onMudar={foto=>setCampos(atual=>({...atual,foto}))} onOcupado={setAEnviar} />
      <div className="grelhaCampos">
            <label className="campo">
              <span>{t('login.nome')}</span>
              <input name="nome" value={campos.nome} onChange={mudar} required minLength={2} maxLength={100} />
            </label>
            <label className="campo">
              <span>{t('login.email')}</span>
              <input name="email" type="email" value={campos.email} onChange={mudar} required maxLength={150} autoComplete="off" />
            </label>
            <label className="campo">
              <span>{t('login.telefone')}</span>
              <input name="telefone" type="tel" value={campos.telefone} onChange={mudar} maxLength={20} />
            </label>
            <label className="campo">
              <span>{t('gestao.barbeiros.especialidade')}</span>
              <input name="especialidade" value={campos.especialidade} onChange={mudar} maxLength={100} />
            </label>
          </div>
          <label className="campoCaixa">
            <input type="checkbox" name="ativo" checked={campos.ativo} onChange={mudar} />
            <span>{t('gestao.barbeiros.ativoAjuda')}</span>
          </label>
          {erro && <p className="mensagemErro" role="alert">{erro}</p>}
          <div className="acoes semMargem">
            <button type="submit" className="botao" disabled={aEnviar}>{aEnviar ? t('geral.aEnviar') : t('gestao.guardar')}</button>
            <button type="button" className="botao botaoSecundario" disabled={aEnviar} onClick={() => setAEditar(false)}>{t('gestao.cancelar')}</button>
          </div>
        </form>
      ) : (
        <div className="acoes semMargem">
          <button type="button" className="botao botaoSecundario" onClick={() => setAEditar(true)}>{t('gestao.editar')}</button>
          {barbeiro.ativo && (
            <>
              <button type="button" className="botao botaoSecundario" onClick={() => abrirArea('/barbeiro')}>{t('gestao.barbeiros.verAgenda')}</button>
              <button type="button" className="botao botaoSecundario" onClick={() => abrirArea('/barbeiro/horario')}>{t('gestao.barbeiros.horario')}</button>
            </>
          )}
        </div>
      )}
      {!aEditar && <RemoverRegisto tipo="barbeiros" id={barbeiro.id_barbeiro} nome={barbeiro.nome} onRemovido={onGuardado} />}
      {!aEditar && <TransferirBarbeiro barbeiro={barbeiro} onGuardado={onGuardado} />}
    </li>
  );
}

export default function BarbeirosGestao() {
  const t = useT();
  const { caminho } = useGestao();
  const barbeiros = useApi(caminho('/gestao/barbeiros'));
  const [novo, setNovo] = useState(false);
  const [mensagem, setMensagem] = useState('');

  function guardado(texto) {
    setNovo(false);
    setMensagem(texto);
    barbeiros.recarregar();
  }

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('gestao.barbeiros.titulo')}</h1>
          <p className="painelData">{t('gestao.barbeiros.subtitulo')}</p>
        </div>
        {!novo && (
          <button type="button" className="botao" onClick={() => { setMensagem(''); setNovo(true); }}>
            + {t('gestao.barbeiros.novo')}
          </button>
        )}
      </div>

      {mensagem && <p className="mensagemSucesso" role="status">{mensagem}</p>}
      {novo && (
        <div className="margemTopoGrande">
          <FormularioNovo onGuardado={guardado} onCancelar={() => setNovo(false)} />
        </div>
      )}

      <div className="margemTopoGrande">
        <EstadoCarregamento aCarregar={barbeiros.aCarregar && !barbeiros.dados} erro={!barbeiros.dados && barbeiros.erro} onTentar={barbeiros.recarregar}>
          {barbeiros.dados?.length === 0 ? (
            <p className="aviso" role="status">{t('barbeiro.semBarbeiros')}</p>
          ) : (
            <ul className="grelhaEquipa">
              {barbeiros.dados?.map((b) => (
                <CartaoBarbeiro key={`${b.id_barbeiro}-${b.ativo}-${b.nome}-${b.email}-${b.especialidade}-${b.foto}-${b.conta_ativa}`} barbeiro={b} onGuardado={guardado} />
              ))}
            </ul>
          )}
        </EstadoCarregamento>
      </div>
    </>
  );
}
