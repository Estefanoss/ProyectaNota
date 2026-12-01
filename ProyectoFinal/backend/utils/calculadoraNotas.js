const CARRERAS_INGENIERIA_UNSA = [
    'Ingeniería de Sistemas',
    'Ingeniería Civil',
    'Ingeniería Industrial',
    'Ingeniería Electrónica',
    'Ingeniería Mecánica',
    'Ingeniería Eléctrica',
    'Ingeniería de Telecomunicaciones',
    'Ingeniería Química'
];

const CATALOGO_RESPALDO_SISTEMAS = [
    { id: 1, codigo: '2501101', ciclo: 'Primer Semestre', nombre_curso: 'Álgebra Lineal', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 17, peso_continua1: 13, peso_parcial2: 17, peso_continua2: 13, peso_final: 23, peso_continua3: 17 },
    { id: 2, codigo: '2501102', ciclo: 'Primer Semestre', nombre_curso: 'Estructuras Discretas I', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 18, peso_continua1: 12, peso_parcial2: 20, peso_continua2: 15, peso_final: 20, peso_continua3: 15 },
    { id: 3, codigo: '2501103', ciclo: 'Primer Semestre', nombre_curso: 'Introducción al Desarrollo de Software', creditos: 5, nota_minima_aprobatoria: 10.50, peso_parcial1: 15, peso_continua1: 15, peso_parcial2: 15, peso_continua2: 15, peso_final: 20, peso_continua3: 20 },
    { id: 4, codigo: '2501104', ciclo: 'Primer Semestre', nombre_curso: 'Introducción a la Ingeniería', creditos: 3, nota_minima_aprobatoria: 10.50, peso_parcial1: 20, peso_continua1: 13, peso_parcial2: 20, peso_continua2: 13, peso_final: 20, peso_continua3: 14 },
    { id: 5, codigo: '2501105', ciclo: 'Primer Semestre', nombre_curso: 'Relaciones Humanas en Empresas de Desarrollo de Software y Base Tecnológica', creditos: 2, nota_minima_aprobatoria: 10.50, peso_parcial1: 15, peso_continua1: 18, peso_parcial2: 15, peso_continua2: 18, peso_final: 15, peso_continua3: 19 },
    { id: 6, codigo: '2501106', ciclo: 'Primer Semestre', nombre_curso: 'Metodología del Trabajo Académico', creditos: 2, nota_minima_aprobatoria: 10.50, peso_parcial1: 15, peso_continua1: 15, peso_parcial2: 18, peso_continua2: 17, peso_final: 18, peso_continua3: 17 },
    { id: 7, codigo: '2501107', ciclo: 'Primer Semestre', nombre_curso: 'Matemática Básica', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 20, peso_continua1: 13, peso_parcial2: 20, peso_continua2: 13, peso_final: 20, peso_continua3: 14 },
    { id: 8, codigo: '2501208', ciclo: 'Segundo Semestre', nombre_curso: 'Cálculo en una Variable', creditos: 5, nota_minima_aprobatoria: 10.50, peso_parcial1: 20, peso_continua1: 13, peso_parcial2: 20, peso_continua2: 13, peso_final: 20, peso_continua3: 14 },
    { id: 9, codigo: '2501209', ciclo: 'Segundo Semestre', nombre_curso: 'Estructuras Discretas II', creditos: 3, nota_minima_aprobatoria: 10.50, peso_parcial1: 18, peso_continua1: 12, peso_parcial2: 20, peso_continua2: 15, peso_final: 20, peso_continua3: 15 },
    { id: 10, codigo: '2501210', ciclo: 'Segundo Semestre', nombre_curso: 'Introducción al Desarrollo Web', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 15, peso_continua1: 15, peso_parcial2: 15, peso_continua2: 15, peso_final: 20, peso_continua3: 20 },
    { id: 11, codigo: '2501211', ciclo: 'Segundo Semestre', nombre_curso: 'Desarrollo de Software Orientado a Objetos', creditos: 4, nota_minima_aprobatoria: 10.50, peso_parcial1: 15, peso_continua1: 15, peso_parcial2: 15, peso_continua2: 15, peso_final: 20, peso_continua3: 20 },
    { id: 12, codigo: '2501212', ciclo: 'Segundo Semestre', nombre_curso: 'Lingüística, Comprensión y Redacción Académica', creditos: 3, nota_minima_aprobatoria: 10.50, peso_parcial1: 18, peso_continua1: 15, peso_parcial2: 18, peso_continua2: 15, peso_final: 18, peso_continua3: 16 },
    { id: 13, codigo: '2501213', ciclo: 'Segundo Semestre', nombre_curso: 'Realidad Nacional', creditos: 2, nota_minima_aprobatoria: 10.50, peso_parcial1: 18, peso_continua1: 15, peso_parcial2: 18, peso_continua2: 15, peso_final: 18, peso_continua3: 16 },
    { id: 14, codigo: '2501214', ciclo: 'Segundo Semestre', nombre_curso: 'Taller de Narrativa Digital', creditos: 3, nota_minima_aprobatoria: 10.50, peso_parcial1: 15, peso_continua1: 15, peso_parcial2: 18, peso_continua2: 17, peso_final: 18, peso_continua3: 17 }
];

function parseNotaOpcional(val) {
    if (val === undefined || val === null || String(val).trim() === '') return null;
    const n = Number(val);
    return Number.isNaN(n) ? NaN : n;
}

function calcularMetricasCurso(registro) {
    const notaMinima = Number(registro.nota_minima_aprobatoria ?? 10.5);

    const rubros = [
        { campo: 'parcial1', peso: Number(registro.peso_parcial1 || 0), nota: parseNotaOpcional(registro.nota_parcial1) },
        { campo: 'continua1', peso: Number(registro.peso_continua1 || 0), nota: parseNotaOpcional(registro.nota_continua1) },
        { campo: 'parcial2', peso: Number(registro.peso_parcial2 || 0), nota: parseNotaOpcional(registro.nota_parcial2) },
        { campo: 'continua2', peso: Number(registro.peso_continua2 || 0), nota: parseNotaOpcional(registro.nota_continua2) },
        { campo: 'final', peso: Number(registro.peso_final || 0), nota: parseNotaOpcional(registro.nota_final) },
        { campo: 'continua3', peso: Number(registro.peso_continua3 || 0), nota: parseNotaOpcional(registro.nota_continua3) }
    ];

    let puntosAcumulados = 0;
    let pesoEvaluado = 0;
    let pesoRestante = 0;

    rubros.forEach((r) => {
        if (r.nota !== null && !Number.isNaN(r.nota)) {
            puntosAcumulados += r.nota * (r.peso / 100);
            pesoEvaluado += r.peso;
        } else {
            pesoRestante += r.peso;
        }
    });

    puntosAcumulados = Number(puntosAcumulados.toFixed(2));
    const puntosFaltantes = Number(Math.max(0, notaMinima - puntosAcumulados).toFixed(2));
    const promedioActualSobreEvaluado = pesoEvaluado > 0
        ? Number(((puntosAcumulados / (pesoEvaluado / 100))).toFixed(2))
        : 0;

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
            mensajeProyeccion = `Necesitarías ${notaRequeridaRestante.toFixed(2)}/20 en el ${pesoRestante.toFixed(0)}% restante (supera 20).`;
        } else if (notaRequeridaRestante >= 14) {
            estadoProyeccion = 'EXIGENTE';
            mensajeProyeccion = `Necesitas promediar ${notaRequeridaRestante.toFixed(2)}/20 en el ${pesoRestante.toFixed(0)}% restante (Exámenes/Continuas pendientes).`;
        } else {
            estadoProyeccion = 'ALCANZABLE';
            mensajeProyeccion = `Necesitas promediar ${notaRequeridaRestante.toFixed(2)}/20 en el ${pesoRestante.toFixed(0)}% restante (Exámenes/Continuas pendientes).`;
        }
    }

    return {
        ...registro,
        calculos: {
            puntos_acumulados: puntosAcumulados,
            promedio_evaluado: promedioActualSobreEvaluado,
            peso_evaluado: Number(pesoEvaluado.toFixed(2)),
            peso_restante: Number(pesoRestante.toFixed(2)),
            puntos_faltantes: puntosFaltantes,
            nota_requerida_restante: notaRequeridaRestante,
            estado_proyeccion: estadoProyeccion,
            mensaje_proyeccion: mensajeProyeccion
        }
    };
}

function validarPesos(body) {
    const peso_parcial1 = Number(body.peso_parcial1 ?? 17);
    const peso_continua1 = Number(body.peso_continua1 ?? 13);
    const peso_parcial2 = Number(body.peso_parcial2 ?? 17);
    const peso_continua2 = Number(body.peso_continua2 ?? 13);
    const peso_final = Number(body.peso_final ?? 23);
    const peso_continua3 = Number(body.peso_continua3 ?? 17);

    const pesos = [peso_parcial1, peso_continua1, peso_parcial2, peso_continua2, peso_final, peso_continua3];
    const suma = Number(pesos.reduce((acc, p) => acc + p, 0).toFixed(2));

    if (pesos.some((p) => Number.isNaN(p) || p < 0 || p > 100) || suma !== 100) {
        return { error: `La suma de los 6 pesos (Exámenes Teoría + Evaluaciones Continuas) debe ser exactamente 100% (actual: ${suma}%).` };
    }

    return {
        pesos: {
            peso_parcial1,
            peso_continua1,
            peso_parcial2,
            peso_continua2,
            peso_final,
            peso_continua3
        }
    };
}

function validarNotasSeisFases(body) {
    const notas = {
        nota_parcial1: parseNotaOpcional(body.nota_parcial1),
        nota_continua1: parseNotaOpcional(body.nota_continua1),
        nota_parcial2: parseNotaOpcional(body.nota_parcial2),
        nota_continua2: parseNotaOpcional(body.nota_continua2),
        nota_final: parseNotaOpcional(body.nota_final),
        nota_continua3: parseNotaOpcional(body.nota_continua3)
    };

    const etiquetas = {
        nota_parcial1: 'Examen Parcial 1',
        nota_continua1: 'Evaluación Continua 1',
        nota_parcial2: 'Examen Parcial 2',
        nota_continua2: 'Evaluación Continua 2',
        nota_final: 'Examen 3ra Fase / Final',
        nota_continua3: 'Evaluación Continua 3'
    };

    for (const [key, val] of Object.entries(notas)) {
        if (val !== null && (Number.isNaN(val) || val < 0 || val > 20)) {
            return { error: `La calificación de ${etiquetas[key]} debe estar entre 0 y 20 (o dejarse vacía).` };
        }
    }

    return { notas };
}

module.exports = {
    CARRERAS_INGENIERIA_UNSA,
    CATALOGO_RESPALDO_SISTEMAS,
    parseNotaOpcional,
    calcularMetricasCurso,
    validarPesos,
    validarNotasSeisFases
};
