// Ponto de entrada da API do BarberFlow.
// Arranca o Express, aplica a segurança base e monta as rotas em /api.

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const helmet = require('helmet');
const pool = require('./config/db');
const rotasPublicas = require('./routes/publico');
const { rotaInexistente, tratarErro } = require('./middlewares/erros');

const app = express();

app.use(helmet());                       // cabeçalhos HTTP de segurança
app.use(express.json({ limit: '100kb' })); // corpo dos pedidos em JSON

// Verificação rápida: a API está viva e consegue falar com o MySQL?
app.get('/api/saude', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ api: 'ok', base_de_dados: 'ok' });
  } catch (erro) {
    res.status(503).json({ api: 'ok', base_de_dados: 'sem_ligacao', detalhe: erro.code });
  }
});

app.use('/api', rotasPublicas);

app.use(rotaInexistente);
app.use(tratarErro);

const PORTA = Number(process.env.API_PORT || 4000);
app.listen(PORTA, () => {
  console.log(`API do BarberFlow em http://localhost:${PORTA}/api/saude`);
});
