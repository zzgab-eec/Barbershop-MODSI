async function lerFoto(valor) {
  if (valor == null || valor === '') return null;
  if (typeof valor !== 'string' || !/^\/api\/fotos\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(valor)) throw erroHttp(400, 'foto_invalida');
  if (!(await require('../utils/fotografiasPersistentes').existe(valor.split('/').pop()))) throw erroHttp(400, 'foto_invalida');
  return valor;
}

const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const Gestao = require('../models/Gestao');
const Admin = require('../models/Admin');
const { registarAtividade } = require('../models/Atividade');
const { erroHttp, idPositivo } = require('../middlewares/erros');
const { lerData, textoOpcional, idiomaDoPedido } = require('../utils/validar');
const { lerPagina, resposta } = require('../utils/paginacao');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONE = /^\+?[0-9 ]{9,20}$/;
const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;
const ESTADOS = ['confirmada', 'concluida', 'cancelada', 'falta', 'por_fechar'];

function textoObrigatorio(valor, minimo, maximo, codigo) {
  const texto = typeof valor === 'string' ? valor.trim() : '';
  if (texto.length < minimo || texto.length > maximo) throw erroHttp(400, codigo);
  return texto;
}

function lerTelefone(valor) {
  if (valor === undefined || valor === null || valor === '') return null;
  if (typeof valor !== 'string' || !TELEFONE.test(valor.trim())) throw erroHttp(400, 'telefone_invalido');
  return valor.trim();
}

function lerBooleano(valor, predefinido) {
  if (valor === undefined && predefinido !== undefined) return predefinido;
  if (typeof valor !== 'boolean') throw erroHttp(400, 'pedido_invalido');
  return valor;
}

function exigirCampos(corpo, campos) {
  if (campos.some((campo) => !(campo in (corpo || {})))) throw erroHttp(400, 'pedido_invalido');
}

async function lerServico(corpo) {
  const duracao = corpo?.duracao_base_min;
  if (!Number.isInteger(duracao) || duracao < 10 || duracao > 180 || duracao % 5 !== 0) throw erroHttp(400, 'duracao_invalida');
  const preco = corpo?.preco;
  if (typeof preco !== 'number' || !Number.isFinite(preco) || preco < 0 || preco > 9999 || Math.abs(Math.round(preco * 100) - preco * 100) > 1e-6) {
    throw erroHttp(400, 'preco_invalido');
  }
  return {
    nome_pt: textoObrigatorio(corpo?.nome_pt, 2, 80, 'nome_servico_invalido'),
    nome_en: textoObrigatorio(corpo?.nome_en, 2, 80, 'nome_servico_invalido'),
    descricao_pt: textoOpcional(corpo?.descricao_pt, 255, 'descricao_invalida'),
    descricao_en: textoOpcional(corpo?.descricao_en, 255, 'descricao_invalida'),
    foto: await lerFoto(corpo?.foto),
    duracao_base_min: duracao,
    preco,
    ativo: lerBooleano(corpo?.ativo, true),
  };
}

async function emTransacao(trabalho) {
  const ligacao = await pool.getConnection();
  try {
    await ligacao.beginTransaction();
    const resultado = await trabalho(ligacao);
    await ligacao.commit();
    return resultado;
  } catch (erro) {
    await ligacao.rollback();
    throw erro;
  } finally {
    ligacao.release();
  }
}

function lerHora(valor) {
  if (typeof valor !== 'string' || !HORA.test(valor) || Number(valor.slice(3)) % 15 !== 0) throw erroHttp(400, 'horario_invalido');
  return valor;
}

async function obterBarbearia(req, res, next) {
  try {
    const barbearia = await Gestao.barbearia(req.idBarbearia);
    if (!barbearia) throw erroHttp(404, 'barbearia_inexistente');
    res.json(barbearia);
  } catch (erro) {
    next(erro);
  }
}

async function atualizarBarbearia(req, res, next) {
  try {
    const dados = {
      nome: textoObrigatorio(req.body?.nome, 2, 100, 'nome_invalido'),
      morada: textoOpcional(req.body?.morada, 200, 'morada_invalida'),
      telefone: lerTelefone(req.body?.telefone),
      hora_abertura: lerHora(req.body?.hora_abertura),
      hora_fecho: lerHora(req.body?.hora_fecho),
    };
    if (dados.hora_fecho <= dados.hora_abertura) throw erroHttp(400, 'horario_barbearia_invertido');
    const conflitos = await Admin.conflitosBarbearia(req.idBarbearia, { ...dados, ativa: true });
    if (conflitos.marcacoes > 0) {
      const erro = erroHttp(409, 'barbearia_horario_com_marcacoes');
      erro.detalhes = { marcacoes: conflitos.marcacoes };
      throw erro;
    }
    if (conflitos.blocos > 0) {
      const erro = erroHttp(409, 'barbearia_horario_com_blocos');
      erro.detalhes = { blocos: conflitos.blocos };
      throw erro;
    }
    if (!(await Gestao.atualizarBarbearia(req.idBarbearia, dados))) throw erroHttp(404, 'barbearia_inexistente');
    await registarAtividade(req, 'barbearia_alterada', `#${req.idBarbearia} ${dados.nome}`);
    res.json(await Gestao.barbearia(req.idBarbearia));
  } catch (erro) {
    next(erro);
  }
}

async function listarServicos(req, res, next) {
  try {
    res.json(await Gestao.servicos(req.idBarbearia));
  } catch (erro) {
    next(erro);
  }
}

async function criarServico(req, res, next) {
  try {
    const dados = await lerServico(req.body);
    const id = await Gestao.criarServico(req.idBarbearia, dados);
    await registarAtividade(req, 'servico_criado', `#${id} ${dados.nome_pt}`);
    res.status(201).json({ id_servico: id });
  } catch (erro) {
    next(erro);
  }
}

async function atualizarServico(req, res, next) {
  try {
    const idServico = idPositivo(req.params.idServico, 'servico_invalido');
    const dados = await lerServico(req.body);
    if (!(await Gestao.atualizarServico(req.idBarbearia, idServico, dados))) throw erroHttp(404, 'servico_inexistente');
    await registarAtividade(req, 'servico_alterado', `#${idServico} ${dados.nome_pt}${dados.ativo ? '' : ' (inativo)'}`);
    res.json({ id_servico: idServico });
  } catch (erro) {
    next(erro);
  }
}

async function listarBarbeiros(req, res, next) {
  try {
    res.json(await Gestao.barbeiros(req.idBarbearia));
  } catch (erro) {
    next(erro);
  }
}

async function criarBarbeiro(req, res, next) {
  try {
    const nome = textoObrigatorio(req.body?.nome, 2, 100, 'nome_invalido');
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!EMAIL.test(email) || email.length > 150) throw erroHttp(400, 'email_invalido');
    const password = req.body?.password;
    if (typeof password !== 'string' || password.length < 8) throw erroHttp(400, 'password_fraca');
    if (Buffer.byteLength(password, 'utf8') > 72) throw erroHttp(400, 'password_demasiado_longa');
    const telefone = lerTelefone(req.body?.telefone);
    const especialidade = textoOpcional(req.body?.especialidade, 100, 'especialidade_invalida');
    const foto = await lerFoto(req.body?.foto);
    const passwordHash = await bcrypt.hash(password, 10);

    let id;
    try {
      id = await emTransacao((ligacao) =>
        Gestao.criarBarbeiro(ligacao, req.idBarbearia, { nome, email, passwordHash, telefone, especialidade, foto })
      );
    } catch (erro) {
      if (erro.code === 'ER_DUP_ENTRY') throw erroHttp(409, erro.sqlMessage?.includes('uq_utilizador_telefone') ? 'telefone_em_uso' : 'email_em_uso');
      throw erro;
    }
    await registarAtividade(req, 'barbeiro_criado', `#${id} ${email}`);
    res.status(201).json({ id_barbeiro: id });
  } catch (erro) {
    next(erro);
  }
}

async function atualizarBarbeiro(req, res, next) {
  try {
    const idBarbeiro = idPositivo(req.params.idBarbeiro, 'barbeiro_invalido');
    exigirCampos(req.body, ['nome', 'telefone', 'especialidade', 'ativo']);
    const dados = {
      nome: textoObrigatorio(req.body?.nome, 2, 100, 'nome_invalido'),
      telefone: lerTelefone(req.body?.telefone),
      especialidade: textoOpcional(req.body?.especialidade, 100, 'especialidade_invalida'),
      ativo: lerBooleano(req.body?.ativo),
    };
    if (Object.hasOwn(req.body, 'email')) {
      dados.email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      if (!EMAIL.test(dados.email) || dados.email.length > 150) throw erroHttp(400, 'email_invalido');
    }
    await emTransacao(async (ligacao) => {
      const barbeiro = await Gestao.barbeiroDaBarbearia(ligacao, req.idBarbearia, idBarbeiro);
      if (!barbeiro) throw erroHttp(404, 'barbeiro_inexistente');
      if (barbeiro.ativo && !dados.ativo) {
        const futuras = await Gestao.marcacoesFuturas(ligacao, idBarbeiro);
        if (futuras > 0) {
          const erro = erroHttp(409, 'barbeiro_com_marcacoes');
          erro.detalhes = { marcacoes: futuras };
          throw erro;
        }
      }
      if (Object.hasOwn(req.body, 'foto')) {
        dados.foto = req.body.foto === barbeiro.foto ? barbeiro.foto : await lerFoto(req.body.foto);
      } else dados.foto = barbeiro.foto;
      await Gestao.atualizarBarbeiro(ligacao, barbeiro, dados);
      await registarAtividade(req, 'barbeiro_alterado', `#${idBarbeiro}${dados.ativo ? '' : ' (inativo)'}`, ligacao);
    });
    res.json({ id_barbeiro: idBarbeiro });
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') return next(erroHttp(409, erro.sqlMessage?.includes('uq_utilizador_telefone') ? 'telefone_em_uso' : 'email_em_uso'));
    next(erro);
  }
}

async function listarMarcacoes(req, res, next) {
  try {
    const filtros = {
      de: req.query.de ? lerData(req.query.de) : null,
      ate: req.query.ate ? lerData(req.query.ate) : null,
      idBarbeiro: req.query.barbeiro ? idPositivo(req.query.barbeiro, 'barbeiro_invalido') : null,
      estado: req.query.estado || null,
      pesquisa: typeof req.query.pesquisa === 'string' ? req.query.pesquisa.trim().slice(0, 100) : '',
    };
    if (filtros.estado && !ESTADOS.includes(filtros.estado)) throw erroHttp(400, 'estado_invalido');
    const pagina = lerPagina(req.query.pagina);
    const resultado = await Gestao.marcacoes(req.idBarbearia, filtros, pagina, idiomaDoPedido(req));
    res.json({ ...resposta(resultado.linhas, resultado.total, pagina), receita: resultado.receita });
  } catch (erro) {
    next(erro);
  }
}

async function estatisticas(req, res, next) {
  try {
    res.json(await Gestao.estatisticas(req.idBarbearia, idiomaDoPedido(req)));
  } catch (erro) {
    next(erro);
  }
}

module.exports = {
  obterBarbearia,
  atualizarBarbearia,
  listarServicos,
  criarServico,
  atualizarServico,
  listarBarbeiros,
  criarBarbeiro,
  atualizarBarbeiro,
  listarMarcacoes,
  estatisticas,
};
