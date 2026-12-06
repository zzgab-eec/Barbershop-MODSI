const express = require('express');
const AdminController = require('../controllers/AdminController');
const { exigirPerfil } = require('../middlewares/autenticacao');

const router = express.Router();

router.use(exigirPerfil('admin'));
router.get('/resumo', AdminController.resumo);
router.get('/utilizadores', AdminController.listarUtilizadores);
router.put('/utilizadores/:idUtilizador/estado', AdminController.alterarEstadoUtilizador);
router.get('/barbearias', AdminController.listarBarbearias);
router.post('/barbearias', AdminController.criarBarbearia);
router.put('/barbearias/:idBarbearia', AdminController.atualizarBarbearia);
router.get('/atividade', AdminController.listarAtividade);

module.exports = router;
