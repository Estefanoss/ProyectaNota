function requireAuth(req, res, next) {
    if (req.session && req.session.userId && req.session.user) {
        return next();
    }

    if (req.originalUrl && req.originalUrl.startsWith('/api/')) {
        return res.status(401).json({
            status: 'fail',
            message: 'Acceso no autorizado. Debe iniciar sesión para acceder a este recurso.'
        });
    }

    return res.redirect('/');
}

function requireRole(...rolesPermitidos) {
    return (req, res, next) => {
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                status: 'fail',
                message: 'Sesión no válida o expirada.'
            });
        }

        const rolUsuario = req.session.user.rol;
        if (!rolesPermitidos.includes(rolUsuario)) {
            return res.status(403).json({
                status: 'fail',
                message: `Permiso denegado. Esta acción requiere rol de ${rolesPermitidos.join(' o ')}.`
            });
        }

        return next();
    };
}

module.exports = {
    requireAuth,
    requireRole
};
