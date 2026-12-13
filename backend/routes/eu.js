const express = require('express');
const MarcacaoController = require('../controllers/MarcacaoController');
const PerfilController = require('../controllers/PerfilController');
const { exigirPerfil, exigirSessao } = require('../middlewares/autenticacao');
const { limitador } = require('../middlewares/limitador');

const router = express.Router();
const limitePassword = limitador({ maximo: 10, janelaMs: 15 * 60 * 1000 });

router.get('/marcacoes', exigirPerfil('cliente'), MarcacaoController.minhas);
router.get('/perfil', exigirSessao, PerfilController.estado);
router.put('/perfil', exigirSessao, PerfilController.atualizar);
router.put('/password', exigirSessao, limitePassword, PerfilController.alterarPassword);

module.exports = router;
