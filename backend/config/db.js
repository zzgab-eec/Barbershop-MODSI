const mysql = require('mysql2/promise');

const HOST = process.env.DB_HOST || 'localhost';
const LIGACAO_LOCAL = ['localhost', '127.0.0.1', '::1'].includes(HOST);

const pool = mysql.createPool({
  host: HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'barberflow',
  connectionLimit: process.env.BARBERFLOW_SERVERLESS === '1' ? 3 : 10,
  maxIdle: 1,
  idleTimeout: 10000,
  connectTimeout: 10000,
  ...(process.env.DB_SSL === "true" ? { ssl: { rejectUnauthorized: true, ...(process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA } : {}) } } : {}),
  dateStrings: true,
  decimalNumbers: true,
  charset: 'utf8mb4_unicode_ci',
  allowPublicKeyRetrieval: LIGACAO_LOCAL,
});

module.exports = pool;
