const express = require('express');
const PublicoController = require('../controllers/PublicoController');
const DisponibilidadeController = require('../controllers/DisponibilidadeController');

const router = express.Router();

router.get('/barbearias', PublicoController.barbearias);
router.get('/localizacao', PublicoController.localizacao);
router.get('/servicos', PublicoController.servicos);
router.get('/barbeiros', PublicoController.barbeiros);
router.get('/barbeiros/:idBarbeiro/disponibilidade', DisponibilidadeController.horasLivres);

module.exports = router;
