const pool = require('../config/db');
const { erroHttp, idPositivo } = require('../middlewares/erros');
const { textoOpcional } = require('../utils/validar');
async function listar(req, res, next) {
  try {
    const [linhas] = await pool.execute(`SELECT m.id_marcacao, DATE_FORMAT(m.inicio, '%Y-%m-%d %H:%i') AS inicio, u.nome AS cliente, m.id_cliente, s.nome_pt, s.nome_en, d.descricao, d.produtos_usados, d.observacoes FROM marcacao m JOIN utilizador u ON u.id_utilizador = m.id_cliente JOIN servico s ON s.id_servico = m.id_servico LEFT JOIN diario_atendimento d ON d.id_marcacao = m.id_marcacao WHERE m.id_barbeiro = ? AND m.estado = 'concluida' ORDER BY m.inicio DESC, m.id_marcacao DESC LIMIT 100`, [req.barbeiro.id_barbeiro]);
    res.json(linhas);
  } catch (erro) { next(erro); }
}
async function guardar(req, res, next) {
  let ligacao;
  try {
    const id = idPositivo(req.params.idMarcacao, 'marcacao_invalida');
    const descricao = textoOpcional(req.body?.descricao, 500, 'diario_descricao_invalida');
    if (!descricao) throw erroHttp(400, 'diario_sem_descricao');
    const produtos = textoOpcional(req.body?.produtos_usados, 255, 'diario_produtos_invalidos');
    const observacoes = textoOpcional(req.body?.observacoes, 500, 'diario_observacoes_invalidas');
    ligacao = await pool.getConnection(); await ligacao.beginTransaction();
    const [[m]] = await ligacao.execute("SELECT id_marcacao FROM marcacao WHERE id_marcacao = ? AND id_barbeiro = ? AND estado = 'concluida' FOR UPDATE", [id, req.barbeiro.id_barbeiro]);
    if (!m) throw erroHttp(404, 'marcacao_inexistente');
    await ligacao.execute('INSERT INTO diario_atendimento(id_marcacao, descricao, produtos_usados, observacoes) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE descricao = ?, produtos_usados = ?, observacoes = ?', [id, descricao, produtos, observacoes, descricao, produtos, observacoes]);
    await require('../models/Atividade').registarAtividade(req, 'diario_alterado', '#' + id, ligacao);
    await ligacao.commit(); res.json({ id_marcacao: id });
  } catch (erro) { if (ligacao) await ligacao.rollback(); next(erro); } finally { ligacao?.release(); }
}
module.exports = { listar, guardar };
