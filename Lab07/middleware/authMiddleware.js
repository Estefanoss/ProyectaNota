// Middleware para proteger rutas privadas
const authMiddleware = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next(); // Usuario autenticado
  } else {
    return res.status(401).json({ status: 'fail', message: 'Acceso no autorizado' });
  }
};

module.exports = authMiddleware;