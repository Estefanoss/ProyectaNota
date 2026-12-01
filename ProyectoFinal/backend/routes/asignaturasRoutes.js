const express = require('express');
const router = express.Router();
const asignaturasController = require('../controllers/asignaturasController');
const { requireAuth } = require('../middleware/authMiddleware');

router.use(requireAuth);

router.get('/catalogo', asignaturasController.getCatalogoSistemas);
router.get('/simulador-aula', asignaturasController.getSimuladorAula);

router.get('/', asignaturasController.getAsignaturas);
router.get('/:id', asignaturasController.getAsignaturaById);
router.post('/', asignaturasController.createAsignatura);
router.put('/:id', asignaturasController.updateAsignatura);
router.delete('/:id', asignaturasController.deleteAsignatura);

module.exports = router;
