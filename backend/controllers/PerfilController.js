const bcrypt = require('bcryptjs');
const Utilizador = require('../models/Utilizador');
const { registarAtividade } = require('../models/Atividade');
const { erroHttp } = require('../middlewares/erros');
const { sessaoPublica, lerPassword, CUSTO_BCRYPT, TELEFONE } = require('./AuthController');

function lerDados(corpo) {
  const nome = typeof corpo?.nome === 'string' ? corpo.nome.trim() : '';
  if (nome.length < 2 || nome.length > 100) throw erroHttp(400, 'nome_invalido');
  let telefone = corpo?.telefone ?? null;
  if (telefone !== null) {
    if (typeof telefone !== 'string') throw erroHttp(400, 'telefone_invalido');
    telefone = telefone.trim() || null;
    if (telefone && !TELEFONE.test(telefone)) throw erroHttp(400, 'telefone_invalido');
  }
  if (!telefone) throw erroHttp(400, 'telefone_obrigatorio');
  if (!['pt', 'en'].includes(corpo?.idioma)) throw erroHttp(400, 'idioma_invalido');
  return { nome, telefone, idioma: corpo.idioma };
}

async function atualizar(req, res, next) {
  try {
    const dados = lerDados(req.body);
    const id = req.utilizador.id_utilizador;
    await Utilizador.atualizarDados(id, dados);
    await registarAtividade(req, 'perfil_alterado', `#${id}`);
    req.utilizador = await Utilizador.sessaoPorId(id);
    res.json(sessaoPublica(req.utilizador));
  } catch (erro) {
    next(erro);
  }
}

async function alterarPassword(req, res, next) {
  try {
    const id = req.utilizador.id_utilizador;
    const nova = lerPassword(req.body?.nova);
    const conta = await Utilizador.credenciais(id);
    if (!conta) throw erroHttp(404, 'utilizador_inexistente');
    if (conta.password_hash) {
      const atual = typeof req.body?.atual === 'string' ? req.body.atual : '';
      if (!(await bcrypt.compare(atual, conta.password_hash))) {
        await registarAtividade(req, 'password_falhada', `#${id}`);
        throw erroHttp(400, 'password_atual_errada');
      }
    }
    await Utilizador.definirPassword(id, await bcrypt.hash(nova, CUSTO_BCRYPT));
    await registarAtividade(req, conta.password_hash ? 'password_alterada' : 'password_definida', `#${id}`);
    res.json({ password_alterada: true });
  } catch (erro) {
    next(erro);
  }
}

async function estado(req, res, next) {
  try {
    const conta = await Utilizador.credenciais(req.utilizador.id_utilizador);
    res.json({ tem_password: Boolean(conta?.password_hash), tem_google: Boolean(conta?.google_id) });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { atualizar, alterarPassword, estado };
