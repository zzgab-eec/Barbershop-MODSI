// Ligação ao MySQL: um "pool" de ligações reutilizáveis (mysql2/promise).
// Os modelos importam este pool e usam pool.execute(sql, [valores]),
// que envia queries parametrizadas (prepared statements) e impede SQL injection.

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'barberflow',
  connectionLimit: 10,
  // as datas chegam como texto 'AAAA-MM-DD HH:MM:SS', sem conversões de fuso horário
  dateStrings: true,
  // DECIMAL (preços) chega como número e não como texto
  decimalNumbers: true,
  charset: 'utf8mb4_unicode_ci',
});

module.exports = pool;
