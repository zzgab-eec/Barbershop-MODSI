const express = require('express');
const GestaoController = require('../controllers/GestaoController');
const { acessoGestao } = require('../middlewares/gestao');

const router = express.Router();

router.use(acessoGestao);
router.post('/barbeiros/foto', require('../controllers/FotoController').criar);
router.get('/barbearia', GestaoController.obterBarbearia);
router.put('/barbearia', GestaoController.atualizarBarbearia);
router.get('/estatisticas', GestaoController.estatisticas);
router.get('/marcacoes', GestaoController.listarMarcacoes);
router.post('/servicos/foto', require('../controllers/FotoController').criar);
router.get('/servicos', GestaoController.listarServicos);
router.post('/servicos', GestaoController.criarServico);
router.put('/servicos/:idServico', GestaoController.atualizarServico);
router.get('/barbeiros', GestaoController.listarBarbeiros);
router.post('/barbeiros', GestaoController.criarBarbeiro);
router.put('/barbeiros/:idBarbeiro', GestaoController.atualizarBarbeiro);

module.exports = router;
