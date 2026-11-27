const express = require('express');
const AgendaController = require('../controllers/AgendaController');

const router = express.Router();

router.get('/:idBarbeiro/agenda', AgendaController.dia);

module.exports = router;
