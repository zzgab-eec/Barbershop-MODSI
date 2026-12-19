const express = require('express');
const AdminController = require('../controllers/AdminController');
const { exigirPerfil } = require('../middlewares/autenticacao');

const router = express.Router();

router.use(exigirPerfil('admin'));
router.get('/estatisticas', require('../controllers/EstatisticasAdminController').obter);
router.post('/barbeiros/:idBarbeiro/transferir', require('../controllers/TransferirBarbeiroController').transferir);
router.delete('/barbearias/:idBarbearia', require('../controllers/RemoverController').barbearia);
router.delete('/barbeiros/:idBarbeiro', require('../controllers/RemoverController').barbeiro);
router.get('/resumo', AdminController.resumo);
router.get('/utilizadores', AdminController.listarUtilizadores);
router.put('/utilizadores/:idUtilizador/estado', AdminController.alterarEstadoUtilizador);
router.put('/utilizadores/:idUtilizador/perfil', AdminController.alterarPerfilUtilizador);
router.post('/barbearias/:idBarbearia/importar-servicos', require('../controllers/ImportarServicosController').importar);
router.get('/barbearias', AdminController.listarBarbearias);
router.post('/barbearias', AdminController.criarBarbearia);
router.put('/barbearias/:idBarbearia', AdminController.atualizarBarbearia);
router.get('/atividade', AdminController.listarAtividade);

module.exports = router;
