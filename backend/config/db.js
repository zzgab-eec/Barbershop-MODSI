const mysql = require('mysql2/promise');

const HOST = process.env.DB_HOST || 'localhost';
const LIGACAO_LOCAL = ['localhost', '127.0.0.1', '::1'].includes(HOST);

const pool = mysql.createPool({
  host: HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'barberflow',
  connectionLimit: 10,
  dateStrings: true,
  decimalNumbers: true,
  charset: 'utf8mb4_unicode_ci',
  allowPublicKeyRetrieval: LIGACAO_LOCAL,
});

module.exports = pool;
