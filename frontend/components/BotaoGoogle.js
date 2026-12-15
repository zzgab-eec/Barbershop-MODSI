'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useIdioma, useT } from '@/lib/i18n';

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
export const GOOGLE_CONFIGURADO = CLIENT_ID.endsWith('.apps.googleusercontent.com') && !CLIENT_ID.startsWith('o_teu');
const SCRIPT_GOOGLE = 'https://accounts.google.com/gsi/client';

function carregarScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((resolver, rejeitar) => {
    let script = document.querySelector(`script[src="${SCRIPT_GOOGLE}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = SCRIPT_GOOGLE;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', () => resolver(), { once: true });
    script.addEventListener('error', () => rejeitar(new Error('google_script')), { once: true });
  });
}

export default function BotaoGoogle({ onEntrar, onErro, onIndisponivel }) {
  const { idioma } = useIdioma();
  const t = useT();
  const contentor = useRef(null);
  const respostas = useRef({ onEntrar, onErro, onIndisponivel });
  const [indisponivel, setIndisponivel] = useState(!GOOGLE_CONFIGURADO);

  respostas.current = { onEntrar, onErro, onIndisponivel };

  useEffect(() => {
    if (!GOOGLE_CONFIGURADO) return undefined;
    let ativo = true;
    carregarScript()
      .then(() => {
        if (!ativo || !contentor.current) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: async ({ credential }) => {
            try {
              const utilizador = await api('/auth/google', { metodo: 'POST', corpo: { credential, idioma } });
              respostas.current.onEntrar(utilizador);
            } catch (erro) {
              respostas.current.onErro(erro);
            }
          },
        });
        contentor.current.innerHTML = '';
        window.google.accounts.id.renderButton(contentor.current, {
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text: 'continue_with',
          locale: idioma,
          width: 340,
        });
      })
      .catch(() => {
        if (!ativo) return;
        setIndisponivel(true);
        respostas.current.onIndisponivel?.();
      });
    return () => {
      ativo = false;
    };
  }, [idioma]);

  if (indisponivel) return <div className="googleIndisponivel"><button type="button" className="googleAlternativa" disabled><span aria-hidden="true">G</span>{t('login.continuarGoogle')}</button><small>{t('login.googleIndisponivel')}</small></div>;
  return <div ref={contentor} className="botaoGoogle" />;
}
