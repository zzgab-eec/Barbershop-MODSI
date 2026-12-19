'use client';

const LARGURA_PREDEFINIDA = 640;
const ALTURA = 240;
const MARGEM = { topo: 24, direita: 12, baixo: 36, esquerda: 56 };
const PASSOS = [1, 2, 5, 10];

function escala(valor, inteiros) {
  if (valor <= 0) return { maximo: inteiros ? 4 : 1, passo: inteiros ? 1 : 0.25 };
  const alvo = valor / 4;
  const potencia = 10 ** Math.floor(Math.log10(alvo));
  let passo = PASSOS.map((p) => p * potencia).find((p) => p >= alvo) ?? 10 * potencia;
  if (inteiros) passo = Math.max(1, Math.ceil(passo));
  return { maximo: passo * 4, passo };
}

function resumo(dados, series, formatar) {
  return dados
    .map((d) => `${d.rotulo}: ${d.valores.map((v, i) => (series.length > 1 ? `${series[i].nome} ${formatar(v)}` : formatar(v))).join(', ')}`)
    .join('; ');
}

export function GraficoBarras({
  titulo,
  dados,
  series,
  formatar = (v) => String(v),
  descricao,
  largura = LARGURA_PREDEFINIDA,
  inteiros = true,
  vazio,
}) {
  const LARGURA = largura;
  const valores = dados.flatMap((d) => d.valores);
  const semDados = dados.length === 0 || valores.every((v) => !v);
  const { maximo } = escala(Math.max(0, ...valores), inteiros);
  const margemEsquerda = Math.max(MARGEM.esquerda, ...[0, 0.25, 0.5, 0.75, 1].map(f => String(formatar(maximo * f)).length * 12 + 12));
  const larguraUtil = LARGURA - margemEsquerda - MARGEM.direita;
  const alturaUtil = ALTURA - MARGEM.topo - MARGEM.baixo;
  const grupo = larguraUtil / Math.max(1, dados.length);
  const larguraBarra = Math.min(48, (grupo * 0.7) / series.length);
  const linhas = [0, 0.25, 0.5, 0.75, 1];

  return (
    <figure className="grafico">
      <figcaption>
        <span className="graficoTitulo">{titulo}</span>
        {series.length > 1 && !semDados && (
          <span className="graficoLegenda" aria-hidden="true">
            {series.map((s) => (
              <span key={s.nome}>
                <i style={{ background: s.cor }} />
                {s.nome}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      {semDados ? (
        <p className="textoSuave graficoVazio">{vazio}</p>
      ) : (
        <svg
          viewBox={`0 0 ${LARGURA} ${ALTURA}`}
          role="img"
          aria-label={`${titulo}. ${descricao || resumo(dados, series, formatar)}`}
          className={LARGURA >= 600 ? 'graficoAmplo' : undefined}
        >
          {linhas.map((f) => {
            const y = MARGEM.topo + alturaUtil * (1 - f);
            return (
              <g key={f}>
                <line x1={margemEsquerda} x2={LARGURA - MARGEM.direita} y1={y} y2={y} className="graficoGrelha" />
                <text x={margemEsquerda - 8} y={y + 4} textAnchor="end" className="graficoEixo">
                  {formatar(maximo * f)}
                </text>
              </g>
            );
          })}
          {dados.map((d, i) => {
            const centro = margemEsquerda + grupo * i + grupo / 2;
            const inicio = centro - (larguraBarra * series.length) / 2;
            return (
              <g key={`${d.rotulo}-${i}`}>
                {d.valores.map((valor, j) => {
                  const altura = (alturaUtil * valor) / maximo;
                  const x = inicio + j * larguraBarra;
                  const y = MARGEM.topo + alturaUtil - altura;
                  return (
                    <g key={series[j].nome}>
                      <rect x={x + 2} y={y} width={Math.max(1, larguraBarra - 4)} height={Math.max(0, altura)} rx={4} fill={series[j].cor}>
                        <title>{`${d.rotulo} · ${series[j].nome}: ${formatar(valor)}`}</title>
                      </rect>
                      {series.length === 1 && valor > 0 && (
                        <text x={x + larguraBarra / 2} y={y - 6} textAnchor="middle" className="graficoValor">
                          {formatar(valor)}
                        </text>
                      )}
                    </g>
                  );
                })}
                <text x={centro} y={ALTURA - 12} textAnchor="middle" className="graficoEixo">
                  {d.rotulo}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </figure>
  );
}

export function GraficoBarrasHorizontais({ titulo, dados, formatar = (v) => String(v), maximo, vazio }) {
  const topo = maximo ?? Math.max(0, ...dados.map((d) => d.valor));
  return (
    <figure className="grafico">
      <figcaption>
        <span className="graficoTitulo">{titulo}</span>
      </figcaption>
      {dados.length === 0 ? (
        <p className="textoSuave graficoVazio">{vazio}</p>
      ) : (
        <ul className="barrasHorizontais">
          {dados.map((d, i) => (
            <li key={`${d.rotulo}-${i}`}>
              <span className="barraRotulo">{d.rotulo}</span>
              <span className="barraTrilho" aria-hidden="true">
                <span className="barraValor" style={{ width: `${topo > 0 ? Math.min(100, (100 * d.valor) / topo) : 0}%` }} />
              </span>
              <span className="barraNumero">{formatar(d.valor)}</span>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}
