const express = require('express');
const router = express.Router();
const calificacionesController = require('../controllers/calificacionesController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

router.use(requireAuth);

router.get('/mis-notas', calificacionesController.getMisCalificaciones);
router.get('/curso/:cursoId', calificacionesController.getCalificacionesByCurso);
router.put('/matricula/:matriculaId', requireRole('docente'), calificacionesController.upsertCalificacion);
router.post('/curso/:cursoId/sincronizar', requireRole('docente'), calificacionesController.sincronizarComponenteDesdeActividades);

module.exports = router;
