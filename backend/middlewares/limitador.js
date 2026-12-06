const { erroHttp } = require('./erros');

function porIp(req) {
  return `ip|${req.ip}|${req.baseUrl}${req.path}`;
}

function limitador({ maximo, janelaMs, chave = porIp }) {
  const falhas = new Map();

  return (req, res, next) => {
    const agora = Date.now();
    if (falhas.size > 5000) {
      for (const [k, registo] of falhas) if (registo.fim <= agora) falhas.delete(k);
    }
    const k = chave(req);
    if (!k) return next();
    const registo = falhas.get(k);
    if (registo && registo.fim > agora && registo.total >= maximo) {
      const segundos = Math.ceil((registo.fim - agora) / 1000);
      res.set('Retry-After', String(segundos));
      const erro = erroHttp(429, 'demasiadas_tentativas');
      erro.tentarDaquiA = segundos;
      return next(erro);
    }

    res.on('finish', () => {
      if (res.statusCode < 400 || res.statusCode === 429) return;
      const atual = falhas.get(k);
      if (!atual || atual.fim <= Date.now()) {
        falhas.set(k, { total: 1, fim: Date.now() + janelaMs });
      } else {
        atual.total += 1;
      }
    });
    next();
  };
}

function porEmail(req) {
  const email = req.body?.email;
  return typeof email === 'string' && email.trim() ? `email|${email.trim().toLowerCase().slice(0, 150)}|${req.ip}` : null;
}

module.exports = { limitador, porEmail };
