const express = require('express');
const AgendaController = require('../controllers/AgendaController');
const ClienteController = require('../controllers/ClienteController');

const router = express.Router();

router.get('/:idBarbeiro/agenda', AgendaController.dia);
router.get('/:idBarbeiro/clientes', ClienteController.lista);
router.get('/:idBarbeiro/clientes/:idCliente', ClienteController.ficha);
router.put('/:idBarbeiro/clientes/:idCliente/duracoes/:idServico', ClienteController.definirDuracao);

module.exports = router;
