// ============================================================================
// MIDDLEWARE DE AUTORIZACIÓN (Guía Lab 07 y Lab 08)
// Verifica si existe una sesión activa (req.session.userId) antes de permitir
// el acceso a rutas protegidas de la API o vistas privadas.
// ============================================================================

function requireAuth(req, res, next) {
    if (req.session && req.session.userId) {
        return next();
    }
    return res.status(401).json({
        status: 'fail',
        message: 'Acceso no autorizado. Debe iniciar sesión para acceder a este recurso.'
    });
}

module.exports = { requireAuth };
