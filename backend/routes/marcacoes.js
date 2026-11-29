const express = require('express');
const MarcacaoController = require('../controllers/MarcacaoController');

const router = express.Router();

router.post('/:idMarcacao/concluir', MarcacaoController.concluir);
router.post('/:idMarcacao/falta', MarcacaoController.falta);

module.exports = router;
