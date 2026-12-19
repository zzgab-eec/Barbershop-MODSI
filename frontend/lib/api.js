export class ErroApi extends Error {
  constructor(codigo, estado, dados = null) {
    super(codigo);
    this.codigo = codigo;
    this.estado = estado;
    this.dados = dados;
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
  if (resposta.status === 401 && !caminho.startsWith('/auth') && typeof window !== 'undefined') {
    const atual = `${window.location.pathname}${window.location.search}`;
    if (!window.location.pathname.startsWith('/login')) {
      window.location.assign(`/login?seguinte=${encodeURIComponent(atual)}`);
    }
  }
  if (!resposta.ok) {
    throw new ErroApi(dados?.erro || 'erro_rede', resposta.status, dados);
  }
  if (metodo !== 'GET' && (caminho.startsWith('/admin/barbearias') || caminho.startsWith('/admin/barbeiros')) && typeof window !== 'undefined') {
    window.dispatchEvent(new Event('barbearias-atualizadas'));
    try { localStorage.setItem('barberflow.barbeariasAtualizadas', String(Date.now())); } catch {}
  }
  return dados;
}
