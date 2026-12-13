'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { useGestao } from '@/lib/gestao';
import { mensagemErro } from '@/lib/erros';
import EstadoCarregamento from '@/components/EstadoCarregamento';

const VAZIO = { nome: '', morada: '', telefone: '', hora_abertura: '09:00', hora_fecho: '19:00' };

export default function BarbeariaGestao() {
  const t = useT();
  const { caminho } = useGestao();
  const barbearia = useApi(caminho('/gestao/barbearia'));
  const [campos, setCampos] = useState(VAZIO);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  useEffect(() => {
    const d = barbearia.dados;
    if (!d) return;
    setCampos({
      nome: d.nome,
      morada: d.morada ?? '',
      telefone: d.telefone ?? '',
      hora_abertura: d.hora_abertura,
      hora_fecho: d.hora_fecho,
    });
  }, [barbearia.dados]);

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
      await api(caminho('/gestao/barbearia'), {
        metodo: 'PUT',
        corpo: { ...campos, morada: campos.morada.trim() || null, telefone: campos.telefone.trim() || null },
      });
      setMensagem(t('gestao.barbearia.guardadaOk'));
      barbearia.recarregar();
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
          <h1>{t('gestao.barbearia.titulo')}</h1>
          <p className="painelData">{t('gestao.barbearia.subtitulo')}</p>
        </div>
      </div>

      <div className="margemTopoGrande">
        <EstadoCarregamento aCarregar={barbearia.aCarregar && !barbearia.dados} erro={!barbearia.dados && barbearia.erro} onTentar={barbearia.recarregar}>
          <form className="cartao formulario" onSubmit={guardar}>
            <div className="grelhaCampos">
              <label className="campo">
                <span>{t('gestao.barbearia.nome')}</span>
                <input name="nome" value={campos.nome} onChange={mudar} required minLength={2} maxLength={100} />
              </label>
              <label className="campo">
                <span>{t('login.telefone')}</span>
                <input name="telefone" type="tel" value={campos.telefone} onChange={mudar} maxLength={20} />
              </label>
              <label className="campo campoLargo">
                <span>{t('gestao.barbearia.morada')}</span>
                <input name="morada" value={campos.morada} onChange={mudar} maxLength={200} />
              </label>
              <label className="campo">
                <span>{t('gestao.barbearia.abertura')}</span>
                <input name="hora_abertura" type="time" step={900} value={campos.hora_abertura} onChange={mudar} required />
              </label>
              <label className="campo">
                <span>{t('gestao.barbearia.fecho')}</span>
                <input name="hora_fecho" type="time" step={900} value={campos.hora_fecho} onChange={mudar} required />
              </label>
            </div>
            <p className="textoSuave">{t('gestao.barbearia.ajuda')}</p>
            {erro && <p className="mensagemErro" role="alert">{erro}</p>}
            {mensagem && <p className="mensagemSucesso" role="status">{mensagem}</p>}
            <div className="acoes semMargem">
              <button type="submit" className="botao" disabled={aEnviar}>{aEnviar ? t('geral.aEnviar') : t('gestao.guardar')}</button>
            </div>
          </form>
        </EstadoCarregamento>
      </div>
    </>
  );
}
