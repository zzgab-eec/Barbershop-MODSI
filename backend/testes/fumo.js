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
  r = await barbeiro('POST', '/barbeiros/1/ausencias', { inicio: `${longe} 12:00`, fim: `${longe} 15:00`, motivo: 'Sobreposta' });
  verificar('ausência sobreposta a outra dá 409', r.estado === 409 && r.dados?.erro === 'ausencia_sobreposta', r);
  r = await barbeiro('POST', '/barbeiros/1/ausencias', { inicio: `${diaISO(-3)} 09:00`, fim: `${diaISO(-3)} 10:00` });
  verificar('ausência no passado dá 400', r.estado === 400 && r.dados?.erro === 'ausencia_no_passado', r);
  r = await barbeiro('DELETE', `/barbeiros/1/ausencias/${idAusencia}`);
  verificar('barbeiro apaga a ausência', r.estado === 200, r);

  console.log('\nGestor');
  const gestor = sessao();
  r = await gestor('POST', '/auth/login', { email: 'gestor@barberflow.test', password: PASSWORD_DEMO });
  verificar('login do gestor', r.estado === 200 && r.dados?.perfil === 'gestor', r);
  r = await gestor('GET', `/barbeiros/2/agenda?data=${diaISO(0)}`);
  verificar('gestor vê a agenda de qualquer barbeiro da barbearia', r.estado === 200, r);

  console.log('\nHorário semanal do barbeiro');
  r = await barbeiro('GET', '/barbeiros/1/horario');
  const horarioOriginal = r.dados;
  verificar('barbeiro lê o próprio horário', r.estado === 200 && Array.isArray(r.dados) && r.dados.length > 0, r);
  r = await barbeiro('GET', '/barbeiros/2/horario');
  verificar('barbeiro não lê o horário de outro barbeiro', r.estado === 403, r);
  r = await barbeiro('PUT', '/barbeiros/1/horario', { blocos: [{ dia_semana: 2, hora_inicio: '13:00', hora_fim: '09:00' }] });
  verificar('bloco com fim antes do início dá 400', r.estado === 400 && r.dados?.erro === 'horario_bloco_invertido', r);
  r = await barbeiro('PUT', '/barbeiros/1/horario', {
    blocos: [
      { dia_semana: 2, hora_inicio: '09:00', hora_fim: '13:00' },
      { dia_semana: 2, hora_inicio: '12:00', hora_fim: '15:00' },
    ],
  });
  verificar('blocos sobrepostos dão 400', r.estado === 400 && r.dados?.erro === 'horario_blocos_sobrepostos', r);
  r = await barbeiro('PUT', '/barbeiros/1/horario', { blocos: [{ dia_semana: 2, hora_inicio: '09:07', hora_fim: '13:00' }] });
  verificar('horas fora dos 15 minutos dão 400', r.estado === 400 && r.dados?.erro === 'horario_invalido', r);
  r = await barbeiro('PUT', '/barbeiros/1/horario', { blocos: horarioOriginal });
  verificar('guardar o mesmo horário funciona', r.estado === 200 && r.dados.length === horarioOriginal.length, r);
  r = await barbeiro('PUT', '/barbeiros/1/horario', { blocos: [{ dia_semana: 1, hora_inicio: '03:00', hora_fim: '04:00' }] });
  verificar('intervalos fora do horário da barbearia dão 400', r.estado === 400 && r.dados?.erro === 'horario_fora_abertura' && r.dados.abertura, r);
  const adjacentes = [
    ...horarioOriginal.filter((b) => b.dia_semana !== 7),
    { dia_semana: 7, hora_inicio: '09:00', hora_fim: '13:00' },
    { dia_semana: 7, hora_inicio: '13:00', hora_fim: '17:00' },
  ];
  r = await barbeiro('PUT', '/barbeiros/1/horario', { blocos: adjacentes });
  const domingo = r.dados?.filter((b) => b.dia_semana === 7) ?? [];
  verificar('intervalos seguidos (09-13 e 13-17) são fundidos num só', r.estado === 200 && domingo.length === 1 && domingo[0].hora_fim === '17:00', domingo);
  r = await barbeiro('PUT', '/barbeiros/1/horario', { blocos: horarioOriginal });
  verificar('o horário original é reposto', r.estado === 200 && r.dados.length === horarioOriginal.length, r);
  r = await barbeiro('GET', `/barbeiros/1/agenda?data=${diaISO(0)}`);
  verificar('a agenda indica o próximo dia e as marcações por fechar', r.estado === 200 && 'proximo_dia' in r.dados && typeof r.dados.por_fechar_antes === 'number', r.dados && Object.keys(r.dados));

  const diaHorario = await procurarDiaLivre(anonimo, 1, 1, 1, 3);
  r = await cliente('POST', '/marcacoes', { id_barbeiro: 1, id_servico: 1, inicio: `${diaHorario.data} ${diaHorario.horas[0]}` });
  const idParaHorario = r.dados?.id_marcacao;
  const diaSemana = ((new Date(`${diaHorario.data}T12:00:00`).getDay() + 6) % 7) + 1;
  r = await barbeiro('PUT', '/barbeiros/1/horario', { blocos: horarioOriginal.filter((b) => b.dia_semana !== diaSemana) });
  verificar('horário que deixa uma marcação de fora dá 409', r.estado === 409 && r.dados?.erro === 'horario_com_marcacoes' && r.dados.marcacoes >= 1, r);
  r = await barbeiro('GET', '/barbeiros/1/horario');
  verificar('o horário fica igual depois do 409 (transação desfeita)', r.estado === 200 && r.dados.length === horarioOriginal.length, r);

  console.log('\nGestão: permissões');
  r = await anonimo('GET', '/gestao/estatisticas');
  verificar('sem sessão, a gestão dá 401', r.estado === 401, r);
  r = await cliente('GET', '/gestao/estatisticas');
  verificar('cliente não entra na gestão', r.estado === 403, r);
  r = await barbeiro('GET', '/gestao/marcacoes');
  verificar('barbeiro não entra na gestão', r.estado === 403, r);

  console.log('\nGestão: painel e marcações');
  r = await gestor('GET', '/gestao/estatisticas?lang=pt');
  verificar(
    'estatísticas trazem indicadores, mensal, serviços, ocupação e dias da semana',
    r.estado === 200 && typeof r.dados?.indicadores?.receita_mes === 'number' && Array.isArray(r.dados.mensal) && Array.isArray(r.dados.ocupacao) && Array.isArray(r.dados.dias_semana),
    r
  );
  r = await gestor('GET', '/gestao/marcacoes?pagina=1');
  verificar(
    'marcações paginadas (no máximo 20 por página, total e número de páginas coerentes)',
    r.estado === 200 && r.dados.linhas.length <= 20 && r.dados.paginas === Math.max(1, Math.ceil(r.dados.total / 20)),
    { total: r.dados?.total, paginas: r.dados?.paginas }
  );
  r = await gestor('GET', '/gestao/marcacoes?estado=concluida&barbeiro=2');
  verificar(
    'filtro por estado e barbeiro devolve só essas marcações',
    r.estado === 200 && r.dados.linhas.length > 0 && r.dados.linhas.every((m) => m.estado === 'concluida' && m.barbeiro === 'Bruno Costa'),
    r.dados?.linhas?.slice(0, 2)
  );
  r = await gestor('GET', '/gestao/marcacoes?estado=por_fechar');
  verificar('filtro "por fechar" só traz marcações passadas por fechar', r.estado === 200 && r.dados.linhas.every((m) => m.estado === 'por_fechar'), r.dados?.total);
  r = await gestor('GET', '/gestao/marcacoes?estado=xpto');
  verificar('estado desconhecido dá 400', r.estado === 400 && r.dados?.erro === 'estado_invalido', r);
  r = await gestor('GET', `/gestao/marcacoes?pesquisa=${encodeURIComponent("%' OR 1=1 -- ")}`);
  verificar('pesquisa com % e aspas é tratada como texto (0 resultados, sem erro)', r.estado === 200 && r.dados.total === 0, r.dados?.total);
  r = await gestor('GET', '/gestao/marcacoes?pagina=abc');
  verificar('página inválida volta à página 1', r.estado === 200 && r.dados.pagina === 1, r.dados?.pagina);

  console.log('\nGestão: serviços');
  const nomeServico = `Serviço de teste ${Date.now() % 100000}`;
  r = await gestor('POST', '/gestao/servicos', { nome_pt: nomeServico, nome_en: 'Test service', duracao_base_min: 15, preco: 4.5 });
  const idServicoTeste = r.dados?.id_servico;
  verificar('gestor cria um serviço', r.estado === 201 && idServicoTeste, r);
  r = await anonimo('GET', '/servicos');
  verificar('o serviço novo aparece no site público', r.dados.some((s) => s.id_servico === idServicoTeste), r.dados?.length);
  r = await gestor('POST', '/gestao/servicos', { nome_pt: 'X', nome_en: 'Test', duracao_base_min: 15, preco: 4 });
  verificar('nome curto demais dá 400', r.estado === 400, r);
  r = await gestor('POST', '/gestao/servicos', { nome_pt: 'Teste', nome_en: 'Test', duracao_base_min: 7, preco: 4 });
  verificar('duração fora dos limites dá 400', r.estado === 400 && r.dados?.erro === 'duracao_invalida', r);
  r = await gestor('POST', '/gestao/servicos', { nome_pt: 'Teste', nome_en: 'Test', duracao_base_min: 15, preco: -1 });
  verificar('preço negativo dá 400', r.estado === 400 && r.dados?.erro === 'preco_invalido', r);
  r = await gestor('PUT', `/gestao/servicos/${idServicoTeste}`, { nome_pt: nomeServico, nome_en: 'Test service', duracao_base_min: 15, preco: 4.5, ativo: false });
  verificar('gestor desativa o serviço', r.estado === 200, r);
  r = await anonimo('GET', '/servicos');
  verificar('serviço desativado sai do site público', !r.dados.some((s) => s.id_servico === idServicoTeste), r.dados?.length);
  r = await gestor('PUT', '/gestao/servicos/999999', { nome_pt: 'Teste', nome_en: 'Test', duracao_base_min: 15, preco: 4 });
  verificar('editar serviço inexistente dá 404', r.estado === 404, r);

  console.log('\nGestão: barbeiros');
  const emailBarbeiro = `barbeiro.${Date.now()}@exemplo.test`;
  r = await gestor('POST', '/gestao/barbeiros', { nome: 'Barbeiro de Teste', email: emailBarbeiro, password: 'umaPassword123', especialidade: 'Testes' });
  const idBarbeiroTeste = r.dados?.id_barbeiro;
  verificar('gestor cria um barbeiro', r.estado === 201 && idBarbeiroTeste, r);
  r = await gestor('POST', '/gestao/barbeiros', { nome: 'Repetido', email: emailBarbeiro, password: 'umaPassword123' });
  verificar('email repetido dá 409', r.estado === 409 && r.dados?.erro === 'email_em_uso', r);
  const barbeiroNovo = sessao();
  r = await barbeiroNovo('POST', '/auth/login', { email: emailBarbeiro, password: 'umaPassword123' });
  verificar('o barbeiro novo consegue entrar', r.estado === 200 && r.dados?.perfil === 'barbeiro' && r.dados.id_barbeiro === idBarbeiroTeste, r);
  r = await barbeiroNovo('GET', `/barbeiros/${idBarbeiroTeste}/horario`);
  verificar('o barbeiro novo já tem horário (terça a sábado)', r.estado === 200 && new Set(r.dados.map((b) => b.dia_semana)).size === 5, r.dados);
  const tiago = (await gestor('GET', '/gestao/barbeiros')).dados.find((b) => b.id_barbeiro === 1);
  r = await gestor('PUT', '/gestao/barbeiros/1', { nome: tiago.nome });
  verificar('editar barbeiro sem todos os campos dá 400 (não apaga dados por omissão)', r.estado === 400 && r.dados?.erro === 'pedido_invalido', r);
  r = await gestor('PUT', '/gestao/barbeiros/1', { nome: tiago.nome, telefone: tiago.telefone, especialidade: tiago.especialidade, ativo: false });
  verificar('não deixa desativar um barbeiro com marcações por realizar', r.estado === 409 && r.dados?.erro === 'barbeiro_com_marcacoes', r);
  await cliente('POST', `/marcacoes/${idParaHorario}/cancelar`);
  r = await gestor('PUT', `/gestao/barbeiros/${idBarbeiroTeste}`, { nome: 'Barbeiro de Teste', telefone: null, especialidade: 'Testes', ativo: false });
  verificar('gestor desativa o barbeiro novo', r.estado === 200, r);
  r = await anonimo('GET', '/barbeiros');
  verificar('barbeiro desativado sai do site público', !r.dados.some((b) => b.id_barbeiro === idBarbeiroTeste), r.dados?.length);

  console.log('\nBack-office (admin)');
  r = await gestor('GET', '/admin/resumo');
  verificar('gestor não entra no back-office', r.estado === 403, r);
  r = await cliente('GET', '/admin/utilizadores');
  verificar('cliente não entra no back-office', r.estado === 403, r);
  const admin = sessao();
  r = await admin('POST', '/auth/login', { email: 'admin@barberflow.test', password: PASSWORD_DEMO });
  const idAdmin = r.dados?.id_utilizador;
  verificar('login do admin', r.estado === 200 && r.dados?.perfil === 'admin', r);
  r = await admin('GET', '/admin/resumo');
  verificar('resumo do back-office', r.estado === 200 && Array.isArray(r.dados.perfis), r);
  r = await admin('GET', '/admin/utilizadores?perfil=barbeiro');
  verificar('filtro por perfil devolve só barbeiros', r.estado === 200 && r.dados.linhas.length > 0 && r.dados.linhas.every((u) => u.perfil === 'barbeiro'), r.dados?.total);
  verificar('a lista de utilizadores não expõe hashes', r.estado === 200 && !JSON.stringify(r.dados).includes('password'), null);
  r = await admin('GET', '/admin/utilizadores?perfil=xpto');
  verificar('perfil desconhecido dá 400', r.estado === 400, r);
  r = await admin('PUT', `/admin/utilizadores/${idAdmin}/estado`, { ativo: false });
  verificar('admin não se desativa a si próprio', r.estado === 409 && r.dados?.erro === 'nao_pode_desativar_proprio', r);
  const idNovo = (await novo('GET', '/auth/eu')).dados?.id_utilizador;
  r = await admin('PUT', `/admin/utilizadores/${idNovo}/estado`, { ativo: false });
  verificar('admin desativa uma conta de cliente', r.estado === 200, r);
  r = await novo('GET', '/auth/eu');
  verificar('a sessão da conta desativada deixa de valer', r.estado === 401, r);
  r = await novo('POST', '/auth/login', { email, password: 'umaPassword123' });
  verificar('a conta desativada não consegue entrar', r.estado === 403 && r.dados?.erro === 'conta_inativa', r);
  r = await admin('PUT', `/admin/utilizadores/${idNovo}/estado`, { ativo: true });
  verificar('admin volta a ativar a conta', r.estado === 200, r);
  r = await gestor('PUT', `/gestao/barbeiros/${idBarbeiroTeste}`, { nome: 'Barbeiro de Teste', telefone: null, especialidade: 'Testes', ativo: true });
  const idContaBarbeiro = (await barbeiroNovo('GET', '/auth/eu')).dados?.id_utilizador;
  r = await admin('PUT', `/admin/utilizadores/${idContaBarbeiro}/estado`, { ativo: false });
  verificar('admin desativa a conta de um barbeiro sem marcações', r.estado === 200, r);
  r = await anonimo('GET', `/barbeiros/${idBarbeiroTeste}/disponibilidade?data=${diaISO(2)}&id_servico=1`);
  verificar('barbeiro com a conta desativada deixa de ter horas livres', r.estado === 404, r);
  r = await cliente('POST', '/marcacoes', { id_barbeiro: idBarbeiroTeste, id_servico: 1, inicio: `${diaISO(2)} 10:00` });
  verificar('e não se consegue marcar com ele por id', r.estado === 404, r);
  await admin('PUT', `/admin/utilizadores/${idContaBarbeiro}/estado`, { ativo: true });
  await gestor('PUT', `/gestao/barbeiros/${idBarbeiroTeste}`, { nome: 'Barbeiro de Teste', telefone: null, especialidade: 'Testes', ativo: false });

  const diaAdmin = await procurarDiaLivre(anonimo, 1, 1, 1, 4);
  r = await cliente('POST', '/marcacoes', { id_barbeiro: 1, id_servico: 1, inicio: `${diaAdmin.data} ${diaAdmin.horas[0]}` });
  const idMarcacaoAdmin = r.dados?.id_marcacao;
  r = await admin('PUT', '/admin/utilizadores/3/estado', { ativo: false });
  verificar('admin não desativa um barbeiro com marcações por realizar', r.estado === 409 && r.dados?.erro === 'barbeiro_com_marcacoes', r);
  r = await admin('GET', '/admin/barbearias');
  const barbearia = r.dados?.barbearias?.[0];
  verificar('lista de barbearias com gestores', r.estado === 200 && barbearia && r.dados.gestores.length > 0, r);
  r = await admin('PUT', `/admin/barbearias/${barbearia.id_barbearia}`, { ...barbearia, id_gestor: idNovo });
  verificar('uma barbearia não pode ter um cliente como gestor', r.estado === 400 && r.dados?.erro === 'gestor_invalido', r);
  r = await admin('PUT', `/admin/barbearias/${barbearia.id_barbearia}`, { ...barbearia, ativa: false });
  verificar('não deixa desativar uma barbearia com marcações por realizar', r.estado === 409 && r.dados?.erro === 'barbearia_com_marcacoes', r);
  r = await admin('PUT', `/admin/barbearias/${barbearia.id_barbearia}`, { ...barbearia, hora_abertura: '12:00' });
  verificar('não deixa encurtar o horário da barbearia por cima de marcações ou horários', r.estado === 409, r);
  r = await admin('PUT', `/admin/barbearias/${barbearia.id_barbearia}`, { ...barbearia, hora_fecho: '08:00' });
  verificar('fecho antes da abertura dá 400', r.estado === 400 && r.dados?.erro === 'horario_barbearia_invertido', r);
  await cliente('POST', `/marcacoes/${idMarcacaoAdmin}/cancelar`);
  r = await admin('GET', '/admin/atividade?acao=servico_criado');
  verificar('o registo de atividade filtra por ação e inclui o serviço criado', r.estado === 200 && r.dados.linhas.every((l) => l.acao === 'servico_criado') && r.dados.linhas.some((l) => (l.detalhe || '').includes(nomeServico)), r.dados?.total);
  r = await admin('GET', '/gestao/servicos?barbearia=999999');
  verificar('admin com barbearia inexistente dá 404', r.estado === 404, r);
  const servicosGestor = await gestor('GET', '/gestao/servicos');
  r = await gestor('GET', '/gestao/servicos?barbearia=2');
  verificar('o gestor não consegue trocar de barbearia com ?barbearia=', JSON.stringify(r.dados) === JSON.stringify(servicosGestor.dados), null);

  console.log('\nPerfil do utilizador');
  r = await anonimo('PUT', '/eu/perfil', { nome: 'Sem Sessao', telefone: null, idioma: 'pt' });
  verificar('sem sessão não se altera o perfil', r.estado === 401, r);
  const euAntes = (await cliente('GET', '/auth/eu')).dados;
  r = await cliente('PUT', '/eu/perfil', { nome: euAntes.nome, telefone: euAntes.telefone, idioma: 'en' });
  verificar('o cliente altera o idioma preferido', r.estado === 200 && r.dados?.idioma === 'en' && r.dados?.nome === euAntes.nome, r);
  r = await cliente('PUT', '/eu/perfil', { nome: 'X', telefone: null, idioma: 'pt' });
  verificar('nome com 1 letra dá 400', r.estado === 400 && r.dados?.erro === 'nome_invalido', r);
  r = await cliente('PUT', '/eu/perfil', { nome: euAntes.nome, telefone: 'abc', idioma: 'pt' });
  verificar('telemóvel inválido dá 400', r.estado === 400 && r.dados?.erro === 'telefone_invalido', r);
  r = await cliente('PUT', '/eu/perfil', { nome: euAntes.nome, telefone: euAntes.telefone, idioma: euAntes.idioma });
  verificar('repõe os dados do cliente', r.estado === 200 && r.dados?.idioma === euAntes.idioma, r);
  r = await cliente('GET', '/eu/perfil');
  verificar('a conta local indica que tem palavra-passe', r.estado === 200 && r.dados?.tem_password === true, r);
  r = await cliente('PUT', '/eu/password', { atual: 'errada123', nova: 'outraPassword123' });
  verificar('palavra-passe atual errada dá 400', r.estado === 400 && r.dados?.erro === 'password_atual_errada', r);
  r = await cliente('PUT', '/eu/password', { atual: PASSWORD_DEMO, nova: '123' });
  verificar('nova palavra-passe fraca dá 400', r.estado === 400 && r.dados?.erro === 'password_fraca', r);
  r = await cliente('PUT', '/eu/password', { atual: PASSWORD_DEMO, nova: PASSWORD_DEMO });
  verificar('com a palavra-passe atual certa, altera', r.estado === 200, r);

  console.log('\nAvaliação de atendimentos');
  let minhasMarcacoes = (await cliente('GET', '/eu/marcacoes')).dados;
  const porAvaliar = minhasMarcacoes.historico.find((m) => m.estado === 'concluida' && !m.avaliacao);
  const cancelada = minhasMarcacoes.historico.find((m) => m.estado === 'cancelada');
  verificar('o cliente tem um atendimento concluído por avaliar', Boolean(porAvaliar), null);
  if (porAvaliar) {
    r = await cliente('POST', `/marcacoes/${porAvaliar.id_marcacao}/avaliar`, { classificacao: 6 });
    verificar('classificação fora de 1 a 5 dá 400', r.estado === 400 && r.dados?.erro === 'classificacao_invalida', r);
    r = await gestor('POST', `/marcacoes/${porAvaliar.id_marcacao}/avaliar`, { classificacao: 5 });
    verificar('só o cliente pode avaliar', r.estado === 403, r);
    r = await cliente('POST', `/marcacoes/${porAvaliar.id_marcacao}/avaliar`, { classificacao: 5, comentario: 'Excelente corte' });
    verificar('o cliente avalia um atendimento concluído', r.estado === 201 && r.dados?.classificacao === 5, r);
    r = await cliente('POST', `/marcacoes/${porAvaliar.id_marcacao}/avaliar`, { classificacao: 4 });
    verificar('não se avalia duas vezes', r.estado === 409 && r.dados?.erro === 'marcacao_ja_avaliada', r);
    minhasMarcacoes = (await cliente('GET', '/eu/marcacoes')).dados;
    const avaliada = minhasMarcacoes.historico.find((m) => m.id_marcacao === porAvaliar.id_marcacao);
    verificar('a avaliação aparece no histórico', avaliada?.avaliacao === 5 && avaliada?.comentario_avaliacao === 'Excelente corte', avaliada);
  }
  if (cancelada) {
    r = await cliente('POST', `/marcacoes/${cancelada.id_marcacao}/avaliar`, { classificacao: 3 });
    verificar('uma marcação cancelada não se avalia', r.estado === 409 && r.dados?.erro === 'marcacao_nao_concluida', r);
  }

  console.log('\nAgenda semanal');
  r = await gestor('GET', `/barbeiros/1/agenda?semana=${diaISO(0)}`);
  verificar('a agenda semanal traz 7 dias a começar à segunda-feira', r.estado === 200 && r.dados?.dias?.length === 7 && new Date(`${r.dados.inicio}T12:00:00`).getDay() === 1, r.dados?.inicio);

  console.log('\nDados da barbearia (gestor)');
  r = await cliente('GET', '/gestao/barbearia');
  verificar('o cliente não vê os dados de gestão da barbearia', r.estado === 403, r);
  const dadosBarbearia = (await gestor('GET', '/gestao/barbearia')).dados;
  verificar('o gestor vê os dados da sua barbearia', Boolean(dadosBarbearia?.nome && dadosBarbearia?.hora_abertura), dadosBarbearia);
  r = await gestor('PUT', '/gestao/barbearia', { ...dadosBarbearia, nome: `${dadosBarbearia.nome} (teste)` });
  verificar('o gestor altera o nome da barbearia', r.estado === 200 && r.dados?.nome === `${dadosBarbearia.nome} (teste)`, r);
  r = await gestor('PUT', '/gestao/barbearia', { ...dadosBarbearia, hora_abertura: '12:00' });
  verificar('não deixa encurtar o horário por cima de marcações ou horários', r.estado === 409, r);
  r = await gestor('PUT', '/gestao/barbearia', { ...dadosBarbearia, hora_abertura: '09:10' });
  verificar('hora fora de intervalos de 15 minutos dá 400', r.estado === 400 && r.dados?.erro === 'horario_invalido', r);
  r = await gestor('PUT', '/gestao/barbearia', dadosBarbearia);
  verificar('repõe os dados da barbearia', r.estado === 200 && r.dados?.nome === dadosBarbearia.nome, r);

  console.log('\nAtribuir perfis (admin)');
  r = await gestor('PUT', `/admin/utilizadores/${idNovo}/perfil`, { perfil: 'gestor' });
  verificar('o gestor não atribui perfis', r.estado === 403, r);
  r = await admin('PUT', `/admin/utilizadores/${idNovo}/perfil`, { perfil: 'gestor' });
  verificar('o admin promove um cliente a gestor', r.estado === 200 && r.dados?.perfil === 'gestor', r);
  r = await admin('PUT', `/admin/utilizadores/${idNovo}/perfil`, { perfil: 'cliente' });
  verificar('e volta a pô-lo como cliente', r.estado === 200 && r.dados?.perfil === 'cliente', r);
  r = await admin('PUT', `/admin/utilizadores/${idNovo}/perfil`, { perfil: 'barbeiro' });
  verificar('barbeiros só se criam na gestão', r.estado === 409 && r.dados?.erro === 'perfil_barbeiro_na_gestao', r);
  r = await admin('PUT', `/admin/utilizadores/${idNovo}/perfil`, { perfil: 'chefe' });
  verificar('perfil inexistente dá 400', r.estado === 400 && r.dados?.erro === 'perfil_invalido', r);
  const idDoAdmin = (await admin('GET', '/auth/eu')).dados?.id_utilizador;
  r = await admin('PUT', `/admin/utilizadores/${idDoAdmin}/perfil`, { perfil: 'cliente' });
  verificar('o admin não muda o próprio perfil', r.estado === 409 && r.dados?.erro === 'nao_pode_alterar_proprio_perfil', r);
  const idGestor = (await gestor('GET', '/auth/eu')).dados?.id_utilizador;
  r = await admin('PUT', `/admin/utilizadores/${idGestor}/perfil`, { perfil: 'cliente' });
  verificar('não tira o perfil a um gestor com barbearias', r.estado === 409 && r.dados?.erro === 'gestor_com_barbearias', r);

  console.log(`\n${total - falhas}/${total} verificações passaram.`);
  console.log('Nota: o teste deixa na base de dados uma conta nova e marcações canceladas; voltar a importar 03_seed.sql repõe os dados.');
}

main()
  .catch((erro) => {
    console.error(erro);
    falhas += 1;
  })
  .finally(() => process.exit(falhas ? 1 : 0));
