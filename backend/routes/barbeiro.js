const express = require('express');
const AgendaController = require('../controllers/AgendaController');
const ClienteController = require('../controllers/ClienteController');
const DisponibilidadeController = require('../controllers/DisponibilidadeController');
const HorarioController = require('../controllers/HorarioController');
const { acessoBarbeiro } = require('../middlewares/acesso');

const router = express.Router();

router.get('/:idBarbeiro/diario', acessoBarbeiro, require('../controllers/DiarioController').listar);
router.put('/:idBarbeiro/diario/:idMarcacao', acessoBarbeiro, require('../controllers/DiarioController').guardar);
router.get('/:idBarbeiro/agenda', acessoBarbeiro, AgendaController.dia);
router.get('/:idBarbeiro/clientes', acessoBarbeiro, ClienteController.lista);
router.get('/:idBarbeiro/clientes/:idCliente', acessoBarbeiro, ClienteController.ficha);
router.put('/:idBarbeiro/clientes/:idCliente/duracoes/:idServico', acessoBarbeiro, ClienteController.definirDuracao);
router.get('/:idBarbeiro/ausencias', acessoBarbeiro, DisponibilidadeController.listarAusencias);
router.post('/:idBarbeiro/ausencias', acessoBarbeiro, DisponibilidadeController.criarAusencia);
router.delete('/:idBarbeiro/ausencias/:idAusencia', acessoBarbeiro, DisponibilidadeController.apagarAusencia);

router.get('/:idBarbeiro/horario', acessoBarbeiro, HorarioController.obter);
router.put('/:idBarbeiro/horario', acessoBarbeiro, HorarioController.guardar);

module.exports = router;
