const pool = require('../config/db');
const { erroHttp, idPositivo } = require('./erros');

async function acessoGestao(req, res, next) {
  try {
    const utilizador = req.utilizador;
    if (!utilizador) throw erroHttp(401, 'nao_autenticado');
    if (!utilizador.telefone) throw erroHttp(403, 'telefone_obrigatorio');
    if (utilizador.perfil === 'gestor') {
      if (!utilizador.id_barbearia) throw erroHttp(403, 'sem_barbearia');
      req.idBarbearia = utilizador.id_barbearia;
      return next();
    }
    if (utilizador.perfil !== 'admin') throw erroHttp(403, 'sem_permissao');
    const pedida = req.query.barbearia ?? process.env.BARBEARIA_ID ?? 1;
    const idBarbearia = idPositivo(String(pedida), 'barbearia_invalida');
    const [linhas] = await pool.execute('SELECT id_barbearia FROM barbearia WHERE id_barbearia = ? AND removido_em IS NULL', [idBarbearia]);
    if (!linhas[0]) throw erroHttp(404, 'barbearia_inexistente');
    req.idBarbearia = idBarbearia;
    next();
  } catch (erro) {
    next(erro);
  }
}

module.exports = { acessoGestao };
