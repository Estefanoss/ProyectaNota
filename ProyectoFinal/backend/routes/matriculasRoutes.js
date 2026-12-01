const express = require('express');
const router = express.Router();
const matriculasController = require('../controllers/matriculasController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

router.use(requireAuth);

router.get('/', matriculasController.getMatriculas);
router.post('/', requireRole('docente', 'estudiante'), matriculasController.createMatricula);
router.put('/:id', requireRole('docente', 'estudiante'), matriculasController.updateMatricula);
router.delete('/:id', requireRole('docente'), matriculasController.deleteMatricula);

module.exports = router;
