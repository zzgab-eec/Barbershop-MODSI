const Barbeiro = require('../models/Barbeiro');
const { erroHttp, idPositivo } = require('./erros');

function podeGerirBarbeiro(utilizador, barbeiro) {
  if (!utilizador || !barbeiro) return false;
  if (utilizador.perfil === 'admin') return true;
  if (utilizador.perfil === 'barbeiro') return utilizador.id_barbeiro === barbeiro.id_barbeiro;
  if (utilizador.perfil === 'gestor') return barbeiro.id_gestor === utilizador.id_utilizador;
  return false;
}

async function acessoBarbeiro(req, res, next) {
  try {
    if (!req.utilizador) throw erroHttp(401, 'nao_autenticado');
    if (!req.utilizador.telefone) throw erroHttp(403, 'telefone_obrigatorio');
    const idBarbeiro = idPositivo(req.params.idBarbeiro, 'barbeiro_invalido');
    if (!['barbeiro', 'gestor', 'admin'].includes(req.utilizador.perfil)) throw erroHttp(403, 'sem_permissao');
    if (req.utilizador.perfil === 'barbeiro' && !req.utilizador.id_barbeiro) throw erroHttp(403, 'barbeiro_desativado');
    const barbeiro = await Barbeiro.dadosAcesso(idBarbeiro);
    if (!barbeiro) throw erroHttp(404, 'barbeiro_inexistente');
    if (!podeGerirBarbeiro(req.utilizador, barbeiro)) throw erroHttp(403, 'sem_permissao');
    req.barbeiro = barbeiro;
    next();
  } catch (erro) {
    next(erro);
  }
}

module.exports = { podeGerirBarbeiro, acessoBarbeiro };
