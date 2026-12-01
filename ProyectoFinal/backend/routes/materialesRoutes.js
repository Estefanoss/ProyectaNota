const express = require('express');
const router = express.Router();
const materialesController = require('../controllers/materialesController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.use(requireAuth);

router.get('/curso/:cursoId', materialesController.getMaterialesByCurso);
router.post('/curso/:cursoId', requireRole('docente'), upload.single('archivo'), materialesController.createMaterial);
router.delete('/:id', requireRole('docente'), materialesController.deleteMaterial);

module.exports = router;
