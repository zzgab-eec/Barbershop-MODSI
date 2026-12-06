'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { mensagemErro } from '@/lib/erros';
import { hojeISO, partesDia, somarDias } from '@/lib/datas';
import { MAX_DIAS } from '@/components/SeletorDia';

function caminhoHoras({ idBarbeiro, idServico, ignorarMarcacao, data }) {
  if (!idBarbeiro || !data || (!idServico && !ignorarMarcacao)) return null;
  const filtro = ignorarMarcacao ? `ignorar_marcacao=${ignorarMarcacao}` : `id_servico=${idServico}`;
  return `/barbeiros/${idBarbeiro}/disponibilidade?${filtro}&data=${data}`;
}

export default function SeletorHora({
  idBarbeiro,
  idServico,
  ignorarMarcacao,
  data,
  valor,
  onEscolher,
  onMudarDia,
  autoAvancar = false,
}) {
  const t = useT();
  const { idioma } = useIdioma();
  const caminho = caminhoHoras({ idBarbeiro, idServico, ignorarMarcacao, data });
  const { dados, erro, aCarregar } = useApi(caminho);
  const [aProcurar, setAProcurar] = useState(false);
  const [semDias, setSemDias] = useState(false);
  const procuraAtiva = useRef(0);

  const semHoras = !aCarregar && !erro && dados?.data === data && dados.horas.length === 0;

  async function procurarProximoDia() {
    const id = ++procuraAtiva.current;
    setAProcurar(true);
    setSemDias(false);
    const limite = somarDias(hojeISO(), MAX_DIAS);
    for (let dia = somarDias(data, 1); dia <= limite; dia = somarDias(dia, 1)) {
      try {
        const resposta = await api(caminhoHoras({ idBarbeiro, idServico, ignorarMarcacao, data: dia }));
        if (procuraAtiva.current !== id) return;
        if (resposta.horas.length > 0) {
          setAProcurar(false);
          onMudarDia?.(dia);
          return;
        }
      } catch {
        break;
      }
    }
    if (procuraAtiva.current !== id) return;
    setAProcurar(false);
    setSemDias(true);
  }

  useEffect(() => {
    if (semHoras && autoAvancar && onMudarDia) procurarProximoDia();
    return undefined;
  }, [semHoras, autoAvancar]);

  useEffect(() => () => {
    procuraAtiva.current += 1;
  }, []);

  if (!caminho) return null;
  if (aCarregar || aProcurar) {
    return (
      <p className="aviso margemTopo" role="status">
        {t(aProcurar ? 'marcar.aProcurarDia' : 'marcar.aProcurarHoras')}
      </p>
    );
  }
  if (erro) return <p className="aviso avisoErro margemTopo" role="alert">{mensagemErro(t, erro)}</p>;

  if (dados.horas.length === 0) {
    const partes = partesDia(data, idioma);
    return (
      <div className="aviso margemTopo" role="status">
        <p className="avisoTexto">
          {semDias ? t('marcar.semDiasLivres') : t('marcar.semHorasDia', { dia: `${partes.semana} ${partes.dia} ${partes.mes}` })}
        </p>
        {!semDias && onMudarDia && (
          <button type="button" className="botao botaoSecundario" onClick={procurarProximoDia}>
            {t('marcar.proximoDiaLivre')}
          </button>
        )}
      </div>
    );
  }

  return (
    <div aria-live="polite">
      <p className="notaDuracao">
        {t(dados.personalizada ? 'marcar.duracaoPersonalizada' : 'marcar.duracao', { n: dados.duracao_min })}
      </p>
      <div className="grelhaHoras" role="group" aria-label={t('marcar.escolherHora')}>
        {dados.horas.map((hora) => (
          <button
            key={hora}
            type="button"
            className={`hora${hora === valor ? ' ativo' : ''}`}
            aria-pressed={hora === valor}
            onClick={() => onEscolher(hora, dados.duracao_min)}
          >
            {hora}
          </button>
        ))}
      </div>
    </div>
  );
}
