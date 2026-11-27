const express = require('express');
const router = express.Router();
const actividadesController = require('../controllers/actividadesController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.use(requireAuth);

router.get('/curso/:cursoId', actividadesController.getActividadesByCurso);
router.post('/curso/:cursoId', requireRole('docente'), actividadesController.createActividad);
router.delete('/:id', requireRole('docente'), actividadesController.deleteActividad);

router.post('/:id/entregas', requireRole('estudiante'), upload.single('archivo'), actividadesController.submitEntrega);
router.get('/:id/entregas', requireRole('docente'), actividadesController.getEntregasByActividad);
router.put('/entregas/:entregaId/calificar', requireRole('docente'), actividadesController.calificarEntrega);

module.exports = router;
