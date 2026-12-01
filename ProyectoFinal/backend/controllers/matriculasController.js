const db = require('../config/db');

exports.getMatriculas = async (req, res, next) => {
    try {
        const { rol, id: userId } = req.session.user;
        const cursoId = req.query.curso_id ? Number(req.query.curso_id) : null;

        let queryText = `
            SELECT m.id, m.estudiante_id, m.curso_id, m.estado, m.fecha_matricula,
                   TRIM(est.codigo_universitario) AS estudiante_codigo,
                   est.nombre AS estudiante_nombre,
                   est.email AS estudiante_email,
                   est.carrera AS estudiante_carrera,
                   c.codigo AS curso_codigo,
                   c.nombre AS curso_nombre,
                   c.periodo, c.grupo, c.creditos,
                   doc.nombre AS docente_nombre
            FROM matriculas m
            INNER JOIN usuarios est ON est.id = m.estudiante_id
            INNER JOIN cursos c ON c.id = m.curso_id
            LEFT JOIN usuarios doc ON doc.id = c.docente_id
        `;

        const condiciones = [];
        const params = [];

        if (rol === 'estudiante') {
            params.push(userId);
            condiciones.push(`m.estudiante_id = $${params.length}`);
        }
        if (cursoId) {
            params.push(cursoId);
            condiciones.push(`m.curso_id = $${params.length}`);
        }

        if (condiciones.length > 0) {
            queryText += ` WHERE ${condiciones.join(' AND ')}`;
        }
        queryText += ' ORDER BY m.fecha_matricula DESC';

        const result = await db.query(queryText, params);
        return res.status(200).json({ status: 'success', data: result.rows });
    } catch (error) {
        next(error);
    }
};

exports.createMatricula = async (req, res, next) => {
    try {
        const { rol, id: userId } = req.session.user;
        const curso_id = Number(req.body.curso_id);
        const estudiante_id = rol === 'docente' ? Number(req.body.estudiante_id) : userId;

        if (!Number.isSafeInteger(curso_id) || curso_id <= 0) {
            return res.status(400).json({ status: 'fail', message: 'Debe seleccionar un curso válido.' });
        }
        if (!Number.isSafeInteger(estudiante_id) || estudiante_id <= 0) {
            return res.status(400).json({ status: 'fail', message: 'Debe seleccionar un estudiante válido.' });
        }

        const cursoRes = await db.query('SELECT id, activo, nombre FROM cursos WHERE id = $1', [curso_id]);
        if (cursoRes.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Curso no encontrado.' });
        }
        if (!cursoRes.rows[0].activo && rol !== 'docente') {
            return res.status(400).json({ status: 'fail', message: 'Este curso no acepta matrículas actualmente.' });
        }

        const estRes = await db.query(`SELECT id, rol FROM usuarios WHERE id = $1 AND rol = 'estudiante'`, [estudiante_id]);
        if (estRes.rows.length === 0) {
            return res.status(400).json({ status: 'fail', message: 'El usuario seleccionado no tiene rol de estudiante.' });
        }

        const matRes = await db.query(
            `INSERT INTO matriculas (estudiante_id, curso_id, estado)
             VALUES ($1, $2, 'activa')
             ON CONFLICT (estudiante_id, curso_id)
             DO UPDATE SET estado = 'activa'
             RETURNING *`,
            [estudiante_id, curso_id]
        );

        const matricula = matRes.rows[0];
        await db.query(
            `INSERT INTO calificaciones (matricula_id) VALUES ($1) ON CONFLICT (matricula_id) DO NOTHING`,
            [matricula.id]
        );

        return res.status(201).json({
            status: 'success',
            message: `Matrícula registrada en ${cursoRes.rows[0].nombre}.`,
            data: matricula
        });
    } catch (error) {
        next(error);
    }
};

exports.updateMatricula = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const estado = String(req.body.estado || '').trim();
        if (!['activa', 'retirada', 'finalizada'].includes(estado)) {
            return res.status(400).json({ status: 'fail', message: 'Estado inválido.' });
        }

        const { rol, id: userId } = req.session.user;
        if (rol === 'estudiante' && estado !== 'retirada') {
            return res.status(403).json({ status: 'fail', message: 'Un estudiante solo puede retirar su matrícula.' });
        }

        const query = rol === 'docente'
            ? 'UPDATE matriculas SET estado = $1 WHERE id = $2 RETURNING *'
            : 'UPDATE matriculas SET estado = $1 WHERE id = $2 AND estudiante_id = $3 RETURNING *';
        const params = rol === 'docente' ? [estado, id] : [estado, id, userId];

        const result = await db.query(query, params);
        if (result.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Matrícula no encontrada.' });
        }

        return res.status(200).json({ status: 'success', message: 'Matrícula actualizada.', data: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

exports.deleteMatricula = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const result = await db.query('DELETE FROM matriculas WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Matrícula no encontrada.' });
        }
        return res.status(200).json({ status: 'success', message: 'Matrícula eliminada.' });
    } catch (error) {
        next(error);
    }
};
