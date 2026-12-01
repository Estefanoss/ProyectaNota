const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { CARRERAS_INGENIERIA_UNSA } = require('../utils/calculadoraNotas');

// 1. REGISTRO (POST /api/auth/register)
// CUI obligatorio de 8 caracteres, carrera de Ingeniería UNSA y rol estudiante o docente
exports.register = async (req, res, next) => {
    try {
        let { nombre, email, carrera, codigo_universitario, rol, password, codigo_docente } = req.body;

        nombre = String(nombre || '').trim();
        email = String(email || '').trim().toLowerCase();
        carrera = String(carrera || '').trim();
        codigo_universitario = String(codigo_universitario || '').trim();
        rol = String(rol || 'estudiante').trim().toLowerCase();
        password = String(password || '');

        if (!nombre || !email || !carrera || !password) {
            return res.status(400).json({
                status: 'fail',
                message: 'Nombre, correo, carrera y contraseña son obligatorios.'
            });
        }

        if (!CARRERAS_INGENIERIA_UNSA.includes(carrera)) {
            return res.status(400).json({
                status: 'fail',
                message: 'Debes seleccionar una carrera válida de Ingeniería de la UNSA.'
            });
        }

        if (!['estudiante', 'docente'].includes(rol)) {
            return res.status(400).json({
                status: 'fail',
                message: 'Tipo de cuenta inválido. Selecciona Estudiante o Profesor.'
            });
        }

        if (rol === 'estudiante') {
            if (!codigo_universitario || codigo_universitario.length !== 8 || /\s/.test(codigo_universitario)) {
                return res.status(400).json({
                    status: 'fail',
                    message: 'El CUI es obligatorio para estudiantes y debe tener exactamente 8 caracteres sin espacios.'
                });
            }
        } else {
            codigo_universitario = null;
            const codigoEsperado = String(process.env.CODIGO_DOCENTE || 'UNSA_DOCENTE_2026').trim();
            const codigoRecibido = String(codigo_docente || '').trim();
            if (!codigoRecibido || codigoRecibido !== codigoEsperado) {
                return res.status(403).json({
                    status: 'fail',
                    message: 'Código de autorización docente inválido. Solicita la clave institucional al administrador.'
                });
            }
        }

        if (password.length < 6 || Buffer.byteLength(password, 'utf8') > 72) {
            return res.status(400).json({
                status: 'fail',
                message: 'La contraseña debe tener entre 6 y 72 caracteres.'
            });
        }

        const existeEmail = await db.query(
            'SELECT id FROM usuarios WHERE LOWER(email) = LOWER($1)',
            [email]
        );
        if (existeEmail.rows.length > 0) {
            return res.status(409).json({
                status: 'fail',
                message: 'El correo electrónico ya está registrado.'
            });
        }

        if (codigo_universitario) {
            const existeCui = await db.query(
                'SELECT id FROM usuarios WHERE LOWER(TRIM(codigo_universitario)) = LOWER($1)',
                [codigo_universitario]
            );
            if (existeCui.rows.length > 0) {
                return res.status(409).json({
                    status: 'fail',
                    message: 'El CUI ingresado ya está registrado.'
                });
            }
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const result = await db.query(
            `INSERT INTO usuarios (codigo_universitario, nombre, email, carrera, rol, password_hash)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, TRIM(codigo_universitario) AS codigo_universitario, nombre, email, carrera, rol, activo, creado_en`,
            [codigo_universitario, nombre, email, carrera, rol, passwordHash]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Cuenta registrada correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// 2. INICIO DE SESIÓN CON SELECCIÓN DE ROL (POST /api/auth/login)
exports.login = async (req, res, next) => {
    try {
        let { email, password, rol } = req.body;
        email = String(email || '').trim().toLowerCase();
        password = String(password || '');
        rol = rol ? String(rol).trim().toLowerCase() : null;

        if (!email || !password) {
            return res.status(400).json({
                status: 'fail',
                message: 'Correo y contraseña son obligatorios.'
            });
        }

        if (rol && !['estudiante', 'docente'].includes(rol)) {
            return res.status(400).json({
                status: 'fail',
                message: 'Selecciona si deseas ingresar como Estudiante o Profesor.'
            });
        }

        const result = await db.query(
            `SELECT id, TRIM(codigo_universitario) AS codigo_universitario, nombre, email, carrera, rol, activo, password_hash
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

        if (!user.activo) {
            return res.status(403).json({
                status: 'fail',
                message: 'Tu cuenta se encuentra desactivada.'
            });
        }

        const passwordCorrect = await bcrypt.compare(password, user.password_hash);
        if (!passwordCorrect) {
            return res.status(401).json({
                status: 'fail',
                message: 'Credenciales inválidas.'
            });
        }

        if (rol && user.rol !== rol) {
            const etiquetaReal = user.rol === 'docente' ? 'Profesor' : 'Estudiante';
            return res.status(403).json({
                status: 'fail',
                message: `Esta cuenta pertenece al perfil de ${etiquetaReal}. Selecciona "${etiquetaReal}" para iniciar sesión.`
            });
        }

        req.session.regenerate((err) => {
            if (err) return next(err);

            req.session.userId = user.id;
            req.session.user = {
                id: user.id,
                codigo_universitario: user.codigo_universitario,
                nombre: user.nombre,
                email: user.email,
                carrera: user.carrera,
                rol: user.rol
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

// 3. PERFIL / SESIÓN ACTUAL (GET /api/auth/me y GET /api/perfil)
exports.getProfile = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT id, TRIM(codigo_universitario) AS codigo_universitario, nombre, email, carrera, rol, activo, creado_en
             FROM usuarios
             WHERE id = $1`,
            [req.session.userId]
        );

        if (result.rows.length === 0 || !result.rows[0].activo) {
            return res.status(401).json({
                status: 'fail',
                message: 'Sesión inválida o usuario inactivo.'
            });
        }

        req.session.user = {
            id: result.rows[0].id,
            codigo_universitario: result.rows[0].codigo_universitario,
            nombre: result.rows[0].nombre,
            email: result.rows[0].email,
            carrera: result.rows[0].carrera,
            rol: result.rows[0].rol
        };

        return res.status(200).json({
            status: 'success',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// 4. CAMBIAR CONTRASEÑA (PUT /api/auth/password)
exports.changePassword = async (req, res, next) => {
    try {
        const { actual, nueva } = req.body;
        if (!actual || !nueva || String(nueva).length < 6) {
            return res.status(400).json({
                status: 'fail',
                message: 'Ingresa tu contraseña actual y una nueva de al menos 6 caracteres.'
            });
        }

        const userRes = await db.query('SELECT password_hash FROM usuarios WHERE id = $1', [req.session.userId]);
        if (userRes.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Usuario no encontrado.' });
        }

        const ok = await bcrypt.compare(String(actual), userRes.rows[0].password_hash);
        if (!ok) {
            return res.status(400).json({ status: 'fail', message: 'La contraseña actual no es correcta.' });
        }

        const nuevoHash = await bcrypt.hash(String(nueva), 10);
        await db.query('UPDATE usuarios SET password_hash = $1 WHERE id = $2', [nuevoHash, req.session.userId]);

        return res.status(200).json({
            status: 'success',
            message: 'Contraseña actualizada correctamente.'
        });
    } catch (error) {
        next(error);
    }
};

// 5. CIERRE DE SESIÓN (POST /api/auth/logout)
exports.logout = (req, res) => {
    if (!req.session) {
        return res.status(200).json({ status: 'success', message: 'Sesión cerrada.' });
    }

    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                status: 'fail',
                message: 'No se pudo cerrar la sesión.'
            });
        }
        res.clearCookie('aulavirtual.sid', {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.COOKIE_SECURE === 'true',
            path: '/'
        });
        return res.status(200).json({
            status: 'success',
            message: 'Sesión cerrada correctamente.'
        });
    });
};
