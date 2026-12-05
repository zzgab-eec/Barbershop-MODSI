const BASE = process.env.API_URL || 'http://localhost:4000';
const PASSWORD_DEMO = 'BarberFlow2026!';

let falhas = 0;
let total = 0;

function sessao() {
  let cookie = '';
  return async function pedir(metodo, caminho, corpo) {
    const resposta = await fetch(`${BASE}/api${caminho}`, {
      method: metodo,
      headers: { ...(corpo ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const novo = resposta.headers.get('set-cookie');
    if (novo) cookie = novo.split(';')[0];
    const dados = await resposta.json().catch(() => null);
    return { estado: resposta.status, dados };
  };
}

function verificar(descricao, condicao, detalhe) {
  total += 1;
  if (condicao) {
    console.log(`  ok   ${descricao}`);
  } else {
    falhas += 1;
    console.log(`  FALHA ${descricao}${detalhe !== undefined ? ` -> ${JSON.stringify(detalhe)}` : ''}`);
  }
}

function diaISO(desvio) {
  const d = new Date();
  d.setDate(d.getDate() + desvio);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

async function procurarDiaLivre(pedir, idBarbeiro, idServico, minimoHoras, desde = 1) {
  for (let i = desde; i <= 30; i += 1) {
    const data = diaISO(i);
    const r = await pedir('GET', `/barbeiros/${idBarbeiro}/disponibilidade?data=${data}&id_servico=${idServico}`);
    if (r.estado === 200 && r.dados.horas.length >= minimoHoras) return { data, horas: r.dados.horas };
  }
  return null;
}

async function main() {
  const saude = await fetch(`${BASE}/api/saude`).then((r) => r.json()).catch(() => null);
  if (saude?.base_de_dados !== 'ok') {
    console.log(`A API não está a responder em ${BASE} ou não tem ligação à base de dados.`);
    process.exit(1);
  }

  console.log('\nAutenticação');
  const anonimo = sessao();
  let r = await anonimo('GET', '/auth/eu');
  verificar('sem sessão, /auth/eu dá 401', r.estado === 401, r);
  r = await anonimo('POST', '/auth/login', { email: 'cliente@barberflow.test', password: 'errada123' });
  verificar('palavra-passe errada dá 401', r.estado === 401 && r.dados?.erro === 'credenciais_invalidas', r);
  r = await anonimo('POST', '/auth/registo', { nome: 'X', email: 'mau', password: '123' });
  verificar('registo com dados inválidos dá 400', r.estado === 400, r);

  const novo = sessao();
  const email = `teste.${Date.now()}@exemplo.test`;
  r = await novo('POST', '/auth/registo', { nome: 'Cliente de Teste', email, password: 'umaPassword123', telefone: '912345678' });
  verificar('registo cria conta de cliente e inicia sessão', r.estado === 201 && r.dados?.perfil === 'cliente', r);
  r = await novo('GET', '/auth/eu');
  verificar('/auth/eu devolve o utilizador registado', r.estado === 200 && r.dados?.email === email, r);
  r = await anonimo('POST', '/auth/registo', { nome: 'Outro', email, password: 'umaPassword123' });
  verificar('email repetido dá 409', r.estado === 409 && r.dados?.erro === 'email_em_uso', r);
  r = await novo('POST', '/auth/sair');
  verificar('sair termina a sessão', r.estado === 200, r);
  r = await novo('GET', '/auth/eu');
  verificar('depois de sair, /auth/eu dá 401', r.estado === 401, r);
  r = await novo('POST', '/auth/login', { email: email.toUpperCase(), password: 'umaPassword123' });
  verificar('login com a conta nova (email sem diferença de maiúsculas)', r.estado === 200, r);
  r = await anonimo('POST', '/auth/registo', { nome: 'X'.repeat(10), email: `${'a'.repeat(120000)}@x.pt`, password: 'umaPassword123' });
  verificar('pedido demasiado grande dá 413 (e não 500)', r.estado === 413, r);
  const deFora = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://site-malicioso.example' },
    body: JSON.stringify({ email: 'cliente@barberflow.test', password: PASSWORD_DEMO }),
  });
  verificar('pedido vindo de outro site dá 403', deFora.status === 403);
  r = await anonimo('POST', '/auth/google', { credential: 'token-falso' });
  verificar('Google sem configuração ou com token falso é recusado', [401, 503].includes(r.estado), r);

  console.log('\nDisponibilidade e marcações do cliente');
  const cliente = sessao();
  r = await cliente('POST', '/auth/login', { email: 'cliente@barberflow.test', password: PASSWORD_DEMO });
  verificar('login do cliente de demonstração', r.estado === 200 && r.dados?.perfil === 'cliente', r);

  r = await anonimo('GET', `/barbeiros/1/disponibilidade?data=${diaISO(-1)}&id_servico=1`);
  verificar('disponibilidade de um dia passado dá 400', r.estado === 400, r);
  const livre = await procurarDiaLivre(anonimo, 1, 1, 3);
  verificar('visitante vê horas livres do barbeiro 1', Boolean(livre), livre);
  if (!livre) return;
  const [h1, h2] = livre.horas;

  r = await anonimo('POST', '/marcacoes', { id_barbeiro: 1, id_servico: 1, inicio: `${livre.data} ${h1}` });
  verificar('marcar sem sessão dá 401', r.estado === 401, r);
  r = await cliente('POST', '/marcacoes', { id_barbeiro: true, id_servico: 1, inicio: `${livre.data} ${h1}` });
  verificar('id com tipo errado (true) dá 400', r.estado === 400 && r.dados?.erro === 'barbeiro_invalido', r);
  r = await cliente('POST', '/marcacoes', { id_barbeiro: 1, id_servico: 1, inicio: `${livre.data} ${h1.slice(0, 3)}07` });
  verificar('hora fora da grelha de 15 min dá 400', r.estado === 400, r);
  r = await cliente('POST', '/marcacoes', { id_barbeiro: 1, id_servico: 1, inicio: `${livre.data} ${h1}`, notas_cliente: 'Teste' });
  verificar('cliente cria marcação', r.estado === 201 && r.dados?.id_marcacao, r);
  const idMarcacao = r.dados?.id_marcacao;
  r = await novo('POST', '/marcacoes', { id_barbeiro: 1, id_servico: 1, inicio: `${livre.data} ${h1}` });
  verificar('outra pessoa na mesma hora dá 409', r.estado === 409 && r.dados?.erro === 'horario_indisponivel', r);
  r = await anonimo('GET', `/barbeiros/1/disponibilidade?data=${livre.data}&id_servico=1`);
  verificar('a hora marcada deixa de aparecer como livre', r.estado === 200 && !r.dados.horas.includes(h1), r.dados?.horas?.slice(0, 5));

  r = await cliente('GET', '/eu/marcacoes');
  const minha = r.dados?.futuras?.find((m) => m.id_marcacao === idMarcacao);
  verificar('a marcação aparece nas futuras e pode ser alterada', r.estado === 200 && minha?.pode_alterar === true, minha);
  r = await novo('PUT', `/marcacoes/${idMarcacao}`, { inicio: `${livre.data} ${h2}` });
  verificar('outro cliente não consegue reagendar (404)', r.estado === 404, r);
  r = await cliente('PUT', `/marcacoes/${idMarcacao}`, { inicio: `${livre.data} ${h2}` });
  verificar('cliente reagenda para outra hora', r.estado === 200, r);
  r = await cliente('POST', `/marcacoes/${idMarcacao}/cancelar`);
  verificar('cliente cancela', r.estado === 200, r);
  r = await cliente('POST', `/marcacoes/${idMarcacao}/cancelar`);
  verificar('cancelar outra vez dá 409', r.estado === 409, r);
  r = await cliente('POST', `/marcacoes/${idMarcacao}/concluir`);
  verificar('cliente não pode concluir marcações (403)', r.estado === 403, r);

  const criadas = [];
  for (let i = 0; i < 4; i += 1) {
    const dia = await procurarDiaLivre(anonimo, 2, 1, 1, 3 + i * 2);
    r = await novo('POST', '/marcacoes', { id_barbeiro: 2, id_servico: 1, inicio: `${dia.data} ${dia.horas[0]}` });
    if (r.estado === 201) criadas.push(r.dados.id_marcacao);
  }
  verificar('um cliente não pode ter mais de 3 marcações futuras', criadas.length === 3 && r.estado === 409 && r.dados?.erro === 'limite_marcacoes', r);
  for (const id of criadas) await novo('POST', `/marcacoes/${id}/cancelar`);

  console.log('\nÁrea do barbeiro');
  r = await anonimo('GET', `/barbeiros/1/agenda?data=${diaISO(0)}`);
  verificar('agenda sem sessão dá 401', r.estado === 401, r);
  r = await cliente('GET', `/barbeiros/1/agenda?data=${diaISO(0)}`);
  verificar('agenda com sessão de cliente dá 403', r.estado === 403, r);

  const barbeiro = sessao();
  r = await barbeiro('POST', '/auth/login', { email: 'barbeiro@barberflow.test', password: PASSWORD_DEMO });
  verificar('login do barbeiro 1', r.estado === 200 && r.dados?.id_barbeiro === 1, r);
  r = await barbeiro('GET', `/barbeiros/1/agenda?data=${diaISO(0)}`);
  verificar('barbeiro vê a própria agenda do dia', r.estado === 200 && Array.isArray(r.dados?.marcacoes), r);
  r = await barbeiro('GET', `/barbeiros/1/agenda?semana=${diaISO(0)}`);
  verificar('barbeiro vê a agenda da semana (7 dias)', r.estado === 200 && r.dados?.dias?.length === 7, r);
  r = await barbeiro('GET', `/barbeiros/2/agenda?data=${diaISO(0)}`);
  verificar('barbeiro não vê a agenda de outro barbeiro (403)', r.estado === 403, r);
  r = await barbeiro('GET', '/barbeiros/1/clientes');
  verificar('barbeiro vê a lista de clientes', r.estado === 200 && r.dados?.length > 0, r);
  r = await barbeiro('GET', '/barbeiros/1/clientes/1');
  verificar('ficha de quem nunca marcou com ele dá 404', r.estado === 404, r);

  const outra = await procurarDiaLivre(anonimo, 1, 1, 1, 2);
  r = await cliente('POST', '/marcacoes', { id_barbeiro: 1, id_servico: 1, inicio: `${outra.data} ${outra.horas[0]}` });
  const idOutra = r.dados?.id_marcacao;
  verificar('cliente cria outra marcação', r.estado === 201, r);
  r = await barbeiro('POST', '/barbeiros/1/ausencias', { inicio: `${outra.data} 00:00`, fim: `${outra.data} 23:59`, motivo: 'Teste' });
  verificar('ausência por cima de uma marcação confirmada dá 409', r.estado === 409 && r.dados?.erro === 'ausencia_com_marcacoes', r);
  r = await barbeiro('POST', `/marcacoes/${idOutra}/concluir`, { descricao: 'Teste' });
  verificar('concluir antes da hora dá 409', r.estado === 409 && r.dados?.erro === 'marcacao_ainda_nao_comecou', r);
  await cliente('POST', `/marcacoes/${idOutra}/cancelar`);

  const longe = diaISO(55);
  r = await barbeiro('POST', '/barbeiros/1/ausencias', { inicio: `${longe} 09:00`, fim: `${longe} 13:00`, motivo: 'Teste' });
  verificar('barbeiro regista ausência', r.estado === 201, r);
  const idAusencia = r.dados?.id_ausencia;
  r = await anonimo('GET', `/barbeiros/1/disponibilidade?data=${longe}&id_servico=1`);
  verificar('horas dentro da ausência deixam de estar livres', r.estado === 200 && !r.dados.horas.some((h) => h >= '09:00' && h < '13:00'), r.dados?.horas);
  r = await barbeiro('GET', '/barbeiros/1/ausencias');
  verificar('ausência aparece na lista', r.estado === 200 && r.dados.some((a) => a.id_ausencia === idAusencia), r);
  r = await barbeiro('DELETE', `/barbeiros/1/ausencias/${idAusencia}`);
  verificar('barbeiro apaga a ausência', r.estado === 200, r);

  console.log('\nGestor');
  const gestor = sessao();
  r = await gestor('POST', '/auth/login', { email: 'gestor@barberflow.test', password: PASSWORD_DEMO });
  verificar('login do gestor', r.estado === 200 && r.dados?.perfil === 'gestor', r);
  r = await gestor('GET', `/barbeiros/2/agenda?data=${diaISO(0)}`);
  verificar('gestor vê a agenda de qualquer barbeiro da barbearia', r.estado === 200, r);

  console.log(`\n${total - falhas}/${total} verificações passaram.`);
  console.log('Nota: o teste deixa na base de dados uma conta nova e marcações canceladas; voltar a importar 03_seed.sql repõe os dados.');
}

main()
  .catch((erro) => {
    console.error(erro);
    falhas += 1;
  })
  .finally(() => process.exit(falhas ? 1 : 0));
