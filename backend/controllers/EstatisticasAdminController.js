const pool = require('../config/db');
const { erroHttp, idPositivo } = require('../middlewares/erros');
async function obter(req, res, next) {
  try {
    const ano = Number(req.query.ano || new Date().getFullYear());
    const mes = Number(req.query.mes || new Date().getMonth() + 1);
    if (!Number.isInteger(ano) || ano < 2000 || ano > 2100 || !Number.isInteger(mes) || mes < 1 || mes > 12) throw erroHttp(400, 'pedido_invalido');
    const id = req.query.barbearia ? idPositivo(req.query.barbearia, 'barbearia_invalida') : null;
    const filtro = id ? ' AND hs.id_barbearia = ?' : '';
    const valores = id ? [id] : [];
    const inicioAno = ano + '-01-01'; const fimAno = (ano + 1) + '-01-01';
    const inicio = ano + '-' + String(mes).padStart(2, '0') + '-01';
    const fim = mes === 12 ? fimAno : ano + '-' + String(mes + 1).padStart(2, '0') + '-01';
    const [mensal] = await pool.execute(`SELECT MONTH(m.inicio) AS mes, COUNT(*) AS total, SUM(m.preco) AS receita FROM marcacao m JOIN servico hs ON hs.id_servico=m.id_servico JOIN barbeiro b ON b.id_barbeiro = m.id_barbeiro WHERE m.estado = 'concluida' AND m.inicio >= ? AND m.inicio < ? ${filtro} GROUP BY MONTH(m.inicio)`, [inicioAno, fimAno, ...valores]);
    const [servicos] = await pool.execute(`SELECT s.id_servico, s.nome_pt, s.nome_en, COUNT(*) AS total, SUM(m.preco) AS receita FROM marcacao m JOIN servico hs ON hs.id_servico=m.id_servico JOIN barbeiro b ON b.id_barbeiro = m.id_barbeiro JOIN servico s ON s.id_servico = m.id_servico WHERE m.estado = 'concluida' AND m.inicio >= ? AND m.inicio < ? ${filtro} GROUP BY s.id_servico, s.nome_pt, s.nome_en ORDER BY receita DESC, s.id_servico`, [inicio, fim, ...valores]);
    const [barbeiros] = await pool.execute(`SELECT b.id_barbeiro, u.nome, COUNT(*) AS total, SUM(m.preco) AS receita FROM marcacao m JOIN servico hs ON hs.id_servico=m.id_servico JOIN barbeiro b ON b.id_barbeiro = m.id_barbeiro JOIN utilizador u ON u.id_utilizador = b.id_utilizador WHERE m.estado = 'concluida' AND m.inicio >= ? AND m.inicio < ? ${filtro} GROUP BY b.id_barbeiro, u.nome ORDER BY receita DESC, b.id_barbeiro`, [inicio, fim, ...valores]);
    const normalizar = linhas => linhas.map(l => ({ ...l, total: Number(l.total), receita: Number(l.receita) }));
    const meses = Array.from({length:12}, (_,i) => {const m = mensal.find(l=>Number(l.mes)===i+1);return {mes:i+1,total:Number(m?.total || 0),receita:Number(m?.receita || 0)};});
    const atual = meses[mes-1];
    res.json({ ano, mes, mensal:meses, servicos:normalizar(servicos), barbeiros:normalizar(barbeiros), receita_mes:atual.receita, total_mes:atual.total, media_mes:atual.total ? atual.receita/atual.total : 0, receita_ano:meses.reduce((s,m)=>s+m.receita,0) });
  } catch (erro) { next(erro); }
}
module.exports = { obter };
