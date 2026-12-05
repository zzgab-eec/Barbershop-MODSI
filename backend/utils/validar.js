const { erroHttp } = require('../middlewares/erros');

const DATA = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATA_HORA = /^(\d{4})-(\d{2})-(\d{2})[T ]([01]\d|2[0-3]):([0-5]\d)$/;

function dataValida(ano, mes, dia) {
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

function lerData(valor, codigo = 'data_invalida') {
  const m = DATA.exec(typeof valor === 'string' ? valor : '');
  if (!m || !dataValida(Number(m[1]), Number(m[2]), Number(m[3]))) throw erroHttp(400, codigo);
  return valor;
}

function lerDataHora(valor, codigo = 'data_hora_invalida') {
  const m = DATA_HORA.exec(typeof valor === 'string' ? valor.trim() : '');
  if (!m || !dataValida(Number(m[1]), Number(m[2]), Number(m[3]))) throw erroHttp(400, codigo);
  return { sql: `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:00`, data: `${m[1]}-${m[2]}-${m[3]}`, minuto: Number(m[5]) };
}

function somarDias(iso, dias) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  const d = new Date(Date.UTC(ano, mes - 1, dia + dias));
  return d.toISOString().slice(0, 10);
}

function segundaFeira(iso) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  const diaSemana = new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
  return somarDias(iso, diaSemana === 0 ? -6 : 1 - diaSemana);
}

function hojeISO() {
  const agora = new Date();
  const local = new Date(agora.getTime() - agora.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function textoOpcional(valor, maximo, codigo) {
  if (valor === undefined || valor === null) return null;
  if (typeof valor !== 'string') throw erroHttp(400, codigo);
  const limpo = valor.trim();
  if (limpo.length > maximo) throw erroHttp(400, codigo);
  return limpo || null;
}

function idiomaDoPedido(req) {
  return req.query.lang === 'en' ? 'en' : 'pt';
}

module.exports = { lerData, lerDataHora, somarDias, segundaFeira, hojeISO, textoOpcional, idiomaDoPedido };
