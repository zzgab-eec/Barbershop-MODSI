const pool = require('../config/db');

function cortar(texto, maximo) {
  if (texto === undefined || texto === null) return null;
  const limpo = String(texto);
  return limpo.length > maximo ? limpo.slice(0, maximo) : limpo;
}

async function registarAtividade(req, acao, detalhe = null, ligacao = pool) {
  try {
    await ligacao.execute(
      'INSERT INTO log_atividade (id_utilizador, acao, detalhe, ip) VALUES (?, ?, ?, ?)',
      [req?.utilizador?.id_utilizador ?? null, cortar(acao, 50), cortar(detalhe, 255), cortar(req?.ip, 45)]
    );
  } catch (erro) {
    console.error(`[${new Date().toISOString()}] falha ao registar atividade "${acao}"`, erro.message);
  }
}

module.exports = { registarAtividade };
