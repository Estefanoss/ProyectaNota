const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { CARRERAS_INGENIERIA_UNSA } = require('../utils/calculadoraNotas');

// Listar usuarios (Solo Profesor/Docente)
exports.getUsuarios = async (req, res, next) => {
    try {
        const rol = req.query.rol ? String(req.query.rol).trim() : null;
        const q = req.query.q ? `%${String(req.query.q).trim().toLowerCase()}%` : null;

        const condiciones = [];
        const params = [];

        if (rol && ['docente', 'estudiante'].includes(rol)) {
            params.push(rol);
            condiciones.push(`rol = $${params.length}`);
        }
        if (q) {
            params.push(q);
            condiciones.push(`(LOWER(nombre) LIKE $${params.length} OR LOWER(email) LIKE $${params.length} OR LOWER(COALESCE(TRIM(codigo_universitario), '')) LIKE $${params.length})`);
        }

        const whereClause = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
        const result = await db.query(
            `SELECT id, TRIM(codigo_universitario) AS codigo_universitario, nombre, email, carrera, rol, activo, creado_en
             FROM usuarios
             ${whereClause}
             ORDER BY rol ASC, nombre ASC`,
            params
        );

        return res.status(200).json({
            status: 'success',
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
};

// Crear usuario (Estudiante o Profesor) - Solo Profesor
exports.createUsuario = async (req, res, next) => {
    try {
        let { codigo_universitario, nombre, email, carrera, rol, password } = req.body;

        codigo_universitario = String(codigo_universitario || '').trim();
        nombre = String(nombre || '').trim();
        email = String(email || '').trim().toLowerCase();
        carrera = String(carrera || 'Ingeniería de Sistemas').trim();
        rol = String(rol || 'estudiante').trim().toLowerCase();
        password = String(password || '123456');

        if (rol === 'estudiante') {
            if (!codigo_universitario || codigo_universitario.length !== 8 || /\s/.test(codigo_universitario)) {
                return res.status(400).json({ status: 'fail', message: 'El CUI es obligatorio para estudiantes y debe tener exactamente 8 caracteres.' });
            }
        } else {
            codigo_universitario = null;
        }
        if (!nombre || !email) {
            return res.status(400).json({ status: 'fail', message: 'Nombre y correo son obligatorios.' });
        }
        if (!CARRERAS_INGENIERIA_UNSA.includes(carrera)) {
            return res.status(400).json({ status: 'fail', message: 'Selecciona una carrera válida de Ingeniería de la UNSA.' });
        }
        if (!['docente', 'estudiante'].includes(rol)) {
            return res.status(400).json({ status: 'fail', message: 'Rol inválido. Usa docente o estudiante.' });
        }
        if (password.length < 6) {
            return res.status(400).json({ status: 'fail', message: 'La contraseña debe tener al menos 6 caracteres.' });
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
            message: 'Usuario creado correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// Actualizar usuario - Solo Profesor
exports.updateUsuario = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID de usuario inválido.' });
        }

        let { codigo_universitario, nombre, email, carrera, rol, activo, password } = req.body;
        codigo_universitario = String(codigo_universitario || '').trim();
        nombre = String(nombre || '').trim();
        email = String(email || '').trim().toLowerCase();
        carrera = String(carrera || 'Ingeniería de Sistemas').trim();
        rol = String(rol || 'estudiante').trim().toLowerCase();
        activo = activo === undefined ? true : Boolean(activo);

        if (rol === 'estudiante') {
            if (!codigo_universitario || codigo_universitario.length !== 8 || /\s/.test(codigo_universitario)) {
                return res.status(400).json({ status: 'fail', message: 'El CUI es obligatorio para estudiantes y debe tener exactamente 8 caracteres.' });
            }
        } else {
            codigo_universitario = null;
        }
        if (!nombre || !email) {
            return res.status(400).json({ status: 'fail', message: 'Nombre y correo son obligatorios.' });
        }
        if (!CARRERAS_INGENIERIA_UNSA.includes(carrera)) {
            return res.status(400).json({ status: 'fail', message: 'Selecciona una carrera válida de Ingeniería de la UNSA.' });
        }
        if (!['docente', 'estudiante'].includes(rol)) {
            return res.status(400).json({ status: 'fail', message: 'Rol inválido.' });
        }
        if (id === req.session.userId && (!activo || rol !== 'docente')) {
            return res.status(400).json({
                status: 'fail',
                message: 'No puedes desactivar tu propia cuenta ni cambiar tu propio rol de profesor.'
            });
        }

        let result;
        if (password && String(password).trim().length > 0) {
            if (String(password).length < 6) {
                return res.status(400).json({ status: 'fail', message: 'La nueva contraseña debe tener al menos 6 caracteres.' });
            }
            const hash = await bcrypt.hash(String(password), 10);
            result = await db.query(
                `UPDATE usuarios
                 SET codigo_universitario = $1, nombre = $2, email = $3, carrera = $4,
                     rol = $5, activo = $6, password_hash = $7
                 WHERE id = $8
                 RETURNING id, TRIM(codigo_universitario) AS codigo_universitario, nombre, email, carrera, rol, activo, creado_en`,
                [codigo_universitario, nombre, email, carrera, rol, activo, hash, id]
            );
        } else {
            result = await db.query(
                `UPDATE usuarios
                 SET codigo_universitario = $1, nombre = $2, email = $3, carrera = $4,
                     rol = $5, activo = $6
                 WHERE id = $7
                 RETURNING id, TRIM(codigo_universitario) AS codigo_universitario, nombre, email, carrera, rol, activo, creado_en`,
                [codigo_universitario, nombre, email, carrera, rol, activo, id]
            );
        }

        if (result.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Usuario no encontrado.' });
        }

        return res.status(200).json({
            status: 'success',
            message: 'Usuario actualizado correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// Eliminar usuario - Solo Profesor
exports.deleteUsuario = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID de usuario inválido.' });
        }
        if (id === req.session.userId) {
            return res.status(400).json({ status: 'fail', message: 'No puedes eliminar tu propia cuenta.' });
        }

        const result = await db.query(
            'DELETE FROM usuarios WHERE id = $1 RETURNING id, nombre, email, rol',
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Usuario no encontrado.' });
        }

        return res.status(200).json({
            status: 'success',
            message: 'Usuario eliminado correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};
