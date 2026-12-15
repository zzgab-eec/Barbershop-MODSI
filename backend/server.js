const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const helmet = require('helmet');
const pool = require('./config/db');
const { sessao } = require('./config/sessao');
const { carregarUtilizador } = require('./middlewares/autenticacao');
const { verificarOrigem } = require('./middlewares/origem');
const rotasPublicas = require('./routes/publico');
const rotasAuth = require('./routes/auth');
const rotasEu = require('./routes/eu');
const rotasBarbeiro = require('./routes/barbeiro');
const rotasMarcacoes = require('./routes/marcacoes');
const rotasGestao = require('./routes/gestao');
const rotasAdmin = require('./routes/admin');
const { rotaInexistente, tratarErro } = require('./middlewares/erros');

const app = express();

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

app.set('trust proxy', (endereco, salto) => salto === 0 && LOOPBACK.has(endereco));
app.use(helmet());
app.use(verificarOrigem);
app.use(express.json({ limit: '2mb' }));
app.use('/api/fotos', express.static(path.join(__dirname, 'uploads/barbeiros'), { dotfiles: 'deny', fallthrough: false }));
app.use(sessao);
app.use(carregarUtilizador);

app.get('/api/saude', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ api: 'ok', base_de_dados: 'ok' });
  } catch (erro) {
    res.status(503).json({ api: 'ok', base_de_dados: 'sem_ligacao', detalhe: erro.code });
  }
});

app.use('/api', rotasPublicas);
app.use('/api/auth', rotasAuth);
app.use('/api/eu', rotasEu);
app.use('/api/barbeiros', rotasBarbeiro);
app.use('/api/marcacoes', rotasMarcacoes);
app.use('/api/gestao', rotasGestao);
app.use('/api/admin', rotasAdmin);

app.use(rotaInexistente);
app.use(tratarErro);

const PORTA = Number(process.env.API_PORT || 4000);
app.listen(PORTA, () => {
  console.log(`API do BarberFlow em http://localhost:${PORTA}/api/saude`);
});
