export class ErroApi extends Error {
  constructor(codigo, estado) {
    super(codigo);
    this.codigo = codigo;
    this.estado = estado;
  }
}

export async function api(caminho, { metodo = 'GET', corpo } = {}) {
  const resposta = await fetch(`/api${caminho}`, {
    method: metodo,
    credentials: 'same-origin',
    headers: corpo ? { 'Content-Type': 'application/json' } : undefined,
    body: corpo ? JSON.stringify(corpo) : undefined,
  });

  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    throw new ErroApi(dados?.erro || 'erro_rede', resposta.status);
  }
  return dados;
}
