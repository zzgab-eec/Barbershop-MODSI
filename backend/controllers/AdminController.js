const pool = require('../config/db');
const Admin = require('../models/Admin');
const { registarAtividade } = require('../models/Atividade');
const { erroHttp, idPositivo } = require('../middlewares/erros');
const { lerData, textoOpcional } = require('../utils/validar');
const { lerPagina, resposta } = require('../utils/paginacao');

const PERFIS = ['cliente', 'barbeiro', 'gestor', 'admin'];
const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;
const TELEFONE = /^\+?[0-9 ]{9,20}$/;

function pesquisaDe(req) {
  return typeof req.query.pesquisa === 'string' ? req.query.pesquisa.trim().slice(0, 100) : '';
}

async function resumo(req, res, next) {
  try {
    res.json(await Admin.resumo());
  } catch (erro) {
    next(erro);
  }
}

async function listarUtilizadores(req, res, next) {
  try {
    const perfil = req.query.perfil || '';
    if (perfil && !PERFIS.includes(perfil)) throw erroHttp(400, 'perfil_invalido');
    const estado = ['ativos', 'inativos'].includes(req.query.estado) ? req.query.estado : '';
    const pagina = lerPagina(req.query.pagina);
    const resultado = await Admin.utilizadores({ pesquisa: pesquisaDe(req), perfil, estado }, pagina);
    res.json(resposta(resultado.linhas, resultado.total, pagina));
  } catch (erro) {
    next(erro);
  }
}

async function alterarEstadoUtilizador(req, res, next) {
  const ligacao = await pool.getConnection();
  try {
    const idUtilizador = idPositivo(req.params.idUtilizador, 'utilizador_invalido');
    const ativo = req.body?.ativo;
    if (typeof ativo !== 'boolean') throw erroHttp(400, 'pedido_invalido');
    if (idUtilizador === req.utilizador.id_utilizador && !ativo) throw erroHttp(409, 'nao_pode_desativar_proprio');

    await ligacao.beginTransaction();
    const adminsAtivos = ativo ? null : await Admin.bloquearAdmins(ligacao);
    const alvo = await Admin.utilizadorParaAlterar(ligacao, idUtilizador);
    if (!alvo) throw erroHttp(404, 'utilizador_inexistente');
    if (ativo && alvo.perfil === 'barbeiro') {
      const [[removido]] = await ligacao.execute('SELECT id_barbeiro FROM barbeiro WHERE id_utilizador = ? AND removido_em IS NOT NULL', [idUtilizador]);
      if (removido) throw erroHttp(409, 'barbeiro_removido');
    }
    if (alvo.perfil === 'admin' && alvo.ativo && !ativo && adminsAtivos <= 1) {
      throw erroHttp(409, 'ultimo_admin');
    }
    if (alvo.perfil === 'barbeiro' && alvo.ativo && !ativo) {
      const futuras = await Admin.marcacoesFuturasDoUtilizador(ligacao, idUtilizador);
      if (futuras > 0) {
        const erro = erroHttp(409, 'barbeiro_com_marcacoes');
        erro.detalhes = { marcacoes: futuras };
        throw erro;
      }
    }
    await Admin.definirAtivo(ligacao, idUtilizador, ativo);
    await registarAtividade(req, ativo ? 'utilizador_ativado' : 'utilizador_desativado', `#${idUtilizador} ${alvo.email}`, ligacao);
    await ligacao.commit();
    res.json({ id_utilizador: idUtilizador, ativo });
  } catch (erro) {
    await ligacao.rollback().catch(() => null);
    next(erro);
  } finally {
    ligacao.release();
  }
}

async function alterarPerfilUtilizador(req, res, next) {
  const ligacao = await pool.getConnection();
  try {
    const idUtilizador = idPositivo(req.params.idUtilizador, 'utilizador_invalido');
    const perfil = req.body?.perfil;
    if (!PERFIS.includes(perfil)) throw erroHttp(400, 'perfil_invalido');
    if (perfil === 'barbeiro') throw erroHttp(409, 'perfil_barbeiro_na_gestao');
    if (idUtilizador === req.utilizador.id_utilizador) throw erroHttp(409, 'nao_pode_alterar_proprio_perfil');

    await ligacao.beginTransaction();
    const adminsAtivos = await Admin.bloquearAdmins(ligacao);
    const alvo = await Admin.utilizadorParaAlterar(ligacao, idUtilizador);
    if (!alvo) throw erroHttp(404, 'utilizador_inexistente');
    if (alvo.perfil === perfil) {
      await ligacao.commit();
      return res.json({ id_utilizador: idUtilizador, perfil });
    }
    if (alvo.perfil === 'barbeiro') throw erroHttp(409, 'perfil_barbeiro_na_gestao');
    if (alvo.perfil === 'admin' && alvo.ativo && adminsAtivos <= 1) throw erroHttp(409, 'ultimo_admin');
    if (alvo.perfil === 'gestor') {
      const barbearias = await Admin.barbeariasDoGestor(ligacao, idUtilizador);
      if (barbearias > 0) {
        const erro = erroHttp(409, 'gestor_com_barbearias');
        erro.detalhes = { barbearias };
        throw erro;
      }
    }
    await Admin.definirPerfil(ligacao, idUtilizador, perfil);
    await registarAtividade(req, 'perfil_atribuido', `#${idUtilizador} ${alvo.email} ${alvo.perfil} -> ${perfil}`, ligacao);
    await ligacao.commit();
    res.json({ id_utilizador: idUtilizador, perfil });
  } catch (erro) {
    await ligacao.rollback().catch(() => null);
    next(erro);
  } finally {
    ligacao.release();
  }
}

async function listarBarbearias(req, res, next) {
  try {
    const [barbearias, gestores] = await Promise.all([Admin.barbearias(), Admin.gestores()]);
    res.json({ barbearias, gestores });
  } catch (erro) {
    next(erro);
  }
}

async function lerBarbearia(corpo) {
  const nome = typeof corpo?.nome === 'string' ? corpo.nome.trim() : '';
  if (nome.length < 2 || nome.length > 100) throw erroHttp(400, 'nome_invalido');
  const abertura = corpo?.hora_abertura;
  const fecho = corpo?.hora_fecho;
  if (!HORA.test(abertura || '') || !HORA.test(fecho || '')) throw erroHttp(400, 'horario_invalido');
  if (Number(abertura.slice(3)) % 15 !== 0 || Number(fecho.slice(3)) % 15 !== 0) throw erroHttp(400, 'horario_invalido');
  if (fecho <= abertura) throw erroHttp(400, 'horario_barbearia_invertido');
  let telefone = corpo?.telefone ?? null;
  if (telefone !== null) {
    if (typeof telefone !== 'string') throw erroHttp(400, 'telefone_invalido');
    telefone = telefone.trim() || null;
    if (telefone && !TELEFONE.test(telefone)) throw erroHttp(400, 'telefone_invalido');
  }
  const idGestor = idPositivo(corpo?.id_gestor, 'gestor_invalido');
  if (!(await Admin.ehGestorAtivo(idGestor))) throw erroHttp(400, 'gestor_invalido');
  if (typeof (corpo?.ativa ?? true) !== 'boolean') throw erroHttp(400, 'pedido_invalido');
  return {
    nome,
    morada: textoOpcional(corpo?.morada, 200, 'morada_invalida'),
    telefone,
    hora_abertura: abertura,
    hora_fecho: fecho,
    id_gestor: idGestor,
    ativa: corpo?.ativa ?? true,
  };
}

async function criarBarbearia(req, res, next) {
  try {
    const dados = await lerBarbearia(req.body);
    const id = await Admin.guardarBarbearia(null, dados);
    await registarAtividade(req, 'barbearia_criada', `#${id} ${dados.nome}`);
    res.status(201).json({ id_barbearia: id });
  } catch (erro) {
    next(erro);
  }
}

async function atualizarBarbearia(req, res, next) {
  try {
    const idBarbearia = idPositivo(req.params.idBarbearia, 'barbearia_invalida');
    const dados = await lerBarbearia(req.body);
    const conflitos = await Admin.conflitosBarbearia(idBarbearia, dados);
    if (conflitos.marcacoes > 0) {
      const erro = erroHttp(409, dados.ativa ? 'barbearia_horario_com_marcacoes' : 'barbearia_com_marcacoes');
      erro.detalhes = { marcacoes: conflitos.marcacoes };
      throw erro;
    }
    if (conflitos.blocos > 0) {
      const erro = erroHttp(409, 'barbearia_horario_com_blocos');
      erro.detalhes = { blocos: conflitos.blocos };
      throw erro;
    }
    if (!(await Admin.guardarBarbearia(idBarbearia, dados))) throw erroHttp(404, 'barbearia_inexistente');
    await registarAtividade(req, 'barbearia_alterada', `#${idBarbearia} ${dados.nome}${dados.ativa ? '' : ' (inativa)'}`);
    res.json({ id_barbearia: idBarbearia });
  } catch (erro) {
    next(erro);
  }
}

async function listarAtividade(req, res, next) {
  try {
    const acao = typeof req.query.acao === 'string' ? req.query.acao.slice(0, 50) : '';
    const filtros = {
      pesquisa: pesquisaDe(req),
      acao,
      de: req.query.de ? lerData(req.query.de) : null,
      ate: req.query.ate ? lerData(req.query.ate) : null,
    };
    const pagina = lerPagina(req.query.pagina);
    const [resultado, acoes] = await Promise.all([Admin.atividade(filtros, pagina), Admin.acoes()]);
    res.json({ ...resposta(resultado.linhas, resultado.total, pagina), acoes });
  } catch (erro) {
    next(erro);
  }
}

module.exports = {
  resumo,
  listarUtilizadores,
  alterarEstadoUtilizador,
  alterarPerfilUtilizador,
  listarBarbearias,
  criarBarbearia,
  atualizarBarbearia,
  listarAtividade,
};
