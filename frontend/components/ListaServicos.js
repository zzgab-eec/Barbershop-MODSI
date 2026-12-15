'use client';

import { useIdioma, useT } from '@/lib/i18n';
import { useBarbeariaPublica } from '@/lib/barbearia-publica';
import { useApi } from '@/lib/useApi';
import FotoServico from '@/components/FotoServico';
import EstadoCarregamento from '@/components/EstadoCarregamento';

export default function ListaServicos() {
  const { caminho } = useBarbeariaPublica();
  const { idioma } = useIdioma();
  const t = useT();
  const { dados, erro, aCarregar } = useApi(caminho(`/servicos?lang=${idioma}`));
  const formatoPreco = new Intl.NumberFormat(idioma === 'en' ? 'en-GB' : 'pt-PT', {
    style: 'currency', currency: 'EUR',
  });
  const comFoto = dados?.filter(s => s.foto) || [];
  const semFoto = dados?.filter(s => !s.foto) || [];

  return (
    <EstadoCarregamento aCarregar={aCarregar} erro={erro} vazio={dados?.length === 0}>
      {comFoto.length > 0 && <ul className="grelha grelhaServicos">
        {comFoto.map(servico => (
          <li key={servico.id_servico} className="cartao cartaoServico">
            <FotoServico key={servico.foto} foto={servico.foto} nome={servico.nome} />
            <div className="cartaoServicoTopo">
              <h3>{servico.nome}</h3>
              <span className="preco">{formatoPreco.format(servico.preco)}</span>
            </div>
            <p>{servico.descricao}</p>
            <span className="etiqueta">{t('servicos.minutos', { n: servico.duracao_base_min })}</span>
          </li>
        ))}
      </ul>}
      {semFoto.length > 0 && <ul className={`servicosComplementares${comFoto.length ? ' servicosComplementaresAbaixo' : ''}`}>
        {semFoto.map(servico => (
          <li key={servico.id_servico} className="cartao servicoComplementar">
            <div className="servicoComplementarTexto">
              <h3>{servico.nome}</h3>
              {servico.descricao && <p>{servico.descricao}</p>}
            </div>
            <div className="servicoComplementarValores">
              <span className="etiqueta">{t('servicos.minutos', { n: servico.duracao_base_min })}</span>
              <span className="preco">{formatoPreco.format(servico.preco)}</span>
            </div>
          </li>
        ))}
      </ul>}
    </EstadoCarregamento>
  );
}
