const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const pool = require('./db');

const DURACAO_MS = 7 * 24 * 60 * 60 * 1000;

const SEGREDO = process.env.SESSION_SECRET || '';

if (SEGREDO.length < 32 || SEGREDO.startsWith('muda_isto')) {
  throw new Error('SESSION_SECRET no .env tem de ser um texto aleatório próprio com pelo menos 32 caracteres');
}

const store = new MySQLStore(
  {
    expiration: DURACAO_MS,
    createDatabaseTable: process.env.BARBERFLOW_SERVERLESS !== '1',
    clearExpired: process.env.BARBERFLOW_SERVERLESS !== '1',
    checkExpirationInterval: 15 * 60 * 1000,
  },
  pool
);

const sessao = session({
  name: 'barberflow.sid',
  secret: SEGREDO,
  store,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: DURACAO_MS,
  },
});

module.exports = { sessao, store };
