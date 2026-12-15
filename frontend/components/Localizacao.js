'use client';
import { useBarbeariaPublica } from '@/lib/barbearia-publica';
import { useApi } from '@/lib/useApi';
import { useIdioma, useT } from '@/lib/i18n';
import EstadoCarregamento from './EstadoCarregamento';
export default function Localizacao() {
  const { caminho } = useBarbeariaPublica();
  const { dados, erro, aCarregar, recarregar } = useApi(caminho('/localizacao'));
  const { idioma } = useIdioma(); const t = useT();
  const dias = idioma === 'en' ? ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'] : ['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'];
  const pesquisa = encodeURIComponent(dados?.morada || '');
  return <section id="localizacao" className="seccao"><div className="contentor"><EstadoCarregamento aCarregar={aCarregar} erro={erro} onTentar={recarregar}>{dados && <div className="localizacaoGrelha"><div><p className="localizacaoEtiqueta">{t('localizacao.etiqueta')}</p><h2>{t('localizacao.titulo')}</h2><p className="seccaoSubtitulo">{dados.morada}</p><dl className="localizacaoDados"><div><dt>{t('localizacao.contacto')}</dt><dd><a href={'tel:'+dados.telefone}>{dados.telefone}</a></dd></div><div><dt>{t('localizacao.horario')}</dt><dd>{t('localizacao.agendamento')}</dd></div></dl><dl className="localizacaoHorarios">{dias.map((dia, i) => {
    const blocos = dados.barbeiros.flatMap(b => b.horarios).filter(h => h.dia === i + 1);
    const abertura = blocos.map(h => h.inicio).sort()[0];
    const fecho = blocos.map(h => h.fim).sort().at(-1);
    return <div className="localizacaoDia" key={dia}><dt>{dia}</dt><dd>{abertura ? abertura + ' – ' + fecho : t('localizacao.fechado')}</dd></div>;
  })}</dl></div><iframe className="localizacaoMapa" title={t('localizacao.mapa')} src={'https://www.google.com/maps?q='+pesquisa+'&output=embed'} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /></div>}</EstadoCarregamento></div></section>;
}
