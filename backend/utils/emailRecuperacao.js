const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
async function enviar(email, link) {
  const texto = 'Recebemos um pedido para alterar a palavra-passe do BarberFlow.\n\n' + link + '\n\nO link expira em 30 minutos e só pode ser usado uma vez. Se não fizeste este pedido, ignora esta mensagem.';
  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
    const resposta = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [email], subject: 'Recuperar palavra-passe — BarberFlow', text: texto }), signal: AbortSignal.timeout(15000) });
    if (!resposta.ok) throw new Error('email_nao_enviado');
    return;
  }
  if (process.env.NODE_ENV === 'production') throw new Error('email_nao_configurado');
  const pasta = path.join(__dirname, '../outbox');
  await fs.mkdir(pasta, { recursive: true });
  await fs.writeFile(path.join(pasta, Date.now() + '-' + randomUUID() + '.eml'), 'To: ' + email + '\r\nSubject: Recuperar palavra-passe - BarberFlow\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n' + texto, {mode:0o600});
}
module.exports = { enviar };
