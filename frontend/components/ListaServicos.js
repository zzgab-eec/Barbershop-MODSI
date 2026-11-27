'use client';

import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import EstadoCarregamento from '@/components/EstadoCarregamento';

export default function ListaServicos() {
  const { idioma } = useIdioma();
  const t = useT();
  const { dados, erro, aCarregar } = useApi(`/servicos?lang=${idioma}`);
  const formatoPreco = new Intl.NumberFormat(idioma === 'en' ? 'en-GB' : 'pt-PT', {
    style: 'currency',
    currency: 'EUR',
  });

  return (
    <EstadoCarregamento aCarregar={aCarregar} erro={erro} vazio={dados?.length === 0}>
      <ul className="grelha grelhaServicos">
        {dados?.map((servico) => (
          <li key={servico.id_servico} className="cartao cartaoServico">
            <div className="cartaoServicoTopo">
              <h3>{servico.nome}</h3>
              <span className="preco">{formatoPreco.format(servico.preco)}</span>
            </div>
            <p>{servico.descricao}</p>
            <span className="etiqueta">{t('servicos.minutos', { n: servico.duracao_base_min })}</span>
          </li>
        ))}
      </ul>
    </EstadoCarregamento>
  );
}
