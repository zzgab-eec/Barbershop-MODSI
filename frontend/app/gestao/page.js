'use client';

import Link from 'next/link';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import { useGestao } from '@/lib/gestao';
import { formatoPreco } from '@/lib/formatos';
import EstadoCarregamento from '@/components/EstadoCarregamento';
import Indicador from '@/components/Indicador';
import { GraficoBarras, GraficoBarrasHorizontais } from '@/components/Graficos';

function nomeMes(mes, idioma) {
  const [ano, numero] = mes.split('-').map(Number);
  const texto = new Intl.DateTimeFormat(idioma === 'en' ? 'en-GB' : 'pt-PT', { month: 'short' }).format(new Date(ano, numero - 1, 1));
  const agora = new Date();
  const emCurso = ano === agora.getFullYear() && numero === agora.getMonth() + 1;
  return `${texto.replace('.', '')}${emCurso ? '*' : ''}`;
}

export default function PainelGestao() {
  const t = useT();
  const { idioma } = useIdioma();
  const { caminho, nomeBarbearia } = useGestao();
  const estatisticas = useApi(caminho(`/gestao/estatisticas?lang=${idioma}`));
  const precos = formatoPreco(idioma);
  const precosCurtos = new Intl.NumberFormat(idioma === 'en' ? 'en-GB' : 'pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const d = estatisticas.dados;
  const percentagem = new Intl.NumberFormat(idioma === 'en' ? 'en-GB' : 'pt-PT', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('gestao.painel.titulo')}</h1>
          <p className="painelData">{nomeBarbearia || t('gestao.painel.subtitulo')}</p>
        </div>
      </div>

      <EstadoCarregamento
        aCarregar={estatisticas.aCarregar && !d}
        erro={!d && estatisticas.erro}
        onTentar={estatisticas.recarregar}
      >
        {d && (
          <>
            <div className="indicadores margemTopoGrande">
              <Indicador
                rotulo={t('gestao.painel.receitaMes')}
                valor={precos.format(d.indicadores.receita_mes)}
                detalhe={t('gestao.painel.receitaDetalhe', { valor: precos.format(d.indicadores.receita_mes_anterior) })}
              />
              <Indicador rotulo={t('gestao.painel.hoje')} valor={d.indicadores.marcacoes_hoje} detalhe={t('gestao.painel.proximas', { n: d.indicadores.proximas })} />
              <Indicador
                rotulo={t('gestao.painel.porFechar')}
                valor={d.indicadores.por_fechar}
                detalhe={
                  d.indicadores.por_fechar > 0 ? (
                    <Link href="/gestao/marcacoes?estado=por_fechar" className="ligacaoDestaque">{t('gestao.painel.verPorFechar')}</Link>
                  ) : (
                    t('gestao.painel.tudoFechado')
                  )
                }
                tom={d.indicadores.por_fechar > 0 ? 'alerta' : undefined}
              />
              <Indicador rotulo={t('gestao.painel.clientes')} valor={d.indicadores.clientes_90_dias} detalhe={t('gestao.painel.clientesDetalhe')} />
            </div>

            <div className="grelhaGraficos margemTopoGrande">
              <div className="cartao cartaoGrafico">
                <GraficoBarras
                  titulo={t('gestao.painel.graficoReceita')}
                  dados={d.mensal.map((m) => ({ rotulo: nomeMes(m.mes, idioma), valores: [m.receita] }))}
                  series={[{ nome: t('gestao.painel.receita'), cor: 'var(--destaque)' }]}
                  formatar={(v) => precosCurtos.format(v)}
                  largura={420}
                  vazio={t('gestao.painel.semDados')}
                />
              </div>
              <div className="cartao cartaoGrafico">
                <GraficoBarras
                  titulo={t('gestao.painel.graficoMarcacoes')}
                  dados={d.mensal.map((m) => ({ rotulo: nomeMes(m.mes, idioma), valores: [m.total_marcacoes - m.faltas, m.faltas] }))}
                  series={[
                    { nome: t('gestao.painel.realizadas'), cor: 'var(--destaque)' },
                    { nome: t('gestao.painel.faltas'), cor: 'var(--erro)' },
                  ]}
                  largura={420}
                  vazio={t('gestao.painel.semDados')}
                />
                {d.mensal.length > 0 && (
                  <p className="textoSuave notaGrafico">
                    {t('gestao.painel.taxaFaltas')}: {d.mensal.map((m) => `${nomeMes(m.mes, idioma)} ${percentagem.format(m.taxa_faltas_pct / 100)}`).join(' · ')}
                  </p>
                )}
              </div>
              <div className="cartao cartaoGrafico">
                <GraficoBarrasHorizontais
                  titulo={t('gestao.painel.graficoOcupacao')}
                  dados={d.ocupacao.map((o) => ({ rotulo: o.barbeiro, valor: o.ocupacao_pct }))}
                  maximo={100}
                  formatar={(v) => percentagem.format(v / 100)}
                  vazio={t('gestao.painel.semDados')}
                />
              </div>
              <div className="cartao cartaoGrafico">
                <GraficoBarrasHorizontais
                  titulo={t('gestao.painel.graficoServicos')}
                  dados={d.servicos.map((s) => ({ rotulo: s.servico, valor: s.total }))}
                  formatar={(v) => t('gestao.painel.marcacoesN', { n: v })}
                  vazio={t('gestao.painel.semDados')}
                />
              </div>
              <div className="cartao cartaoGrafico cartaoGraficoLargo">
                <GraficoBarras
                  titulo={t('gestao.painel.graficoDias')}
                  dados={[1, 2, 3, 4, 5, 6, 7].map((dia) => ({
                    rotulo: t(`dia.${dia}`).slice(0, 3),
                    valores: [d.dias_semana.find((x) => x.dia_semana === dia)?.total ?? 0],
                  }))}
                  series={[{ nome: t('gestao.painel.marcacoes'), cor: 'var(--destaque)' }]}
                  vazio={t('gestao.painel.semDados')}
                />
              </div>
            </div>
            {d.mensal.length > 0 && <p className="textoSuave notaGrafico margemTopo">{t('gestao.painel.mesEmCurso')}</p>}
          </>
        )}
      </EstadoCarregamento>
    </>
  );
}
