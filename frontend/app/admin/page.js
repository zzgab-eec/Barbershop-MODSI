'use client';

import Link from 'next/link';
import { useIdioma, useT } from '@/lib/i18n';
import { useApi } from '@/lib/useApi';
import EstadoCarregamento from '@/components/EstadoCarregamento';
import Indicador from '@/components/Indicador';
import { GraficoBarras } from '@/components/Graficos';
import { partesDia } from '@/lib/datas';

const PERFIS = ['cliente', 'barbeiro', 'gestor', 'admin'];

export default function ResumoAdmin() {
  const t = useT();
  const { idioma } = useIdioma();
  const resumo = useApi('/admin/resumo');
  const d = resumo.dados;

  return (
    <>
      <div className="painelTopo">
        <div>
          <h1>{t('admin.resumo.titulo')}</h1>
          <p className="painelData">{t('admin.resumo.subtitulo')}</p>
        </div>
      </div>

      <EstadoCarregamento aCarregar={resumo.aCarregar && !d} erro={!d && resumo.erro} onTentar={resumo.recarregar}>
        {d && (
          <>
            <div className="indicadores margemTopoGrande">
              {PERFIS.map((perfil) => {
                const linha = d.perfis.find((p) => p.perfil === perfil) ?? { total: 0, ativos: 0 };
                return (
                  <Indicador
                    key={perfil}
                    rotulo={t(`perfil.${perfil}s`)}
                    valor={linha.total}
                    detalhe={t('admin.resumo.ativos', { n: linha.ativos })}
                  />
                );
              })}
            </div>
            <div className="indicadores margemTopo">
              <Indicador rotulo={t('admin.resumo.logins')} valor={d.logins_7_dias} detalhe={t('admin.resumo.ultimos7')} />
              <Indicador
                rotulo={t('admin.resumo.falhados')}
                valor={d.falhados_7_dias}
                detalhe={<Link href="/admin/atividade?acao=login_falhado" className="ligacaoDestaque">{t('admin.resumo.verFalhados')}</Link>}
                tom={d.falhados_7_dias > d.logins_7_dias ? 'alerta' : undefined}
              />
              <Indicador rotulo={t('admin.resumo.registos')} valor={d.registos_30_dias} detalhe={t('admin.resumo.ultimos30')} />
              <Indicador
                rotulo={t('admin.resumo.barbearias')}
                valor={d.barbearias_ativas}
                detalhe={t('admin.resumo.barbeariasTotal', { n: d.barbearias })}
              />
            </div>

            <div className="cartao cartaoGrafico margemTopoGrande">
              <GraficoBarras
                titulo={t('admin.resumo.grafico')}
                dados={d.diario.map((dia) => {
                  const partes = partesDia(dia.dia, idioma);
                  return { rotulo: `${partes.dia} ${partes.mes}`, valores: [dia.logins, dia.falhados] };
                })}
                series={[
                  { nome: t('admin.resumo.serieLogins'), cor: 'var(--destaque)' },
                  { nome: t('admin.resumo.serieFalhados'), cor: 'var(--erro)' },
                ]}
                vazio={t('gestao.painel.semDados')}
              />
            </div>
          </>
        )}
      </EstadoCarregamento>
    </>
  );
}
