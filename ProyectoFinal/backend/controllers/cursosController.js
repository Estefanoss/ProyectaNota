const db = require('../config/db');
const { validarPesos } = require('../utils/calculadoraNotas');

// Listar cursos según rol (Profesor ve y gestiona cursos; Estudiante ve sus matriculados o la oferta con ?scope=disponibles)
exports.getCursos = async (req, res, next) => {
    try {
        const { rol, id: userId } = req.session.user;
        const scope = String(req.query.scope || '').trim();

        let queryText = '';
        let params = [];

        if (rol === 'docente' || scope === 'disponibles') {
            queryText = `
                SELECT c.*,
                       u.nombre AS docente_nombre,
                       u.email AS docente_email,
                       (SELECT COUNT(*)::int FROM matriculas m WHERE m.curso_id = c.id AND m.estado = 'activa') AS total_estudiantes,
                       (SELECT COUNT(*)::int FROM materiales mt WHERE mt.curso_id = c.id) AS total_materiales,
                       (SELECT COUNT(*)::int FROM actividades a WHERE a.curso_id = c.id) AS total_actividades,
                       EXISTS(
                           SELECT 1 FROM matriculas m2
                           WHERE m2.curso_id = c.id AND m2.estudiante_id = $1 AND m2.estado = 'activa'
                       ) AS ya_matriculado
                FROM cursos c
                LEFT JOIN usuarios u ON u.id = c.docente_id
                ${scope === 'disponibles' ? 'WHERE c.activo = TRUE' : ''}
                ORDER BY c.periodo DESC, c.codigo ASC, c.grupo ASC
            `;
            params = [userId];
        } else {
            queryText = `
                SELECT c.*,
                       m.id AS matricula_id,
                       m.estado AS estado_matricula,
                       u.nombre AS docente_nombre,
                       u.email AS docente_email,
                       (SELECT COUNT(*)::int FROM materiales mt WHERE mt.curso_id = c.id) AS total_materiales,
                       (SELECT COUNT(*)::int FROM actividades a WHERE a.curso_id = c.id) AS total_actividades
                FROM matriculas m
                INNER JOIN cursos c ON c.id = m.curso_id
                LEFT JOIN usuarios u ON u.id = c.docente_id
                WHERE m.estudiante_id = $1 AND m.estado = 'activa'
                ORDER BY c.periodo DESC, c.codigo ASC
            `;
            params = [userId];
        }

        const result = await db.query(queryText, params);
        return res.status(200).json({
            status: 'success',
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
};

// Obtener detalle de curso
exports.getCursoById = async (req, res, next) => {
    try {
        const cursoId = Number(req.params.id);
        if (!Number.isSafeInteger(cursoId) || cursoId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID de curso inválido.' });
        }

        const result = await db.query(
            `SELECT c.*,
                    u.nombre AS docente_nombre,
                    u.email AS docente_email,
                    (SELECT COUNT(*)::int FROM matriculas m WHERE m.curso_id = c.id AND m.estado = 'activa') AS total_estudiantes
             FROM cursos c
             LEFT JOIN usuarios u ON u.id = c.docente_id
             WHERE c.id = $1`,
            [cursoId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Curso no encontrado.' });
        }

        const curso = result.rows[0];
        const { rol, id: userId } = req.session.user;

        if (rol === 'estudiante') {
            const matRes = await db.query(
                `SELECT id, estado FROM matriculas WHERE estudiante_id = $1 AND curso_id = $2 AND estado = 'activa'`,
                [userId, cursoId]
            );
            if (matRes.rows.length === 0) {
                return res.status(403).json({ status: 'fail', message: 'Debes estar matriculado en este curso para acceder.' });
            }
            curso.matricula_id = matRes.rows[0].id;
        }

        return res.status(200).json({
            status: 'success',
            data: curso
        });
    } catch (error) {
        next(error);
    }
};

// Crear curso / sección (Profesor)
exports.createCurso = async (req, res, next) => {
    try {
        const catalogo_id = req.body.catalogo_id ? Number(req.body.catalogo_id) : null;
        const codigo = String(req.body.codigo || '').trim().toUpperCase();
        const nombre = String(req.body.nombre || '').trim();
        const periodo = String(req.body.periodo || '2026-B').trim();
        const grupo = String(req.body.grupo || 'A').trim().toUpperCase();
        const creditos = Number(req.body.creditos ?? 4);
        const docente_id = req.body.docente_id ? Number(req.body.docente_id) : req.session.userId;
        const descripcion = String(req.body.descripcion || '').trim();
        const nota_minima_aprobatoria = Number(req.body.nota_minima_aprobatoria ?? 10.5);

        if (!codigo || !nombre || !periodo || !grupo) {
            return res.status(400).json({
                status: 'fail',
                message: 'Código, nombre, periodo y grupo son obligatorios.'
            });
        }
        if (!Number.isInteger(creditos) || creditos < 1 || creditos > 10) {
            return res.status(400).json({ status: 'fail', message: 'Créditos inválidos (1 a 10).' });
        }

        const valPesos = validarPesos(req.body);
        if (valPesos.error) {
            return res.status(400).json({ status: 'fail', message: valPesos.error });
        }

        if (docente_id) {
            const docRes = await db.query(
                `SELECT id FROM usuarios WHERE id = $1 AND rol = 'docente'`,
                [docente_id]
            );
            if (docRes.rows.length === 0) {
                return res.status(400).json({ status: 'fail', message: 'El docente seleccionado no es válido.' });
            }
        }

        const p = valPesos.pesos;
        const result = await db.query(
            `INSERT INTO cursos (
                catalogo_id, codigo, nombre, periodo, grupo, creditos, docente_id, descripcion,
                nota_minima_aprobatoria, peso_parcial1, peso_continua1, peso_parcial2,
                peso_continua2, peso_final, peso_continua3
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
             RETURNING *`,
            [
                catalogo_id, codigo, nombre, periodo, grupo, creditos, docente_id, descripcion,
                nota_minima_aprobatoria, p.peso_parcial1, p.peso_continua1, p.peso_parcial2,
                p.peso_continua2, p.peso_final, p.peso_continua3
            ]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Curso creado correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// Actualizar curso (Profesor)
exports.updateCurso = async (req, res, next) => {
    try {
        const cursoId = Number(req.params.id);
        if (!Number.isSafeInteger(cursoId) || cursoId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID de curso inválido.' });
        }

        const existingRes = await db.query('SELECT * FROM cursos WHERE id = $1', [cursoId]);
        if (existingRes.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Curso no encontrado.' });
        }
        const actual = existingRes.rows[0];

        const valPesos = validarPesos({
            peso_parcial1: req.body.peso_parcial1 ?? actual.peso_parcial1,
            peso_continua1: req.body.peso_continua1 ?? actual.peso_continua1,
            peso_parcial2: req.body.peso_parcial2 ?? actual.peso_parcial2,
            peso_continua2: req.body.peso_continua2 ?? actual.peso_continua2,
            peso_final: req.body.peso_final ?? actual.peso_final,
            peso_continua3: req.body.peso_continua3 ?? actual.peso_continua3
        });
        if (valPesos.error) {
            return res.status(400).json({ status: 'fail', message: valPesos.error });
        }

        const p = valPesos.pesos;
        const codigo = String(req.body.codigo || actual.codigo).trim().toUpperCase();
        const nombre = String(req.body.nombre || actual.nombre).trim();
        const periodo = String(req.body.periodo || actual.periodo).trim();
        const grupo = String(req.body.grupo || actual.grupo).trim().toUpperCase();
        const creditos = Number(req.body.creditos ?? actual.creditos);
        const docente_id = req.body.docente_id === '' || req.body.docente_id === null
            ? null
            : Number(req.body.docente_id ?? actual.docente_id);
        const activo = req.body.activo !== undefined ? Boolean(req.body.activo) : actual.activo;
        const descripcion = req.body.descripcion !== undefined ? String(req.body.descripcion).trim() : actual.descripcion;
        const nota_minima = Number(req.body.nota_minima_aprobatoria ?? actual.nota_minima_aprobatoria);

        const result = await db.query(
            `UPDATE cursos
             SET codigo = $1, nombre = $2, periodo = $3, grupo = $4, creditos = $5,
                 docente_id = $6, descripcion = $7, nota_minima_aprobatoria = $8,
                 peso_parcial1 = $9, peso_continua1 = $10, peso_parcial2 = $11,
                 peso_continua2 = $12, peso_final = $13, peso_continua3 = $14, activo = $15
             WHERE id = $16
             RETURNING *`,
            [
                codigo, nombre, periodo, grupo, creditos, docente_id, descripcion, nota_minima,
                p.peso_parcial1, p.peso_continua1, p.peso_parcial2, p.peso_continua2,
                p.peso_final, p.peso_continua3, activo, cursoId
            ]
        );

        return res.status(200).json({
            status: 'success',
            message: 'Curso actualizado correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// Eliminar curso (Profesor)
exports.deleteCurso = async (req, res, next) => {
    try {
        const cursoId = Number(req.params.id);
        if (!Number.isSafeInteger(cursoId) || cursoId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID de curso inválido.' });
        }

        const result = await db.query('DELETE FROM cursos WHERE id = $1 RETURNING id, codigo, nombre', [cursoId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Curso no encontrado.' });
        }

        return res.status(200).json({
            status: 'success',
            message: 'Curso eliminado correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};
