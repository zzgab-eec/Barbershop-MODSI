'use client';

import { useEffect, useRef } from 'react';
import { useIdioma, useT } from '@/lib/i18n';
import { hojeISO, partesDia, somarDias } from '@/lib/datas';

export const DIAS_VISIVEIS = 14;
export const MAX_DIAS = 60;

export function dataDentroDoLimite(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [ano, mes, dia] = valor.split('-').map(Number);
  const data = new Date(ano, mes - 1, dia);
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) return false;
  const hoje = hojeISO();
  return valor >= hoje && valor <= somarDias(hoje, MAX_DIAS);
}

export default function SeletorDia({ valor, onMudar }) {
  const t = useT();
  const { idioma } = useIdioma();
  const faixa = useRef(null);
  const hoje = hojeISO();
  const dias = Array.from({ length: DIAS_VISIVEIS }, (_, i) => somarDias(hoje, i));

  useEffect(() => {
    const ativo = faixa.current?.querySelector('.dia.ativo');
    if (!ativo) return;
    const contentor = faixa.current;
    const esquerda = ativo.offsetLeft - contentor.offsetLeft - (contentor.clientWidth - ativo.clientWidth) / 2;
    contentor.scrollTo({ left: Math.max(0, esquerda) });
  }, [valor]);

  return (
    <div className="seletorDia">
      <div ref={faixa} className="faixaDias" role="group" aria-label={t('marcar.escolherDia')}>
        {dias.map((dia) => {
          const partes = partesDia(dia, idioma);
          const ativo = dia === valor;
          return (
            <button
              key={dia}
              type="button"
              className={`dia${ativo ? ' ativo' : ''}`}
              aria-pressed={ativo}
              onClick={() => onMudar(dia)}
            >
              <span>{partes.semana}</span>
              <strong>{partes.dia}</strong>
              <span>{partes.mes}</span>
            </button>
          );
        })}
      </div>
      <label className="campoCompacto">
        <span>{t('marcar.outroDia')}</span>
        <input
          type="date"
          className="campoData"
          min={hoje}
          max={somarDias(hoje, MAX_DIAS)}
          value={valor || ''}
          onChange={(e) => dataDentroDoLimite(e.target.value) && onMudar(e.target.value)}
        />
      </label>
    </div>
  );
}
