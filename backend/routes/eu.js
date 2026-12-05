const express = require('express');
const MarcacaoController = require('../controllers/MarcacaoController');
const { exigirPerfil } = require('../middlewares/autenticacao');

const router = express.Router();

router.get('/marcacoes', exigirPerfil('cliente'), MarcacaoController.minhas);

module.exports = router;
