// Rotas públicas: não precisam de sessão iniciada.

const express = require('express');
const PublicoController = require('../controllers/PublicoController');

const router = express.Router();

router.get('/servicos', PublicoController.servicos);
router.get('/barbeiros', PublicoController.barbeiros);

module.exports = router;
