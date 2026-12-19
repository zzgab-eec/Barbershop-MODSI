'use client';

import { useState } from 'react';
import { useSessao } from '@/lib/sessao';
import { useT } from '@/lib/i18n';
import { api } from '@/lib/api';
import { mensagemErro } from '@/lib/erros';

export default function RemoverRegisto({ tipo, id, nome, onRemovido }) {
  const { utilizador } = useSessao();
  const t = useT();
  const [confirmar, setConfirmar] = useState(false);
  const [enviar, setEnviar] = useState(false);
  const [erro, setErro] = useState('');
  if (utilizador?.perfil !== 'admin') return null;

  async function remover() {
    setEnviar(true);
    setErro('');
    try {
      await api(`/admin/${tipo}/${id}`, { metodo: 'DELETE' });
      onRemovido(t('remover.ok', { nome }));
    } catch (falha) {
      setErro(mensagemErro(t, falha));
      setEnviar(false);
    }
  }

  return <div className="margemTopo">
    {!confirmar ? <button type="button" className="botao botaoSecundario" onClick={() => setConfirmar(true)}>{t('remover.botao')}</button> :
      <div className="painelAlteracao">
        <p>{t('remover.confirmar', { nome })}</p>
        <p className="textoSuave">{t(`remover.${tipo}`)}</p>
        {erro && <p className="mensagemErro" role="alert">{erro}</p>}
        <div className="acoes">
          <button type="button" className="botao" disabled={enviar} onClick={remover}>{t(enviar ? 'geral.aEnviar' : 'remover.botao')}</button>
          <button type="button" className="botao botaoSecundario" disabled={enviar} onClick={() => { setConfirmar(false); setErro(''); }}>{t('gestao.cancelar')}</button>
        </div>
      </div>}
  </div>;
}
