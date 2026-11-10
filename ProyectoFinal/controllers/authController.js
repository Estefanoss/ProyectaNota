const bcrypt = require('bcryptjs');
const db = require('../db');

// ============================================================================
// 1. REGISTRO DE ESTUDIANTE (POST /api/auth/register)
// Aplica hash asíncrono con bcryptjs (10 salt rounds) y consulta parametrizada
// ============================================================================
exports.register = async (req, res, next) => {
    try {
        let { nombre, email, carrera, password } = req.body;

        nombre = String(nombre || '').trim();
        email = String(email || '').trim().toLowerCase();
        carrera = String(carrera || '').trim();
        password = String(password || '');

        if (!nombre || !email || !carrera || !password) {
            return res.status(400).json({
                status: 'fail',
                message: 'Nombre, correo, carrera y contraseña son obligatorios.'
            });
        }

        if (password.length < 6 || Buffer.byteLength(password, 'utf8') > 72) {
            return res.status(400).json({
                status: 'fail',
                message: 'La contraseña debe tener entre 6 y 72 caracteres.'
            });
        }

        // Verificar si el correo ya existe usando consulta parametrizada ($1)
        const existe = await db.query(
            'SELECT id FROM usuarios WHERE LOWER(email) = LOWER($1)',
            [email]
        );

        if (existe.rows.length > 0) {
            return res.status(409).json({
                status: 'fail',
                message: 'El correo electrónico ya está registrado.'
            });
        }

        // Hashing con salado (10 salt rounds - Lab 07)
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Insertar en PostgreSQL con RETURNING (sin devolver nunca el password_hash)
        const result = await db.query(
            `INSERT INTO usuarios (nombre, email, carrera, password_hash)
             VALUES ($1, $2, $3, $4)
             RETURNING id, nombre, email, carrera, creado_en`,
            [nombre, email, carrera, passwordHash]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Estudiante registrado correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================================
// 2. INICIO DE SESIÓN (POST /api/auth/login)
// Compara el hash con bcrypt.compare() y crea sesión segura con express-session
// ============================================================================
exports.login = async (req, res, next) => {
    try {
        let { email, password } = req.body;
        email = String(email || '').trim().toLowerCase();
        password = String(password || '');

        if (!email || !password) {
            return res.status(400).json({
                status: 'fail',
                message: 'Correo y contraseña son obligatorios.'
            });
        }

        const result = await db.query(
            `SELECT id, nombre, email, carrera, password_hash
             FROM usuarios
             WHERE LOWER(email) = LOWER($1)`,
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                status: 'fail',
                message: 'Credenciales inválidas.'
            });
        }

        const user = result.rows[0];
        const passwordCorrect = await bcrypt.compare(password, user.password_hash);

        if (!passwordCorrect) {
            return res.status(401).json({
                status: 'fail',
                message: 'Credenciales inválidas.'
            });
        }

        // Regenerar el ID de sesión para prevenir Session Fixation (Lab 08)
        req.session.regenerate((err) => {
            if (err) return next(err);

            req.session.userId = user.id;
            req.session.user = {
                id: user.id,
                nombre: user.nombre,
                email: user.email,
                carrera: user.carrera
            };

            req.session.save((saveErr) => {
                if (saveErr) return next(saveErr);
                return res.status(200).json({
                    status: 'success',
                    message: 'Inicio de sesión exitoso.',
                    data: req.session.user
                });
            });
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================================
// 3. PERFIL / SESIÓN ACTUAL (GET /api/perfil y GET /api/auth/me)
// Ruta protegida por requireAuth
// ============================================================================
exports.getProfile = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT id, nombre, email, carrera, creado_en
             FROM usuarios
             WHERE id = $1`,
            [req.session.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: 'fail',
                message: 'Usuario no encontrado.'
            });
        }

        return res.status(200).json({
            status: 'success',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// ============================================================================
// 4. CIERRE DE SESIÓN (POST /api/auth/logout)
// Destruye la sesión en el servidor y limpia la cookie httpOnly
// ============================================================================
exports.logout = (req, res, next) => {
    if (!req.session) {
        return res.status(200).json({
            status: 'success',
            message: 'Sesión cerrada correctamente.'
        });
    }

    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                status: 'fail',
                message: 'No se pudo cerrar la sesión.'
            });
        }
        res.clearCookie('proyectanota.sid', {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/'
        });
        return res.status(200).json({
            status: 'success',
            message: 'Sesión cerrada correctamente.'
        });
    });
};
