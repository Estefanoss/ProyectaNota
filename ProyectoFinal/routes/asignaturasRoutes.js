const express = require('express');
const router = express.Router();
const asignaturasController = require('../controllers/asignaturasController');
const { requireAuth } = require('../middleware/authMiddleware');

// Todas las rutas del CRUD de asignaturas están protegidas por el middleware de sesión
router.use(requireAuth);

// Nuevo endpoint para cargar la malla de Ingeniería de Sistemas con sus pesos preconfigurados
router.get('/catalogo', asignaturasController.getCatalogoSistemas);

router.get('/', asignaturasController.getAsignaturas);
router.get('/:id', asignaturasController.getAsignaturaById);
router.post('/', asignaturasController.createAsignatura);
router.put('/:id', asignaturasController.updateAsignatura);
router.delete('/:id', asignaturasController.deleteAsignatura);

module.exports = router;
