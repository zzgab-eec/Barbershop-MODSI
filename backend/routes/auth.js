const express = require('express');
const AuthController = require('../controllers/AuthController');
const { exigirSessao } = require('../middlewares/autenticacao');
const { limitador, porEmail } = require('../middlewares/limitador');

const router = express.Router();
const QUINZE_MINUTOS = 15 * 60 * 1000;
const limitePorIp = limitador({ maximo: 20, janelaMs: QUINZE_MINUTOS });
const limitePorEmail = limitador({ maximo: 10, janelaMs: QUINZE_MINUTOS, chave: porEmail });

const Recuperacao = require('../controllers/RecuperacaoController');
const limiteRecuperacao = limitador({ maximo: 8, janelaMs: QUINZE_MINUTOS });
router.post('/recuperar-password', limiteRecuperacao, Recuperacao.pedir);
router.post('/repor-password', limiteRecuperacao, Recuperacao.repor);
router.post('/registo', limitePorIp, AuthController.registo);
router.post('/login', limitePorIp, limitePorEmail, AuthController.login);
router.post('/google', limitePorIp, AuthController.google);
router.post('/sair', AuthController.sair);
router.get('/eu', exigirSessao, AuthController.eu);

module.exports = router;
