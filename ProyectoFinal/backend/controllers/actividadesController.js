const db = require('../config/db');

const COMPONENTES_VALIDOS = ['parcial1', 'continua1', 'parcial2', 'continua2', 'final', 'continua3'];

async function verificarAccesoCurso(user, cursoId, requiereEdicion = false) {
    const cursoRes = await db.query('SELECT id, docente_id FROM cursos WHERE id = $1', [cursoId]);
    if (cursoRes.rows.length === 0) return { ok: false, code: 404, message: 'Curso no encontrado.' };

    const curso = cursoRes.rows[0];
    if (user.rol === 'docente') return { ok: true, curso };

    if (requiereEdicion) {
        return { ok: false, code: 403, message: 'Solo los profesores pueden gestionar actividades.' };
    }

    const matRes = await db.query(
        `SELECT id FROM matriculas WHERE estudiante_id = $1 AND curso_id = $2 AND estado = 'activa'`,
        [user.id, cursoId]
    );
    if (matRes.rows.length === 0) {
        return { ok: false, code: 403, message: 'No estás matriculado en este curso.' };
    }
    return { ok: true, curso };
}

exports.getActividadesByCurso = async (req, res, next) => {
    try {
        const cursoId = Number(req.params.cursoId);
        const acceso = await verificarAccesoCurso(req.session.user, cursoId, false);
        if (!acceso.ok) {
            return res.status(acceso.code).json({ status: 'fail', message: acceso.message });
        }

        const { rol, id: userId } = req.session.user;

        if (rol === 'estudiante') {
            const result = await db.query(
                `SELECT a.*,
                        e.id AS entrega_id,
                        e.comentario AS entrega_comentario,
                        e.url_entrega,
                        e.nombre_archivo AS entrega_archivo,
                        e.nota AS entrega_nota,
                        e.retroalimentacion,
                        e.fecha_entrega,
                        e.fecha_calificacion
                 FROM actividades a
                 LEFT JOIN entregas e ON e.actividad_id = a.id AND e.estudiante_id = $2
                 WHERE a.curso_id = $1
                 ORDER BY a.fecha_limite ASC NULLS LAST, a.creado_en DESC`,
                [cursoId, userId]
            );
            return res.status(200).json({ status: 'success', data: result.rows });
        }

        const result = await db.query(
            `SELECT a.*,
                    (SELECT COUNT(*)::int FROM entregas e WHERE e.actividad_id = a.id) AS total_entregas,
                    (SELECT COUNT(*)::int FROM entregas e WHERE e.actividad_id = a.id AND e.nota IS NOT NULL) AS total_calificadas
             FROM actividades a
             WHERE a.curso_id = $1
             ORDER BY a.fecha_limite ASC NULLS LAST, a.creado_en DESC`,
            [cursoId]
        );
        return res.status(200).json({ status: 'success', data: result.rows });
    } catch (error) {
        next(error);
    }
};

exports.createActividad = async (req, res, next) => {
    try {
        const cursoId = Number(req.params.cursoId);
        const acceso = await verificarAccesoCurso(req.session.user, cursoId, true);
        if (!acceso.ok) {
            return res.status(acceso.code).json({ status: 'fail', message: acceso.message });
        }

        const titulo = String(req.body.titulo || '').trim();
        const descripcion = String(req.body.descripcion || '').trim();
        const componente = String(req.body.componente || 'continua1').trim();
        const fecha_limite = req.body.fecha_limite ? new Date(req.body.fecha_limite) : null;
        const puntaje_maximo = Number(req.body.puntaje_maximo ?? 20);

        if (!titulo) {
            return res.status(400).json({ status: 'fail', message: 'El título de la actividad es obligatorio.' });
        }
        if (!COMPONENTES_VALIDOS.includes(componente)) {
            return res.status(400).json({ status: 'fail', message: 'Componente evaluativo inválido.' });
        }
        if (Number.isNaN(puntaje_maximo) || puntaje_maximo <= 0 || puntaje_maximo > 20) {
            return res.status(400).json({ status: 'fail', message: 'El puntaje máximo debe estar entre 1 y 20.' });
        }

        const result = await db.query(
            `INSERT INTO actividades (curso_id, autor_id, titulo, descripcion, componente, fecha_limite, puntaje_maximo)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [cursoId, req.session.userId, titulo, descripcion, componente, fecha_limite, puntaje_maximo]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Actividad creada correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteActividad = async (req, res, next) => {
    try {
        const actividadId = Number(req.params.id);
        const actRes = await db.query('SELECT * FROM actividades WHERE id = $1', [actividadId]);
        if (actRes.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Actividad no encontrada.' });
        }

        const acceso = await verificarAccesoCurso(req.session.user, actRes.rows[0].curso_id, true);
        if (!acceso.ok) {
            return res.status(acceso.code).json({ status: 'fail', message: acceso.message });
        }

        await db.query('DELETE FROM actividades WHERE id = $1', [actividadId]);
        return res.status(200).json({ status: 'success', message: 'Actividad eliminada.' });
    } catch (error) {
        next(error);
    }
};

exports.submitEntrega = async (req, res, next) => {
    try {
        const actividadId = Number(req.params.id);
        const actRes = await db.query('SELECT * FROM actividades WHERE id = $1', [actividadId]);
        if (actRes.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Actividad no encontrada.' });
        }

        const actividad = actRes.rows[0];
        const acceso = await verificarAccesoCurso(req.session.user, actividad.curso_id, false);
        if (!acceso.ok) {
            return res.status(acceso.code).json({ status: 'fail', message: acceso.message });
        }

        const comentario = String(req.body.comentario || '').trim();
        let url_entrega = String(req.body.url_entrega || '').trim() || null;
        let nombre_archivo = null;

        if (req.file) {
            url_entrega = `/uploads/${req.file.filename}`;
            nombre_archivo = req.file.originalname;
        }

        if (!comentario && !url_entrega) {
            return res.status(400).json({
                status: 'fail',
                message: 'Debes incluir un archivo adjunto, un enlace de entrega o un comentario.'
            });
        }

        const prev = await db.query(
            'SELECT id, nota FROM entregas WHERE actividad_id = $1 AND estudiante_id = $2',
            [actividadId, req.session.userId]
        );
        if (prev.rows.length > 0 && prev.rows[0].nota !== null) {
            return res.status(400).json({
                status: 'fail',
                message: 'Esta entrega ya fue calificada por el profesor y no puede modificarse.'
            });
        }

        const result = await db.query(
            `INSERT INTO entregas (actividad_id, estudiante_id, comentario, url_entrega, nombre_archivo, fecha_entrega)
             VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
             ON CONFLICT (actividad_id, estudiante_id)
             DO UPDATE SET
                comentario = EXCLUDED.comentario,
                url_entrega = COALESCE(EXCLUDED.url_entrega, entregas.url_entrega),
                nombre_archivo = COALESCE(EXCLUDED.nombre_archivo, entregas.nombre_archivo),
                fecha_entrega = CURRENT_TIMESTAMP
             RETURNING *`,
            [actividadId, req.session.userId, comentario, url_entrega, nombre_archivo]
        );

        return res.status(200).json({
            status: 'success',
            message: 'Entrega registrada correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

exports.getEntregasByActividad = async (req, res, next) => {
    try {
        const actividadId = Number(req.params.id);
        const actRes = await db.query('SELECT * FROM actividades WHERE id = $1', [actividadId]);
        if (actRes.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Actividad no encontrada.' });
        }

        const acceso = await verificarAccesoCurso(req.session.user, actRes.rows[0].curso_id, true);
        if (!acceso.ok) {
            return res.status(acceso.code).json({ status: 'fail', message: acceso.message });
        }

        const result = await db.query(
            `SELECT e.*,
                    TRIM(u.codigo_universitario) AS codigo_universitario,
                    u.nombre AS estudiante_nombre,
                    u.email AS estudiante_email
             FROM entregas e
             INNER JOIN usuarios u ON u.id = e.estudiante_id
             WHERE e.actividad_id = $1
             ORDER BY e.fecha_entrega DESC`,
            [actividadId]
        );

        return res.status(200).json({
            status: 'success',
            actividad: actRes.rows[0],
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
};

exports.calificarEntrega = async (req, res, next) => {
    try {
        const entregaId = Number(req.params.entregaId);
        const entRes = await db.query(
            `SELECT e.*, a.curso_id, a.puntaje_maximo
             FROM entregas e
             INNER JOIN actividades a ON a.id = e.actividad_id
             WHERE e.id = $1`,
            [entregaId]
        );
        if (entRes.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Entrega no encontrada.' });
        }

        const entrega = entRes.rows[0];
        const acceso = await verificarAccesoCurso(req.session.user, entrega.curso_id, true);
        if (!acceso.ok) {
            return res.status(acceso.code).json({ status: 'fail', message: acceso.message });
        }

        const nota = Number(req.body.nota);
        const retroalimentacion = String(req.body.retroalimentacion || '').trim();
        const max = Number(entrega.puntaje_maximo || 20);

        if (Number.isNaN(nota) || nota < 0 || nota > max) {
            return res.status(400).json({
                status: 'fail',
                message: `La nota debe estar entre 0 y ${max}.`
            });
        }

        const result = await db.query(
            `UPDATE entregas
             SET nota = $1, retroalimentacion = $2, calificado_por = $3, fecha_calificacion = CURRENT_TIMESTAMP
             WHERE id = $4
             RETURNING *`,
            [nota, retroalimentacion, req.session.userId, entregaId]
        );

        return res.status(200).json({
            status: 'success',
            message: 'Entrega calificada correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};
