const express = require('express');
const router = express.Router();
const cursosController = require('../controllers/cursosController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

router.use(requireAuth);

router.get('/', cursosController.getCursos);
router.get('/:id', cursosController.getCursoById);
router.post('/', requireRole('docente'), cursosController.createCurso);
router.put('/:id', requireRole('docente'), cursosController.updateCurso);
router.delete('/:id', requireRole('docente'), cursosController.deleteCurso);

module.exports = router;
