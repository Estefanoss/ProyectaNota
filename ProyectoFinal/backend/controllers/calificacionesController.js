const db = require('../config/db');
const { calcularMetricasCurso, validarNotasSeisFases } = require('../utils/calculadoraNotas');

const MAPA_COLUMNA_COMPONENTE = {
    parcial1: 'nota_parcial1',
    continua1: 'nota_continua1',
    parcial2: 'nota_parcial2',
    continua2: 'nota_continua2',
    final: 'nota_final',
    continua3: 'nota_continua3'
};

exports.getCalificacionesByCurso = async (req, res, next) => {
    try {
        const cursoId = Number(req.params.cursoId);
        const cursoRes = await db.query('SELECT * FROM cursos WHERE id = $1', [cursoId]);
        if (cursoRes.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Curso no encontrado.' });
        }

        const { rol, id: userId } = req.session.user;
        const params = [cursoId];
        let filtroEst = '';

        if (rol === 'estudiante') {
            params.push(userId);
            filtroEst = ` AND m.estudiante_id = $2`;
        }

        const result = await db.query(
            `SELECT m.id AS matricula_id,
                    m.estado AS estado_matricula,
                    u.id AS estudiante_id,
                    TRIM(u.codigo_universitario) AS codigo_universitario,
                    u.nombre AS estudiante_nombre,
                    u.email AS estudiante_email,
                    c.id AS curso_id,
                    c.codigo AS curso_codigo,
                    c.nombre AS nombre_curso,
                    c.creditos,
                    c.nota_minima_aprobatoria,
                    c.peso_parcial1, c.peso_continua1, c.peso_parcial2,
                    c.peso_continua2, c.peso_final, c.peso_continua3,
                    cal.nota_parcial1, cal.nota_continua1, cal.nota_parcial2,
                    cal.nota_continua2, cal.nota_final, cal.nota_continua3,
                    cal.observaciones, cal.actualizado_en
             FROM matriculas m
             INNER JOIN usuarios u ON u.id = m.estudiante_id
             INNER JOIN cursos c ON c.id = m.curso_id
             LEFT JOIN calificaciones cal ON cal.matricula_id = m.id
             WHERE m.curso_id = $1 AND m.estado = 'activa' ${filtroEst}
             ORDER BY u.nombre ASC`,
            params
        );

        return res.status(200).json({
            status: 'success',
            data: result.rows.map(calcularMetricasCurso)
        });
    } catch (error) {
        next(error);
    }
};

exports.getMisCalificaciones = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT m.id AS matricula_id,
                    m.estado AS estado_matricula,
                    c.id AS curso_id,
                    c.codigo AS curso_codigo,
                    c.nombre AS nombre_curso,
                    c.periodo,
                    c.grupo,
                    c.creditos,
                    c.nota_minima_aprobatoria,
                    c.peso_parcial1, c.peso_continua1, c.peso_parcial2,
                    c.peso_continua2, c.peso_final, c.peso_continua3,
                    doc.nombre AS docente_nombre,
                    cal.nota_parcial1, cal.nota_continua1, cal.nota_parcial2,
                    cal.nota_continua2, cal.nota_final, cal.nota_continua3,
                    cal.observaciones, cal.actualizado_en
             FROM matriculas m
             INNER JOIN cursos c ON c.id = m.curso_id
             LEFT JOIN usuarios doc ON doc.id = c.docente_id
             LEFT JOIN calificaciones cal ON cal.matricula_id = m.id
             WHERE m.estudiante_id = $1 AND m.estado = 'activa'
             ORDER BY c.periodo DESC, c.codigo ASC`,
            [req.session.userId]
        );

        return res.status(200).json({
            status: 'success',
            data: result.rows.map(calcularMetricasCurso)
        });
    } catch (error) {
        next(error);
    }
};

exports.upsertCalificacion = async (req, res, next) => {
    try {
        const matriculaId = Number(req.params.matriculaId);
        const matRes = await db.query(
            `SELECT m.id, c.id AS curso_id, c.nombre AS nombre_curso, c.creditos,
                    c.nota_minima_aprobatoria, c.peso_parcial1, c.peso_continua1,
                    c.peso_parcial2, c.peso_continua2, c.peso_final, c.peso_continua3
             FROM matriculas m
             INNER JOIN cursos c ON c.id = m.curso_id
             WHERE m.id = $1`,
            [matriculaId]
        );

        if (matRes.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Matrícula no encontrada.' });
        }

        const info = matRes.rows[0];
        const validacion = validarNotasSeisFases(req.body);
        if (validacion.error) {
            return res.status(400).json({ status: 'fail', message: validacion.error });
        }

        const n = validacion.notas;
        const observaciones = String(req.body.observaciones || '').trim();

        const result = await db.query(
            `INSERT INTO calificaciones (
                matricula_id, nota_parcial1, nota_continua1, nota_parcial2,
                nota_continua2, nota_final, nota_continua3, observaciones, actualizado_en
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)
             ON CONFLICT (matricula_id)
             DO UPDATE SET
                nota_parcial1 = EXCLUDED.nota_parcial1,
                nota_continua1 = EXCLUDED.nota_continua1,
                nota_parcial2 = EXCLUDED.nota_parcial2,
                nota_continua2 = EXCLUDED.nota_continua2,
                nota_final = EXCLUDED.nota_final,
                nota_continua3 = EXCLUDED.nota_continua3,
                observaciones = EXCLUDED.observaciones,
                actualizado_en = CURRENT_TIMESTAMP
             RETURNING *`,
            [
                matriculaId,
                n.nota_parcial1, n.nota_continua1, n.nota_parcial2,
                n.nota_continua2, n.nota_final, n.nota_continua3, observaciones
            ]
        );

        return res.status(200).json({
            status: 'success',
            message: 'Calificaciones oficiales guardadas correctamente.',
            data: calcularMetricasCurso({ ...info, ...result.rows[0] })
        });
    } catch (error) {
        next(error);
    }
};

exports.sincronizarComponenteDesdeActividades = async (req, res, next) => {
    try {
        const cursoId = Number(req.params.cursoId);
        const componente = String(req.body.componente || '').trim();
        const columna = MAPA_COLUMNA_COMPONENTE[componente];

        if (!columna) {
            return res.status(400).json({ status: 'fail', message: 'Componente inválido para sincronizar.' });
        }

        const promediosRes = await db.query(
            `SELECT m.id AS matricula_id, ROUND(AVG(e.nota)::numeric, 2) AS promedio
             FROM matriculas m
             INNER JOIN actividades a ON a.curso_id = m.curso_id AND a.componente = $2
             INNER JOIN entregas e ON e.actividad_id = a.id AND e.estudiante_id = m.estudiante_id
             WHERE m.curso_id = $1 AND m.estado = 'activa' AND e.nota IS NOT NULL
             GROUP BY m.id`,
            [cursoId, componente]
        );

        for (const row of promediosRes.rows) {
            await db.query(
                `INSERT INTO calificaciones (matricula_id, ${columna}, actualizado_en)
                 VALUES ($1, $2, CURRENT_TIMESTAMP)
                 ON CONFLICT (matricula_id)
                 DO UPDATE SET ${columna} = EXCLUDED.${columna}, actualizado_en = CURRENT_TIMESTAMP`,
                [row.matricula_id, row.promedio]
            );
        }

        return res.status(200).json({
            status: 'success',
            message: `Se sincronizó el componente ${componente} para ${promediosRes.rows.length} estudiante(s).`,
            actualizados: promediosRes.rows.length
        });
    } catch (error) {
        next(error);
    }
};
