const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { erroHttp } = require('../middlewares/erros');
async function criar(req, res, next) {
  try {
    const texto = req.body?.imagem;
    if (typeof texto !== 'string' || texto.length > 1400000) throw erroHttp(400, 'foto_invalida');
    const partes = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(texto);
    if (!partes) throw erroHttp(400, 'foto_invalida');
    const bytes = Buffer.from(partes[2], 'base64');
    const tipo = partes[1];
    const valido = tipo === 'jpeg' ? bytes.subarray(0, 3).equals(Buffer.from([255,216,255])) : tipo === 'png' ? bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) : bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP';
    if (!valido || bytes.length > 1048576) throw erroHttp(400, 'foto_invalida');
    const pasta = path.join(__dirname, '../uploads/barbeiros');
    await fs.mkdir(pasta, { recursive: true });
    const nome = randomUUID() + '.' + (tipo === 'jpeg' ? 'jpg' : tipo);
    await fs.writeFile(path.join(pasta, nome), bytes, { flag: 'wx' });
    res.status(201).json({ foto: '/api/fotos/' + nome });
  } catch (erro) { next(erro); }
}
module.exports = { criar };
