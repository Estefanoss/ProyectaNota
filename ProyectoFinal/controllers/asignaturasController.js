const db = require('../db');

// Calculpo de puntos acumulados, nota proyectada en evaluaciones pendientes y estado
function calcularMetricasAsignatura(curso) {
    const p1Peso = Number(curso.peso_parcial1);
    const p2Peso = Number(curso.peso_parcial2);
    const pfPeso = Number(curso.peso_final);
    const notaMinima = Number(curso.nota_minima_aprobatoria);

    const n1 = curso.nota_parcial1 !== null ? Number(curso.nota_parcial1) : null;
    const n2 = curso.nota_parcial2 !== null ? Number(curso.nota_parcial2) : null;
    const nf = curso.nota_final !== null ? Number(curso.nota_final) : null;

    let puntosAcumulados = 0;
    let pesoEvaluado = 0;
    let pesoRestante = 0;

    if (n1 !== null) {
        puntosAcumulados += n1 * (p1Peso / 100);
        pesoEvaluado += p1Peso;
    } else {
        pesoRestante += p1Peso;
    }

    if (n2 !== null) {
        puntosAcumulados += n2 * (p2Peso / 100);
        pesoEvaluado += p2Peso;
    } else {
        pesoRestante += p2Peso;
    }

    if (nf !== null) {
        puntosAcumulados += nf * (pfPeso / 100);
        pesoEvaluado += pfPeso;
    } else {
        pesoRestante += pfPeso;
    }

    puntosAcumulados = Number(puntosAcumulados.toFixed(2));
    const puntosFaltantes = Number(Math.max(0, notaMinima - puntosAcumulados).toFixed(2));

    let notaRequeridaRestante = 0;
    let estadoProyeccion = '';
    let mensajeProyeccion = '';

    if (pesoRestante === 0) {
        // Si todas las evaluaciones ya fueron calificadas
        if (puntosAcumulados >= notaMinima) {
            estadoProyeccion = 'APROBADO';
            mensajeProyeccion = `Asignatura aprobada con promedio final de ${puntosAcumulados.toFixed(2)}.`;
        } else {
            estadoProyeccion = 'DESAPROBADO';
            mensajeProyeccion = `Asignatura finalizada con ${puntosAcumulados.toFixed(2)} (requería ${notaMinima.toFixed(2)}).`;
        }
    } else {
        // Si faltan evaluaciones
        const requeridaRaw = (notaMinima - puntosAcumulados) / (pesoRestante / 100);
        notaRequeridaRestante = Number(Math.max(0, requeridaRaw).toFixed(2));

        if (requeridaRaw <= 0) {
            estadoProyeccion = 'APROBADO_ASEGURADO';
            mensajeProyeccion = `¡Ya aseguraste aprobar! Tienes ${puntosAcumulados.toFixed(2)} pts acumulados.`;
        } else if (notaRequeridaRestante > 20) {
            estadoProyeccion = 'RIESGO_CRITICO';
            mensajeProyeccion = `Necesitarías ${notaRequeridaRestante.toFixed(2)}/20 en el ${pesoRestante}% restante (supera el máximo de 20).`;
        } else if (notaRequeridaRestante >= 14) {
            estadoProyeccion = 'EXIGENTE';
            mensajeProyeccion = `Necesitas al menos ${notaRequeridaRestante.toFixed(2)}/20 en el ${pesoRestante}% restante para aprobar.`;
        } else {
            estadoProyeccion = 'ALCANZABLE';
            mensajeProyeccion = `Necesitas ${notaRequeridaRestante.toFixed(2)}/20 en el ${pesoRestante}% restante para aprobar.`;
        }
    }

    return {
        ...curso,
        calculos: {
            puntos_acumulados: puntosAcumulados,
            peso_evaluado: Number(pesoEvaluado.toFixed(2)),
            peso_restante: Number(pesoRestante.toFixed(2)),
            puntos_faltantes: puntosFaltantes,
            nota_requerida_restante: notaRequeridaRestante,
            estado_proyeccion: estadoProyeccion,
            mensaje_proyeccion: mensajeProyeccion
        }
    };
}

// Validación de entrada para crear/actualizar asignatura
function validarDatosAsignatura(body) {
    const nombre_curso = String(body.nombre_curso || '').trim();
    const creditos = Number(body.creditos ?? 4);
    const nota_minima_aprobatoria = Number(body.nota_minima_aprobatoria ?? 11.5);
    const peso_parcial1 = Number(body.peso_parcial1 ?? 30);
    const peso_parcial2 = Number(body.peso_parcial2 ?? 30);
    const peso_final = Number(body.peso_final ?? 40);

    const parseNota = (val) => {
        if (val === undefined || val === null || String(val).trim() === '') return null;
        return Number(val);
    };

    const nota_parcial1 = parseNota(body.nota_parcial1);
    const nota_parcial2 = parseNota(body.nota_parcial2);
    const nota_final = parseNota(body.nota_final);

    if (!nombre_curso || nombre_curso.length > 120) {
        return { error: 'El nombre de la asignatura es obligatorio (máx. 120 caracteres).' };
    }
    if (!Number.isInteger(creditos) || creditos < 1 || creditos > 10) {
        return { error: 'Los créditos deben ser un número entero entre 1 y 10.' };
    }
    if (isNaN(nota_minima_aprobatoria) || nota_minima_aprobatoria < 1 || nota_minima_aprobatoria > 20) {
        return { error: 'La nota mínima aprobatoria debe estar entre 1 y 20.' };
    }

    const sumaPesos = Number((peso_parcial1 + peso_parcial2 + peso_final).toFixed(2));
    if (
        isNaN(peso_parcial1) || isNaN(peso_parcial2) || isNaN(peso_final) ||
        peso_parcial1 < 0 || peso_parcial2 < 0 || peso_final < 0 ||
        sumaPesos !== 100
    ) {
        return { error: `La suma de los pesos porcentuales debe ser exactamente 100% (actual: ${sumaPesos}%).` };
    }

    for (const [etiqueta, nota] of [
        ['Parcial 1', nota_parcial1],
        ['Parcial 2', nota_parcial2],
        ['Examen Final', nota_final]
    ]) {
        if (nota !== null && (isNaN(nota) || nota < 0 || nota > 20)) {
            return { error: `La calificación de ${etiqueta} debe estar entre 0 y 20 (vacía si está pendiente).` };
        }
    }

    return {
        datos: {
            nombre_curso,
            creditos,
            nota_minima_aprobatoria,
            peso_parcial1,
            nota_parcial1,
            peso_parcial2,
            nota_parcial2,
            peso_final,
            nota_final
        }
    };
}

// 1. Listar asignaturas (GET /api/asignaturas)
exports.getAsignaturas = async (req, res, next) => {
    try {
        const result = await db.query(
            `SELECT *
             FROM asignaturas
             WHERE usuario_id = $1
             ORDER BY id ASC`,
            [req.session.userId]
        );

        const asignaturasConCalculo = result.rows.map(calcularMetricasAsignatura);

        return res.status(200).json({
            status: 'success',
            data: asignaturasConCalculo
        });
    } catch (error) {
        next(error);
    }
};

// 2. Asignatura por id (GET /api/asignaturas/:id)
exports.getAsignaturaById = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'fail',
                message: 'El ID de la asignatura es inválido.'
            });
        }

        const result = await db.query(
            `SELECT *
             FROM asignaturas
             WHERE id = $1 AND usuario_id = $2`,
            [id, req.session.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: 'fail',
                message: 'Asignatura no encontrada.'
            });
        }

        return res.status(200).json({
            status: 'success',
            data: calcularMetricasAsignatura(result.rows[0])
        });
    } catch (error) {
        next(error);
    }
};

// 3. Crear asignatura (POST /api/asignaturas)
exports.createAsignatura = async (req, res, next) => {
    try {
        const validacion = validarDatosAsignatura(req.body);
        if (validacion.error) {
            return res.status(400).json({
                status: 'fail',
                message: validacion.error
            });
        }

        const d = validacion.datos;
        const result = await db.query(
            `INSERT INTO asignaturas (
                usuario_id, nombre_curso, creditos, nota_minima_aprobatoria,
                peso_parcial1, nota_parcial1,
                peso_parcial2, nota_parcial2,
                peso_final, nota_final
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING *`,
            [
                req.session.userId,
                d.nombre_curso,
                d.creditos,
                d.nota_minima_aprobatoria,
                d.peso_parcial1,
                d.nota_parcial1,
                d.peso_parcial2,
                d.nota_parcial2,
                d.peso_final,
                d.nota_final
            ]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Asignatura registrada y proyectada correctamente.',
            data: calcularMetricasAsignatura(result.rows[0])
        });
    } catch (error) {
        next(error);
    }
};

// 4. Actualizar asignatura y recalculo (PUT /api/asignaturas/:id)
exports.updateAsignatura = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'fail',
                message: 'El ID de la asignatura es inválido.'
            });
        }

        const validacion = validarDatosAsignatura(req.body);
        if (validacion.error) {
            return res.status(400).json({
                status: 'fail',
                message: validacion.error
            });
        }

        const d = validacion.datos;
        const result = await db.query(
            `UPDATE asignaturas
             SET nombre_curso = $1,
                 creditos = $2,
                 nota_minima_aprobatoria = $3,
                 peso_parcial1 = $4,
                 nota_parcial1 = $5,
                 peso_parcial2 = $6,
                 nota_parcial2 = $7,
                 peso_final = $8,
                 nota_final = $9
             WHERE id = $10 AND usuario_id = $11
             RETURNING *`,
            [
                d.nombre_curso,
                d.creditos,
                d.nota_minima_aprobatoria,
                d.peso_parcial1,
                d.nota_parcial1,
                d.peso_parcial2,
                d.nota_parcial2,
                d.peso_final,
                d.nota_final,
                id,
                req.session.userId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: 'fail',
                message: 'Asignatura no encontrada.'
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'Calificaciones y proyección actualizadas correctamente.',
            data: calcularMetricasAsignatura(result.rows[0])
        });
    } catch (error) {
        next(error);
    }
};

// 5. Eliminar asignatura (DELETE /api/asignaturas/:id)
exports.deleteAsignatura = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'fail',
                message: 'El ID de la asignatura es inválido.'
            });
        }

        const result = await db.query(
            `DELETE FROM asignaturas
             WHERE id = $1 AND usuario_id = $2
             RETURNING id, nombre_curso`,
            [id, req.session.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: 'fail',
                message: 'Asignatura no encontrada.'
            });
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


// 10. Catalogo de ing de sistemas (GET /api/asignaturas/catalogo)
// Devuelve los cursos oficiales con sus créditos y pesos preconfigurados desde PostgreSQL
const CATALOGO_RESPALDO_SISTEMAS = [
    // PRIMER AÑO - PRIMER SEMESTRE
    { id: 1, codigo: '2501101', ciclo: 'Primer Semestre', nombre_curso: 'Álgebra Lineal', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 30, peso_parcial2: 30, peso_final: 40 },
    { id: 2, codigo: '2501102', ciclo: 'Primer Semestre', nombre_curso: 'Estructuras Discretas I', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 30, peso_parcial2: 35, peso_final: 35 },
    { id: 3, codigo: '2501103', ciclo: 'Primer Semestre', nombre_curso: 'Introducción al Desarrollo de Software', creditos: 5, nota_minima_aprobatoria: 10.50, peso_parcial1: 30, peso_parcial2: 30, peso_final: 40 },
    { id: 4, codigo: '2501104', ciclo: 'Primer Semestre', nombre_curso: 'Introducción a la Ingeniería', creditos: 3, nota_minima_aprobatoria: 10.50, peso_parcial1: 33, peso_parcial2: 33, peso_final: 34 },
    { id: 5, codigo: '2501105', ciclo: 'Primer Semestre', nombre_curso: 'Relaciones Humanas en Empresas de Desarrollo de Software y Base Tecnológica', creditos: 2, nota_minima_aprobatoria: 10.50, peso_parcial1: 33, peso_parcial2: 33, peso_final: 34 },
    { id: 6, codigo: '2501106', ciclo: 'Primer Semestre', nombre_curso: 'Metodología del Trabajo Académico', creditos: 2, nota_minima_aprobatoria: 10.50, peso_parcial1: 30, peso_parcial2: 35, peso_final: 35 },
    { id: 7, codigo: '2501107', ciclo: 'Primer Semestre', nombre_curso: 'Matemática Básica', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 33, peso_parcial2: 33, peso_final: 34 },

    // PRIMER AÑO - SEGUNDO SEMESTRE
    { id: 8, codigo: '2501208', ciclo: 'Segundo Semestre', nombre_curso: 'Cálculo en una Variable', creditos: 5, nota_minima_aprobatoria: 10.50, peso_parcial1: 33, peso_parcial2: 33, peso_final: 34 },
    { id: 9, codigo: '2501209', ciclo: 'Segundo Semestre', nombre_curso: 'Estructuras Discretas II', creditos: 3, nota_minima_aprobatoria: 10.50, peso_parcial1: 30, peso_parcial2: 35, peso_final: 35 },
    { id: 10, codigo: '2501210', ciclo: 'Segundo Semestre', nombre_curso: 'Introducción al Desarrollo Web', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 30, peso_parcial2: 30, peso_final: 40 },
    { id: 11, codigo: '2501211', ciclo: 'Segundo Semestre', nombre_curso: 'Desarrollo de Software Orientado a Objetos', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 30, peso_parcial2: 30, peso_final: 40 },
    { id: 12, codigo: '2501212', ciclo: 'Segundo Semestre', nombre_curso: 'Lingüística, Comprensión y Redacción Académica', creditos: 3, nota_minima_aprobatoria: 10.50, peso_parcial1: 33, peso_parcial2: 33, peso_final: 34 },
    { id: 13, codigo: '2501213', ciclo: 'Segundo Semestre', nombre_curso: 'Realidad Nacional', creditos: 2, nota_minima_aprobatoria: 10.50, peso_parcial1: 33, peso_parcial2: 33, peso_final: 34 },
    { id: 14, codigo: '2501214', ciclo: 'Segundo Semestre', nombre_curso: 'Taller de Narrativa Digital', creditos: 3, nota_minima_aprobatoria: 10.50, peso_parcial1: 30, peso_parcial2: 35, peso_final: 35 }
];
exports.getCatalogoSistemas = async (req, res) => {
    try {
        const result = await db.query(
            'SELECT * FROM catalogo_cursos ORDER BY id ASC'
        );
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
