const pool = require('../config/db');
async function obter(idBarbearia) {
  const [[barbearia]] = await pool.execute('SELECT nome, morada, telefone FROM barbearia WHERE id_barbearia = ? AND ativa = TRUE', [idBarbearia]);
  if (!barbearia) return null;
  const [horarios] = await pool.execute(`SELECT b.id_barbeiro, u.nome, h.dia_semana, TIME_FORMAT(h.hora_inicio, '%H:%i') AS inicio, TIME_FORMAT(h.hora_fim, '%H:%i') AS fim
    FROM barbeiro b JOIN utilizador u ON u.id_utilizador = b.id_utilizador
    LEFT JOIN horario_barbeiro h ON h.id_barbeiro = b.id_barbeiro
    WHERE b.id_barbearia = ? AND b.ativo = TRUE AND u.ativo = TRUE
    ORDER BY u.nome, h.dia_semana, h.hora_inicio`, [idBarbearia]);
  const equipa = new Map();
  for (const h of horarios) {
    if (!equipa.has(h.id_barbeiro)) equipa.set(h.id_barbeiro, { id_barbeiro: h.id_barbeiro, nome: h.nome, horarios: [] });
    if (h.dia_semana) equipa.get(h.id_barbeiro).horarios.push({ dia: h.dia_semana, inicio: h.inicio, fim: h.fim });
  }
  return { ...barbearia, barbeiros: [...equipa.values()] };
}
module.exports = { obter };
