const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');

router.get('/perfil', authMiddleware, (req, res) => {
  const user = global.users.find(u => u.id === req.session.userId);

  if (!user) {
    return res.status(444).json({ message: 'Usuario no encontrado' });
  }

  res.json({
    id: user.id,
    email: user.email
  });
});

module.exports = router;