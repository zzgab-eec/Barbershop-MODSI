const express = require('express');
const MarcacaoController = require('../controllers/MarcacaoController');
const { exigirPerfil } = require('../middlewares/autenticacao');

const router = express.Router();
const cliente = exigirPerfil('cliente');
const equipa = exigirPerfil('barbeiro', 'gestor', 'admin');

router.post('/', cliente, MarcacaoController.criar);
router.put('/:idMarcacao', cliente, MarcacaoController.reagendar);
router.post('/:idMarcacao/cancelar', cliente, MarcacaoController.cancelar);
router.post('/:idMarcacao/avaliar', cliente, MarcacaoController.avaliar);
router.post('/:idMarcacao/concluir', equipa, MarcacaoController.concluir);
router.post('/:idMarcacao/falta', equipa, MarcacaoController.falta);

module.exports = router;
