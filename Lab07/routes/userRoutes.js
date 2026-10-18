const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');

// Endpoint Protegido GET /api/perfil
router.get('/perfil', authMiddleware, (req, res) => {
  const user = global.users.find(u => u.id === req.session.userId);

  if (!user) {
    return res.status(444).json({ message: 'Usuario no encontrado' });
  }

  // Devolver datos del usuario (sin exporesar la contraseña/hash)
  res.json({
    id: user.id,
    email: user.email
  });
});

module.exports = router;