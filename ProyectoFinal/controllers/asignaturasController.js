const db = require('../db');

// ============================================================================
// CATÁLOGO OFICIAL DE CURSOS DE PRIMER AÑO (INGENIERÍA DE SISTEMAS)
// Incluye los 6 pesos porcentuales: Examen Teoría + Evaluación Continua en cada Fase
// ============================================================================
const CATALOGO_RESPALDO_SISTEMAS = [
    // PRIMER AÑO - PRIMER SEMESTRE
    { id: 1, codigo: '2501101', ciclo: 'Primer Semestre', nombre_curso: 'Álgebra Lineal', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 17, peso_continua1: 13, peso_parcial2: 17, peso_continua2: 13, peso_final: 23, peso_continua3: 17 },
    { id: 2, codigo: '2501102', ciclo: 'Primer Semestre', nombre_curso: 'Estructuras Discretas I', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 18, peso_continua1: 12, peso_parcial2: 20, peso_continua2: 15, peso_final: 20, peso_continua3: 15 },
    { id: 3, codigo: '2501103', ciclo: 'Primer Semestre', nombre_curso: 'Introducción al Desarrollo de Software', creditos: 5, nota_minima_aprobatoria: 10.50, peso_parcial1: 15, peso_continua1: 15, peso_parcial2: 15, peso_continua2: 15, peso_final: 20, peso_continua3: 20 },
    { id: 4, codigo: '2501104', ciclo: 'Primer Semestre', nombre_curso: 'Introducción a la Ingeniería', creditos: 3, nota_minima_aprobatoria: 10.50, peso_parcial1: 20, peso_continua1: 13, peso_parcial2: 20, peso_continua2: 13, peso_final: 20, peso_continua3: 14 },
    { id: 5, codigo: '2501105', ciclo: 'Primer Semestre', nombre_curso: 'Relaciones Humanas en Empresas de Desarrollo de Software y Base Tecnológica', creditos: 2, nota_minima_aprobatoria: 10.50, peso_parcial1: 15, peso_continua1: 18, peso_parcial2: 15, peso_continua2: 18, peso_final: 15, peso_continua3: 19 },
    { id: 6, codigo: '2501106', ciclo: 'Primer Semestre', nombre_curso: 'Metodología del Trabajo Académico', creditos: 2, nota_minima_aprobatoria: 10.50, peso_parcial1: 15, peso_continua1: 15, peso_parcial2: 18, peso_continua2: 17, peso_final: 18, peso_continua3: 17 },
    { id: 7, codigo: '2501107', ciclo: 'Primer Semestre', nombre_curso: 'Matemática Básica', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 20, peso_continua1: 13, peso_parcial2: 20, peso_continua2: 13, peso_final: 20, peso_continua3: 14 },

    // PRIMER AÑO - SEGUNDO SEMESTRE
    { id: 8, codigo: '2501208', ciclo: 'Segundo Semestre', nombre_curso: 'Cálculo en una Variable', creditos: 5, nota_minima_aprobatoria: 10.50, peso_parcial1: 20, peso_continua1: 13, peso_parcial2: 20, peso_continua2: 13, peso_final: 20, peso_continua3: 14 },
    { id: 9, codigo: '2501209', ciclo: 'Segundo Semestre', nombre_curso: 'Estructuras Discretas II', creditos: 3, nota_minima_aprobatoria: 10.50, peso_parcial1: 18, peso_continua1: 12, peso_parcial2: 20, peso_continua2: 15, peso_final: 20, peso_continua3: 15 },
    { id: 10, codigo: '2501210', ciclo: 'Segundo Semestre', nombre_curso: 'Introducción al Desarrollo Web', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 15, peso_continua1: 15, peso_parcial2: 15, peso_continua2: 15, peso_final: 20, peso_continua3: 20 },
    { id: 11, codigo: '2501211', ciclo: 'Segundo Semestre', nombre_curso: 'Desarrollo de Software Orientado a Objetos', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 15, peso_continua1: 15, peso_parcial2: 15, peso_continua2: 15, peso_final: 20, peso_continua3: 20 },
    { id: 12, codigo: '2501212', ciclo: 'Segundo Semestre', nombre_curso: 'Lingüística, Comprensión y Redacción Académica', creditos: 3, nota_minima_aprobatoria: 10.50, peso_parcial1: 18, peso_continua1: 15, peso_parcial2: 18, peso_continua2: 15, peso_final: 18, peso_continua3: 16 },
    { id: 13, codigo: '2501213', ciclo: 'Segundo Semestre', nombre_curso: 'Realidad Nacional', creditos: 2, nota_minima_aprobatoria: 10.50, peso_parcial1: 18, peso_continua1: 15, peso_parcial2: 18, peso_continua2: 15, peso_final: 18, peso_continua3: 16 },
    { id: 14, codigo: '2501214', ciclo: 'Segundo Semestre', nombre_curso: 'Taller de Narrativa Digital', creditos: 3, nota_minima_aprobatoria: 10.50, peso_parcial1: 15, peso_continua1: 15, peso_parcial2: 18, peso_continua2: 17, peso_final: 18, peso_continua3: 17 }
];

// ============================================================================
// FUNCIÓN AUXILIAR: CÁLCULO DE PROMEDIO PONDERADO Y PROYECCIÓN (6 RUBROS)
// Evalúa los 3 Exámenes Parciales + las 3 Evaluaciones Continuas (Suma = 100%)
// ============================================================================
function calcularMetricasAsignatura(curso) {
    const notaMinima = Number(curso.nota_minima_aprobatoria ?? 10.5);

    const rubros = [
        { peso: Number(curso.peso_parcial1 || 0), nota: curso.nota_parcial1 !== null && curso.nota_parcial1 !== undefined ? Number(curso.nota_parcial1) : null },
        { peso: Number(curso.peso_continua1 || 0), nota: curso.nota_continua1 !== null && curso.nota_continua1 !== undefined ? Number(curso.nota_continua1) : null },
        { peso: Number(curso.peso_parcial2 || 0), nota: curso.nota_parcial2 !== null && curso.nota_parcial2 !== undefined ? Number(curso.nota_parcial2) : null },
        { peso: Number(curso.peso_continua2 || 0), nota: curso.nota_continua2 !== null && curso.nota_continua2 !== undefined ? Number(curso.nota_continua2) : null },
        { peso: Number(curso.peso_final || 0), nota: curso.nota_final !== null && curso.nota_final !== undefined ? Number(curso.nota_final) : null },
        { peso: Number(curso.peso_continua3 || 0), nota: curso.nota_continua3 !== null && curso.nota_continua3 !== undefined ? Number(curso.nota_continua3) : null }
    ];

    let puntosAcumulados = 0;
    let pesoEvaluado = 0;
    let pesoRestante = 0;

    rubros.forEach((r) => {
        if (r.nota !== null) {
            puntosAcumulados += r.nota * (r.peso / 100);
            pesoEvaluado += r.peso;
        } else {
            pesoRestante += r.peso;
        }
    });

    puntosAcumulados = Number(puntosAcumulados.toFixed(2));
    const puntosFaltantes = Number(Math.max(0, notaMinima - puntosAcumulados).toFixed(2));

    let notaRequeridaRestante = 0;
    let estadoProyeccion = '';
    let mensajeProyeccion = '';

    if (pesoRestante === 0) {
        if (puntosAcumulados >= notaMinima) {
            estadoProyeccion = 'APROBADO';
            mensajeProyeccion = `Asignatura aprobada con promedio final de ${puntosAcumulados.toFixed(2)}.`;
        } else {
            estadoProyeccion = 'DESAPROBADO';
            mensajeProyeccion = `Asignatura finalizada con ${puntosAcumulados.toFixed(2)} (requería ${notaMinima.toFixed(2)}).`;
        }
    } else {
        const requeridaRaw = (notaMinima - puntosAcumulados) / (pesoRestante / 100);
        notaRequeridaRestante = Number(Math.max(0, requeridaRaw).toFixed(2));

        if (requeridaRaw <= 0) {
            estadoProyeccion = 'APROBADO_ASEGURADO';
            mensajeProyeccion = `¡Ya aseguraste aprobar! Tienes ${puntosAcumulados.toFixed(2)} pts acumulados.`;
        } else if (notaRequeridaRestante > 20) {
            estadoProyeccion = 'RIESGO_CRITICO';
            mensajeProyeccion = `Necesitarías ${notaRequeridaRestante.toFixed(2)}/20 en el ${pesoRestante}% restante (supera 20).`;
        } else if (notaRequeridaRestante >= 14) {
            estadoProyeccion = 'EXIGENTE';
            mensajeProyeccion = `Necesitas promediar ${notaRequeridaRestante.toFixed(2)}/20 en el ${pesoRestante}% restante (Exámenes/Continuas pendientes).`;
        } else {
            estadoProyeccion = 'ALCANZABLE';
            mensajeProyeccion = `Necesitas promediar ${notaRequeridaRestante.toFixed(2)}/20 en el ${pesoRestante}% restante (Exámenes/Continuas pendientes).`;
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

// Validación de entrada para crear/actualizar asignatura con los 6 pesos y 6 notas
function validarDatosAsignatura(body) {
    const nombre_curso = String(body.nombre_curso || '').trim();
    const creditos = Number(body.creditos ?? 4);
    const nota_minima_aprobatoria = Number(body.nota_minima_aprobatoria ?? 10.5);

    const peso_parcial1 = Number(body.peso_parcial1 ?? 17);
    const peso_continua1 = Number(body.peso_continua1 ?? 13);
    const peso_parcial2 = Number(body.peso_parcial2 ?? 17);
    const peso_continua2 = Number(body.peso_continua2 ?? 13);
    const peso_final = Number(body.peso_final ?? 23);
    const peso_continua3 = Number(body.peso_continua3 ?? 17);

    const parseNota = (val) => {
        if (val === undefined || val === null || String(val).trim() === '') return null;
        return Number(val);
    };

    const nota_parcial1 = parseNota(body.nota_parcial1);
    const nota_continua1 = parseNota(body.nota_continua1);
    const nota_parcial2 = parseNota(body.nota_parcial2);
    const nota_continua2 = parseNota(body.nota_continua2);
    const nota_final = parseNota(body.nota_final);
    const nota_continua3 = parseNota(body.nota_continua3);

    if (!nombre_curso || nombre_curso.length > 120) {
        return { error: 'El nombre de la asignatura es obligatorio (máx. 120 caracteres).' };
    }
    if (!Number.isInteger(creditos) || creditos < 1 || creditos > 10) {
        return { error: 'Los créditos deben ser un número entero entre 1 y 10.' };
    }
    if (isNaN(nota_minima_aprobatoria) || nota_minima_aprobatoria < 1 || nota_minima_aprobatoria > 20) {
        return { error: 'La nota mínima aprobatoria debe estar entre 1 y 20.' };
    }

    const listaPesos = [peso_parcial1, peso_continua1, peso_parcial2, peso_continua2, peso_final, peso_continua3];
    const sumaPesos = Number(listaPesos.reduce((acc, p) => acc + p, 0).toFixed(2));

    if (listaPesos.some((p) => isNaN(p) || p < 0) || sumaPesos !== 100) {
        return { error: `La suma de los 6 pesos (Exámenes Teoría + Evaluaciones Continuas) debe ser exactamente 100% (actual: ${sumaPesos}%).` };
    }

    for (const [etiqueta, nota] of [
        ['Examen Parcial 1', nota_parcial1],
        ['Continua 1', nota_continua1],
        ['Examen Parcial 2', nota_parcial2],
        ['Continua 2', nota_continua2],
        ['Examen 3ra Fase', nota_final],
        ['Continua 3', nota_continua3]
    ]) {
        if (nota !== null && (isNaN(nota) || nota < 0 || nota > 20)) {
            return { error: `La calificación de ${etiqueta} debe estar entre 0 y 20 (o dejarse vacía si está pendiente).` };
        }
    }

    return {
        datos: {
            nombre_curso,
            creditos,
            nota_minima_aprobatoria,
            peso_parcial1,
            nota_parcial1,
            peso_continua1,
            nota_continua1,
            peso_parcial2,
            nota_parcial2,
            peso_continua2,
            nota_continua2,
            peso_final,
            nota_final,
            peso_continua3,
            nota_continua3
        }
    };
}

// ============================================================================
// 0. OBTENER CATÁLOGO DE CURSOS DE INGENIERÍA DE SISTEMAS (GET /api/asignaturas/catalogo)
// ============================================================================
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

// ============================================================================
// 1. LISTAR TODAS LAS ASIGNATURAS DEL USUARIO (GET /api/asignaturas)
// ============================================================================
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

// ============================================================================
// 2. OBTENER UNA ASIGNATURA POR ID (GET /api/asignaturas/:id)
// ============================================================================
exports.getAsignaturaById = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'fail',
                message: 'El ID de la asignatura debe ser un entero positivo.'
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

// ============================================================================
// 3. CREAR NUEVA ASIGNATURA (POST /api/asignaturas)
// ============================================================================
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
                peso_parcial1, nota_parcial1, peso_continua1, nota_continua1,
                peso_parcial2, nota_parcial2, peso_continua2, nota_continua2,
                peso_final, nota_final, peso_continua3, nota_continua3
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
            RETURNING *`,
            [
                req.session.userId,
                d.nombre_curso,
                d.creditos,
                d.nota_minima_aprobatoria,
                d.peso_parcial1,
                d.nota_parcial1,
                d.peso_continua1,
                d.nota_continua1,
                d.peso_parcial2,
                d.nota_parcial2,
                d.peso_continua2,
                d.nota_continua2,
                d.peso_final,
                d.nota_final,
                d.peso_continua3,
                d.nota_continua3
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

// ============================================================================
// 4. ACTUALIZAR ASIGNATURA Y RECALCULAR PROYECCIÓN (PUT /api/asignaturas/:id)
// ============================================================================
exports.updateAsignatura = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'fail',
                message: 'El ID de la asignatura debe ser un entero positivo.'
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
                 peso_continua1 = $6,
                 nota_continua1 = $7,
                 peso_parcial2 = $8,
                 nota_parcial2 = $9,
                 peso_continua2 = $10,
                 nota_continua2 = $11,
                 peso_final = $12,
                 nota_final = $13,
                 peso_continua3 = $14,
                 nota_continua3 = $15
             WHERE id = $16 AND usuario_id = $17
             RETURNING *`,
            [
                d.nombre_curso,
                d.creditos,
                d.nota_minima_aprobatoria,
                d.peso_parcial1,
                d.nota_parcial1,
                d.peso_continua1,
                d.nota_continua1,
                d.peso_parcial2,
                d.nota_parcial2,
                d.peso_continua2,
                d.nota_continua2,
                d.peso_final,
                d.nota_final,
                d.peso_continua3,
                d.nota_continua3,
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

// ============================================================================
// 5. ELIMINAR ASIGNATURA (DELETE /api/asignaturas/:id)
// ============================================================================
exports.deleteAsignatura = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'fail',
                message: 'El ID de la asignatura debe ser un entero positivo.'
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
