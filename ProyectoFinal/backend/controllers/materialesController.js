const db = require('../config/db');

async function verificarAccesoCurso(user, cursoId, requiereEdicion = false) {
    const cursoRes = await db.query('SELECT id, docente_id FROM cursos WHERE id = $1', [cursoId]);
    if (cursoRes.rows.length === 0) return { ok: false, code: 404, message: 'Curso no encontrado.' };

    const curso = cursoRes.rows[0];
    if (user.rol === 'docente') return { ok: true, curso };

    if (requiereEdicion) {
        return { ok: false, code: 403, message: 'Solo los profesores pueden gestionar materiales.' };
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

exports.getMaterialesByCurso = async (req, res, next) => {
    try {
        const cursoId = Number(req.params.cursoId);
        const acceso = await verificarAccesoCurso(req.session.user, cursoId, false);
        if (!acceso.ok) {
            return res.status(acceso.code).json({ status: 'fail', message: acceso.message });
        }

        const result = await db.query(
            `SELECT m.*, u.nombre AS autor_nombre
             FROM materiales m
             LEFT JOIN usuarios u ON u.id = m.autor_id
             WHERE m.curso_id = $1
             ORDER BY
                CASE m.fase
                    WHEN 'General' THEN 0
                    WHEN 'Fase 1' THEN 1
                    WHEN 'Fase 2' THEN 2
                    WHEN 'Fase 3' THEN 3
                    ELSE 4
                END,
                m.creado_en DESC`,
            [cursoId]
        );

        return res.status(200).json({ status: 'success', data: result.rows });
    } catch (error) {
        next(error);
    }
};

exports.createMaterial = async (req, res, next) => {
    try {
        const cursoId = Number(req.params.cursoId);
        const acceso = await verificarAccesoCurso(req.session.user, cursoId, true);
        if (!acceso.ok) {
            return res.status(acceso.code).json({ status: 'fail', message: acceso.message });
        }

        const titulo = String(req.body.titulo || '').trim();
        const descripcion = String(req.body.descripcion || '').trim();
        const fase = String(req.body.fase || 'Fase 1').trim();
        let tipo = String(req.body.tipo || 'enlace').trim();
        let url_recurso = String(req.body.url_recurso || '').trim();
        let nombre_archivo = null;

        if (req.file) {
            url_recurso = `/uploads/${req.file.filename}`;
            nombre_archivo = req.file.originalname;
            tipo = 'archivo';
        }

        if (!titulo || !url_recurso) {
            return res.status(400).json({
                status: 'fail',
                message: 'El título y un enlace o archivo adjunto son obligatorios.'
            });
        }
        if (!['General', 'Fase 1', 'Fase 2', 'Fase 3'].includes(fase)) {
            return res.status(400).json({ status: 'fail', message: 'Fase inválida.' });
        }
        if (!['archivo', 'enlace', 'video', 'documento'].includes(tipo)) {
            tipo = 'enlace';
        }

        const result = await db.query(
            `INSERT INTO materiales (curso_id, autor_id, titulo, descripcion, fase, tipo, url_recurso, nombre_archivo)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [cursoId, req.session.userId, titulo, descripcion, fase, tipo, url_recurso, nombre_archivo]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Material publicado correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteMaterial = async (req, res, next) => {
    try {
        const materialId = Number(req.params.id);
        const matRes = await db.query('SELECT * FROM materiales WHERE id = $1', [materialId]);
        if (matRes.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Material no encontrado.' });
        }

        const acceso = await verificarAccesoCurso(req.session.user, matRes.rows[0].curso_id, true);
        if (!acceso.ok) {
            return res.status(acceso.code).json({ status: 'fail', message: acceso.message });
        }

        await db.query('DELETE FROM materiales WHERE id = $1', [materialId]);
        return res.status(200).json({ status: 'success', message: 'Material eliminado correctamente.' });
    } catch (error) {
        next(error);
    }
};
