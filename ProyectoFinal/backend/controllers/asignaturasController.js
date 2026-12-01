const db = require('../config/db');
const {
    CATALOGO_RESPALDO_SISTEMAS,
    calcularMetricasCurso,
    validarPesos,
    validarNotasSeisFases
} = require('../utils/calculadoraNotas');

function validarDatosAsignatura(body) {
    const nombre_curso = String(body.nombre_curso || '').trim();
    const creditos = Number(body.creditos ?? 4);
    const nota_minima_aprobatoria = Number(body.nota_minima_aprobatoria ?? 10.5);

    if (!nombre_curso || nombre_curso.length > 120) {
        return { error: 'El nombre de la asignatura es obligatorio (máx. 120 caracteres).' };
    }
    if (!Number.isInteger(creditos) || creditos < 1 || creditos > 10) {
        return { error: 'Los créditos deben ser un número entero entre 1 y 10.' };
    }
    if (Number.isNaN(nota_minima_aprobatoria) || nota_minima_aprobatoria < 1 || nota_minima_aprobatoria > 20) {
        return { error: 'La nota mínima aprobatoria debe estar entre 1 y 20.' };
    }

    const valPesos = validarPesos(body);
    if (valPesos.error) return { error: valPesos.error };

    const valNotas = validarNotasSeisFases(body);
    if (valNotas.error) return { error: valNotas.error };

    return {
        datos: {
            nombre_curso,
            creditos,
            nota_minima_aprobatoria,
            ...valPesos.pesos,
            ...valNotas.notas
        }
    };
}

exports.getCatalogoSistemas = async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM catalogo_cursos ORDER BY id ASC');
        return res.status(200).json({
            status: 'success',
            data: result.rows.length > 0 ? result.rows : CATALOGO_RESPALDO_SISTEMAS
        });
    } catch (error) {
        return res.status(200).json({
            status: 'success',
            data: CATALOGO_RESPALDO_SISTEMAS
        });
    }
};

exports.getSimuladorAula = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT m.id AS matricula_id,
                    c.id AS curso_id,
                    c.codigo AS curso_codigo,
                    c.nombre AS nombre_curso,
                    c.periodo, c.grupo, c.creditos,
                    c.nota_minima_aprobatoria,
                    c.peso_parcial1, c.peso_continua1, c.peso_parcial2,
                    c.peso_continua2, c.peso_final, c.peso_continua3,
                    doc.nombre AS docente_nombre,
                    cal.nota_parcial1, cal.nota_continua1, cal.nota_parcial2,
                    cal.nota_continua2, cal.nota_final, cal.nota_continua3
             FROM matriculas m
             INNER JOIN cursos c ON c.id = m.curso_id
             LEFT JOIN usuarios doc ON doc.id = c.docente_id
             LEFT JOIN calificaciones cal ON cal.matricula_id = m.id
             WHERE m.estudiante_id = $1 AND m.estado = 'activa'
             ORDER BY c.codigo ASC`,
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

exports.getAsignaturas = async (req, res, next) => {
    try {
        const result = await db.query(
            'SELECT * FROM asignaturas WHERE usuario_id = $1 ORDER BY id ASC',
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

exports.getAsignaturaById = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID inválido.' });
        }

        const result = await db.query(
            'SELECT * FROM asignaturas WHERE id = $1 AND usuario_id = $2',
            [id, req.session.userId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Asignatura no encontrada.' });
        }

        return res.status(200).json({
            status: 'success',
            data: calcularMetricasCurso(result.rows[0])
        });
    } catch (error) {
        next(error);
    }
};

exports.createAsignatura = async (req, res, next) => {
    try {
        const validacion = validarDatosAsignatura(req.body);
        if (validacion.error) {
            return res.status(400).json({ status: 'fail', message: validacion.error });
        }

        const d = validacion.datos;
        const result = await db.query(
            `INSERT INTO asignaturas (
                usuario_id, nombre_curso, creditos, nota_minima_aprobatoria,
                peso_parcial1, nota_parcial1, peso_continua1, nota_continua1,
                peso_parcial2, nota_parcial2, peso_continua2, nota_continua2,
                peso_final, nota_final, peso_continua3, nota_continua3
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
            RETURNING *`,
            [
                req.session.userId, d.nombre_curso, d.creditos, d.nota_minima_aprobatoria,
                d.peso_parcial1, d.nota_parcial1, d.peso_continua1, d.nota_continua1,
                d.peso_parcial2, d.nota_parcial2, d.peso_continua2, d.nota_continua2,
                d.peso_final, d.nota_final, d.peso_continua3, d.nota_continua3
            ]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Asignatura registrada y proyectada correctamente.',
            data: calcularMetricasCurso(result.rows[0])
        });
    } catch (error) {
        next(error);
    }
};

exports.updateAsignatura = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID inválido.' });
        }

        const validacion = validarDatosAsignatura(req.body);
        if (validacion.error) {
            return res.status(400).json({ status: 'fail', message: validacion.error });
        }

        const d = validacion.datos;
        const result = await db.query(
            `UPDATE asignaturas
             SET nombre_curso = $1, creditos = $2, nota_minima_aprobatoria = $3,
                 peso_parcial1 = $4, nota_parcial1 = $5, peso_continua1 = $6, nota_continua1 = $7,
                 peso_parcial2 = $8, nota_parcial2 = $9, peso_continua2 = $10, nota_continua2 = $11,
                 peso_final = $12, nota_final = $13, peso_continua3 = $14, nota_continua3 = $15
             WHERE id = $16 AND usuario_id = $17
             RETURNING *`,
            [
                d.nombre_curso, d.creditos, d.nota_minima_aprobatoria,
                d.peso_parcial1, d.nota_parcial1, d.peso_continua1, d.nota_continua1,
                d.peso_parcial2, d.nota_parcial2, d.peso_continua2, d.nota_continua2,
                d.peso_final, d.nota_final, d.peso_continua3, d.nota_continua3,
                id, req.session.userId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Asignatura no encontrada.' });
        }

        return res.status(200).json({
            status: 'success',
            message: 'Calificaciones y proyección actualizadas correctamente.',
            data: calcularMetricasCurso(result.rows[0])
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteAsignatura = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const result = await db.query(
            'DELETE FROM asignaturas WHERE id = $1 AND usuario_id = $2 RETURNING id, nombre_curso',
            [id, req.session.userId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ status: 'fail', message: 'Asignatura no encontrada.' });
        }
        return res.status(200).json({
            status: 'success',
            message: 'Asignatura eliminada correctamente.',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};
