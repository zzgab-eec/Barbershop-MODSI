const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID, createHash } = require('node:crypto');
function verificarConfiguracao() {
  const modo = process.env.EMAIL_TRANSPORT || (process.env.RESEND_API_KEY ? 'resend' : 'file');
  if (modo === 'resend') {
    if (!process.env.RESEND_API_KEY?.trim() || !process.env.EMAIL_FROM?.trim()) throw new Error('email_nao_configurado');
  } else if (modo !== 'file' || process.env.NODE_ENV === 'production') throw new Error('email_nao_configurado');
  return modo;
}
const escapar = valor => valor.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function enviar(email, link) {
  const modo = verificarConfiguracao();
  const texto = 'Recebemos um pedido para alterar a palavra-passe do BarberFlow.\n\n' + link + '\n\nO link expira em 30 minutos e só pode ser usado uma vez. Se não fizeste este pedido, ignora esta mensagem.';
  if (modo === 'resend') {
    try {
      const resposta = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY.trim(), 'Content-Type': 'application/json', 'Idempotency-Key': 'recuperacao-' + createHash('sha256').update(link).digest('hex') },
        body: JSON.stringify({ from: process.env.EMAIL_FROM.trim(), to: [email], subject: 'Recuperar palavra-passe — BarberFlow', text: texto,
          html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px;background:#111312;color:#f7f0e5"><h1 style="color:#d2a957">BarberFlow</h1><h2>Recuperar palavra-passe</h2><p>Recebemos um pedido para alterar a tua palavra-passe.</p><p style="margin:32px 0"><a href="${escapar(link)}" style="background:#d2a957;color:#12100b;padding:14px 22px;border-radius:8px;text-decoration:none;font-weight:bold">Definir nova palavra-passe</a></p><p>Este link é válido por 30 minutos e só pode ser utilizado uma vez.</p><p>Se não fizeste este pedido, ignora esta mensagem. A tua palavra-passe permanece igual.</p></div>` }),
        signal: AbortSignal.timeout(15000),
      });
      if (!resposta.ok || !(await resposta.json()).id) throw new Error('email_nao_enviado');
    } catch { throw new Error('email_nao_enviado'); }
    return;
  }
  if (process.env.NODE_ENV === 'production') throw new Error('email_nao_configurado');
  const pasta = path.join(__dirname, '../outbox');
  await fs.mkdir(pasta, { recursive: true });
  await fs.writeFile(path.join(pasta, Date.now() + '-' + randomUUID() + '.eml'), 'To: ' + email + '\r\nSubject: Recuperar palavra-passe - BarberFlow\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n' + texto, {mode:0o600});
}
module.exports = { enviar, verificarConfiguracao };
