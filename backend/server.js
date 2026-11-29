const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const helmet = require('helmet');
const pool = require('./config/db');
const rotasPublicas = require('./routes/publico');
const rotasBarbeiro = require('./routes/barbeiro');
const rotasMarcacoes = require('./routes/marcacoes');
const { rotaInexistente, tratarErro } = require('./middlewares/erros');

const app = express();

app.use(helmet());
app.use(express.json({ limit: '100kb' }));

app.get('/api/saude', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ api: 'ok', base_de_dados: 'ok' });
  } catch (erro) {
    res.status(503).json({ api: 'ok', base_de_dados: 'sem_ligacao', detalhe: erro.code });
  }
});

app.use('/api', rotasPublicas);
app.use('/api/barbeiros', rotasBarbeiro);
app.use('/api/marcacoes', rotasMarcacoes);

app.use(rotaInexistente);
app.use(tratarErro);

const PORTA = Number(process.env.API_PORT || 4000);
app.listen(PORTA, () => {
  console.log(`API do BarberFlow em http://localhost:${PORTA}/api/saude`);
});
