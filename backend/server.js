const app = require('./app');
const PORTA = Number(process.env.API_PORT || 4000);
require('./utils/fotografiasPersistentes').preparar().then(() => {
  app.listen(PORTA, process.env.API_HOST || '0.0.0.0', () => {
    console.log(`API do BarberFlow em http://localhost:${PORTA}/api/saude`);
  });
}).catch(erro => { console.error('Não foi possível iniciar a API:', erro.code || erro.message); process.exitCode = 1; });
