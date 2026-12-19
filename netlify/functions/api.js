process.env.BARBERFLOW_SERVERLESS = '1';
process.env.FOTOS_NA_BASE = 'true';
const serverless = require('../../backend/node_modules/serverless-http');
const app = require('../../backend/app');
const handler = serverless(app, { binary: ['image/*'] });
exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  const prefixo = '/.netlify/functions/api';
  if (event.path === prefixo || event.path?.startsWith(prefixo + '/')) {
    event = { ...event, path: '/api' + event.path.slice(prefixo.length) };
  }
  return handler(event, context);
};
