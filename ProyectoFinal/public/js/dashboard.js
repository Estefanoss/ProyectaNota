// ============================================================================
// CLIENTE FRONTEND FULL STACK (Fetch API + Simulador de 6 Rubros: Exámenes + Continuas)
// ============================================================================

const courseForm = document.getElementById('courseForm');
const coursesTableBody = document.getElementById('coursesTableBody');
const globalAlert = document.getElementById('globalAlert');
const formTitle = document.getElementById('formTitle');
const btnSaveCourse = document.getElementById('btnSaveCourse');
const btnCancelEdit = document.getElementById('btnCancelEdit');
const btnRefresh = document.getElementById('btnRefresh');
const btnLogout = document.getElementById('btnLogout');
const selectorCatalogoSistemas = document.getElementById('selectorCatalogoSistemas');

let listaAsignaturasCache = [];
let catalogoCursosSistemas = [];

function mostrarMensaje(texto, tipo = 'success') {
    globalAlert.textContent = texto;
    globalAlert.className = `alert alert-${tipo}`;
    setTimeout(() => {
        globalAlert.className = 'alert d-none';
    }, 4500);
}

// Función genérica para peticiones HTTP con Fetch API y control de sesión 401
async function peticionAPI(url, opciones = {}) {
    const response = await fetch(url, {
        credentials: 'same-origin',
        ...opciones,
        headers: {
            ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
            ...opciones.headers
        }
    });

    const payload = await response.json().catch(() => ({}));

    if (response.status === 401) {
        window.location.replace('/');
        throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.');
    }

    if (!response.ok) {
        throw new Error(payload.message || 'Error al procesar la solicitud en el servidor.');
    }

    return payload;
}

// 1. Cargar perfil del estudiante autenticado
async function cargarPerfilUsuario() {
    try {
        const res = await peticionAPI('/api/perfil');
        const user = res.data;
        document.getElementById('userNameDisplay').textContent = user.nombre;
        document.getElementById('userMetaDisplay').textContent = `${user.carrera} · ${user.email}`;
    } catch (error) {
        console.error(error);
    }
}

// 2. Cargar el catálogo de cursos de 1.° Año de Ingeniería de Sistemas (con Examen + Continua)
async function cargarCatalogoSistemas() {
    if (!selectorCatalogoSistemas) return;
    try {
        const res = await peticionAPI('/api/asignaturas/catalogo');
        catalogoCursosSistemas = res.data || [];

        const ciclosMap = {};
        catalogoCursosSistemas.forEach((curso) => {
            if (!ciclosMap[curso.ciclo]) {
                ciclosMap[curso.ciclo] = [];
            }
            ciclosMap[curso.ciclo].push(curso);
        });

        selectorCatalogoSistemas.innerHTML = '<option value="">-- Selecciona un curso del Plan de Estudios o personaliza --</option>';

        Object.keys(ciclosMap).forEach((nombreCiclo) => {
            const optgroup = document.createElement('optgroup');
            optgroup.label = `Primer Año · ${nombreCiclo}`;

            ciclosMap[nombreCiclo].forEach((c) => {
                const f1 = Number(c.peso_parcial1) + Number(c.peso_continua1);
                const f2 = Number(c.peso_parcial2) + Number(c.peso_continua2);
                const f3 = Number(c.peso_final) + Number(c.peso_continua3);

                const option = document.createElement('option');
                option.value = c.codigo;
                option.textContent = `${c.codigo} - ${c.nombre_curso} (${c.creditos} créd. | F1:${f1}% [Ex:${Number(c.peso_parcial1)}%+EC:${Number(c.peso_continua1)}%] · F2:${f2}% · F3:${f3}%)`;
                optgroup.appendChild(option);
            });

            selectorCatalogoSistemas.appendChild(optgroup);
        });
    } catch (error) {
        console.error('Error cargando catálogo de Ingeniería de Sistemas:', error);
    }
}

// Autocompletar los 6 pesos (Examen Teoría + Evaluación Continua) al seleccionar un curso
if (selectorCatalogoSistemas) {
    selectorCatalogoSistemas.addEventListener('change', (e) => {
        const codigoSeleccionado = e.target.value;
        if (!codigoSeleccionado) return;

        const cursoPlantilla = catalogoCursosSistemas.find((c) => c.codigo === codigoSeleccionado);
        if (!cursoPlantilla) return;

        document.getElementById('nombre_curso').value = cursoPlantilla.nombre_curso;
        document.getElementById('creditos').value = cursoPlantilla.creditos;
        document.getElementById('nota_minima_aprobatoria').value = Number(cursoPlantilla.nota_minima_aprobatoria);

        document.getElementById('peso_parcial1').value = Number(cursoPlantilla.peso_parcial1);
        document.getElementById('peso_continua1').value = Number(cursoPlantilla.peso_continua1);
        document.getElementById('peso_parcial2').value = Number(cursoPlantilla.peso_parcial2);
        document.getElementById('peso_continua2').value = Number(cursoPlantilla.peso_continua2);
        document.getElementById('peso_final').value = Number(cursoPlantilla.peso_final);
        document.getElementById('peso_continua3').value = Number(cursoPlantilla.peso_continua3);

        actualizarSimuladorEnVivo();
    });
}

// 3. Simulador Matemático en Tiempo Real en el Formulario (6 Rubros: 3 Exámenes + 3 Continuas)
function actualizarSimuladorEnVivo() {
    const minAprobatoria = Number(document.getElementById('nota_minima_aprobatoria').value) || 10.5;

    const pEx1 = Number(document.getElementById('peso_parcial1').value) || 0;
    const pEc1 = Number(document.getElementById('peso_continua1').value) || 0;
    const pEx2 = Number(document.getElementById('peso_parcial2').value) || 0;
    const pEc2 = Number(document.getElementById('peso_continua2').value) || 0;
    const pEx3 = Number(document.getElementById('peso_final').value) || 0;
    const pEc3 = Number(document.getElementById('peso_continua3').value) || 0;

    // Actualizar subtotales visuales por Fase
    document.getElementById('subtotalFase1').textContent = `Total Fase 1: ${Number((pEx1 + pEc1).toFixed(1))}%`;
    document.getElementById('subtotalFase2').textContent = `Total Fase 2: ${Number((pEx2 + pEc2).toFixed(1))}%`;
    document.getElementById('subtotalFase3').textContent = `Total Fase 3: ${Number((pEx3 + pEc3).toFixed(1))}%`;

    const valNota = (id) => {
        const raw = document.getElementById(id).value.trim();
        return raw === '' ? null : Number(raw);
    };

    const rubros = [
        { peso: pEx1, nota: valNota('nota_parcial1') },
        { peso: pEc1, nota: valNota('nota_continua1') },
        { peso: pEx2, nota: valNota('nota_parcial2') },
        { peso: pEc2, nota: valNota('nota_continua2') },
        { peso: pEx3, nota: valNota('nota_final') },
        { peso: pEc3, nota: valNota('nota_continua3') }
    ];

    const sumaPesos = Number((pEx1 + pEc1 + pEx2 + pEc2 + pEx3 + pEc3).toFixed(2));
    const badgePesos = document.getElementById('liveSumaPesos');
    badgePesos.textContent = `Suma Total: ${sumaPesos}%`;
    badgePesos.className = sumaPesos === 100 ? 'badge bg-primary' : 'badge bg-danger';

    let acumulados = 0;
    let pesoRestante = 0;

    rubros.forEach((r) => {
        if (r.nota !== null) {
            acumulados += r.nota * (r.peso / 100);
        } else {
            pesoRestante += r.peso;
        }
    });

    document.getElementById('livePuntosAcumulados').textContent = acumulados.toFixed(2);
    document.getElementById('liveMetaNota').textContent = minAprobatoria.toFixed(2);

    const textoEl = document.getElementById('liveProyeccionTexto');

    if (sumaPesos !== 100) {
        textoEl.textContent = 'Ajusta los porcentajes para que los 6 rubros (Exámenes + Continuas) sumen exactamente 100%.';
        textoEl.className = 'small fw-semibold text-danger';
        return;
    }

    if (pesoRestante === 0) {
        if (acumulados >= minAprobatoria) {
            textoEl.textContent = `¡Asignatura aprobada! Promedio ponderado final: ${acumulados.toFixed(2)}.`;
            textoEl.className = 'small fw-semibold text-success';
        } else {
            textoEl.textContent = `Asignatura desaprobada con ${acumulados.toFixed(2)} (faltaron ${(minAprobatoria - acumulados).toFixed(2)} pts).`;
            textoEl.className = 'small fw-semibold text-danger';
        }
    } else {
        const requerida = (minAprobatoria - acumulados) / (pesoRestante / 100);
        if (requerida <= 0) {
            textoEl.textContent = `¡Ya aprobaste matemáticamente! Tienes ${acumulados.toFixed(2)} pts asegurados.`;
            textoEl.className = 'small fw-semibold text-success';
        } else if (requerida > 20) {
            textoEl.textContent = `Riesgo crítico: necesitarías ${requerida.toFixed(2)}/20 en el ${pesoRestante}% restante.`;
            textoEl.className = 'small fw-semibold text-danger';
        } else {
            textoEl.textContent = `Proyección: Necesitas promediar al menos ${requerida.toFixed(2)} / 20 en el ${pesoRestante}% restante.`;
            textoEl.className = 'small fw-semibold text-primary';
        }
    }
}

document.querySelectorAll('.calc-input').forEach((input) => {
    input.addEventListener('input', actualizarSimuladorEnVivo);
});

// 4. Cargar asignaturas desde PostgreSQL y actualizar KPIs y Tabla
async function cargarAsignaturas() {
    try {
        const res = await peticionAPI('/api/asignaturas');
        listaAsignaturasCache = res.data || [];
        renderizarTabla(listaAsignaturasCache);
        actualizarKPIs(listaAsignaturasCache);
    } catch (error) {
        mostrarMensaje(error.message, 'danger');
    }
}

function actualizarKPIs(cursos) {
    const totalCursos = cursos.length;
    let totalCreditos = 0;
    let sumaPonderadaSemestre = 0;
    let aprobados = 0;
    let pendientes = 0;

    cursos.forEach((c) => {
        const cred = Number(c.creditos);
        const acum = Number(c.calculos.puntos_acumulados);
        totalCreditos += cred;
        sumaPonderadaSemestre += acum * cred;

        const est = c.calculos.estado_proyeccion;
        if (est === 'APROBADO' || est === 'APROBADO_ASEGURADO') {
            aprobados++;
        } else {
            pendientes++;
        }
    });

    const promedioSemestre = totalCreditos > 0 ? (sumaPonderadaSemestre / totalCreditos).toFixed(2) : '0.00';

    document.getElementById('kpiTotalCursos').textContent = totalCursos;
    document.getElementById('kpiTotalCreditos').textContent = `${totalCreditos} créditos inscritos`;
    document.getElementById('kpiPromedioSemestre').textContent = promedioSemestre;
    document.getElementById('kpiCursosAprobados').textContent = aprobados;
    document.getElementById('kpiCursosPendientes').textContent = pendientes;
}

function obtenerBadgeEstado(estado) {
    switch (estado) {
        case 'APROBADO':
        case 'APROBADO_ASEGURADO':
            return { clase: 'bg-success', etiqueta: 'Aprobado' };
        case 'ALCANZABLE':
            return { clase: 'bg-primary', etiqueta: 'Meta Alcanzable' };
        case 'EXIGENTE':
            return { clase: 'bg-warning text-dark', etiqueta: 'Meta Exigente' };
        case 'RIESGO_CRITICO':
        case 'DESAPROBADO':
            return { clase: 'bg-danger', etiqueta: 'En Riesgo / Desaprobado' };
        default:
            return { clase: 'bg-secondary', etiqueta: 'En curso' };
    }
}

function renderizarTabla(cursos) {
    coursesTableBody.replaceChildren();

    if (cursos.length === 0) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 5;
        td.className = 'text-center py-4 text-secondary';
        td.textContent = 'Aún no has registrado asignaturas. Elige un curso de 1.° Año en el formulario izquierdo para simular tus notas.';
        tr.appendChild(td);
        coursesTableBody.appendChild(tr);
        return;
    }

    cursos.forEach((curso) => {
        const tr = document.createElement('tr');

        // Columna 1: Curso y Créditos
        const tdCurso = document.createElement('td');
        tdCurso.className = 'ps-3';
        const divNombre = document.createElement('div');
        divNombre.className = 'fw-bold text-dark';
        divNombre.textContent = curso.nombre_curso;
        const divMeta = document.createElement('div');
        divMeta.className = 'text-secondary small';
        divMeta.textContent = `${curso.creditos} créd. · Mín. aprobatoria: ${Number(curso.nota_minima_aprobatoria).toFixed(1)}`;
        tdCurso.append(divNombre, divMeta);

        // Columna 2: Desglose de las 3 Fases (Examen + Continua)
        const tdNotas = document.createElement('td');
        tdNotas.className = 'small';
        const fmt = (nota, peso) => `${nota !== null && nota !== undefined ? Number(nota).toFixed(1) : 'Pend.'} (${Number(peso).toFixed(0)}%)`;

        const divF1 = document.createElement('div');
        divF1.textContent = `F1: Ex ${fmt(curso.nota_parcial1, curso.peso_parcial1)} | EC ${fmt(curso.nota_continua1, curso.peso_continua1)}`;
        const divF2 = document.createElement('div');
        divF2.textContent = `F2: Ex ${fmt(curso.nota_parcial2, curso.peso_parcial2)} | EC ${fmt(curso.nota_continua2, curso.peso_continua2)}`;
        const divF3 = document.createElement('div');
        divF3.textContent = `F3: Ex ${fmt(curso.nota_final, curso.peso_final)} | EC ${fmt(curso.nota_continua3, curso.peso_continua3)}`;
        tdNotas.append(divF1, divF2, divF3);

        // Columna 3: Acumulado
        const tdAcum = document.createElement('td');
        const strongAcum = document.createElement('strong');
        strongAcum.className = 'text-dark';
        strongAcum.textContent = `${curso.calculos.puntos_acumulados.toFixed(2)} pts`;
        const divEval = document.createElement('div');
        divEval.className = 'text-muted small';
        divEval.textContent = `Evaluado: ${curso.calculos.peso_evaluado}%`;
        tdAcum.append(strongAcum, divEval);

        // Columna 4: Diagnóstico y Proyección
        const tdProy = document.createElement('td');
        const infoBadge = obtenerBadgeEstado(curso.calculos.estado_proyeccion);
        const spanBadge = document.createElement('span');
        spanBadge.className = `badge ${infoBadge.clase} badge-estado mb-1`;
        spanBadge.textContent = infoBadge.etiqueta;
        const divMsg = document.createElement('div');
        divMsg.className = 'small text-secondary';
        divMsg.textContent = curso.calculos.mensaje_proyeccion;
        tdProy.append(spanBadge, divMsg);

        // Columna 5: Botones Editar y Eliminar
        const tdAcciones = document.createElement('td');
        tdAcciones.className = 'text-end pe-3';
        const divBtns = document.createElement('div');
        divBtns.className = 'btn-group btn-group-sm';

        const btnEdit = document.createElement('button');
        btnEdit.type = 'button';
        btnEdit.className = 'btn btn-outline-primary';
        btnEdit.textContent = 'Editar';
        btnEdit.addEventListener('click', () => cargarEnFormulario(curso));

        const btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.className = 'btn btn-outline-danger';
        btnDel.textContent = 'Eliminar';
        btnDel.addEventListener('click', () => eliminarAsignatura(curso.id, curso.nombre_curso));

        divBtns.append(btnEdit, btnDel);
        tdAcciones.appendChild(divBtns);

        tr.append(tdCurso, tdNotas, tdAcum, tdProy, tdAcciones);
        coursesTableBody.appendChild(tr);
    });
}

// 5. Preparar edición de una asignatura en el formulario
function cargarEnFormulario(curso) {
    document.getElementById('cursoId').value = curso.id;
    document.getElementById('nombre_curso').value = curso.nombre_curso;
    document.getElementById('creditos').value = curso.creditos;
    document.getElementById('nota_minima_aprobatoria').value = curso.nota_minima_aprobatoria;

    document.getElementById('peso_parcial1').value = curso.peso_parcial1;
    document.getElementById('nota_parcial1').value = curso.nota_parcial1 ?? '';
    document.getElementById('peso_continua1').value = curso.peso_continua1;
    document.getElementById('nota_continua1').value = curso.nota_continua1 ?? '';

    document.getElementById('peso_parcial2').value = curso.peso_parcial2;
    document.getElementById('nota_parcial2').value = curso.nota_parcial2 ?? '';
    document.getElementById('peso_continua2').value = curso.peso_continua2;
    document.getElementById('nota_continua2').value = curso.nota_continua2 ?? '';

    document.getElementById('peso_final').value = curso.peso_final;
    document.getElementById('nota_final').value = curso.nota_final ?? '';
    document.getElementById('peso_continua3').value = curso.peso_continua3;
    document.getElementById('nota_continua3').value = curso.nota_continua3 ?? '';

    formTitle.textContent = `Editando: ${curso.nombre_curso}`;
    btnSaveCourse.textContent = 'Actualizar Asignatura';
    btnCancelEdit.classList.remove('d-none');
    actualizarSimuladorEnVivo();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function limpiarFormulario() {
    courseForm.reset();
    document.getElementById('cursoId').value = '';
    if (selectorCatalogoSistemas) selectorCatalogoSistemas.value = '';
    document.getElementById('creditos').value = 4;
    document.getElementById('nota_minima_aprobatoria').value = 10.5;
    document.getElementById('peso_parcial1').value = 17;
    document.getElementById('peso_continua1').value = 13;
    document.getElementById('peso_parcial2').value = 17;
    document.getElementById('peso_continua2').value = 13;
    document.getElementById('peso_final').value = 23;
    document.getElementById('peso_continua3').value = 17;

    formTitle.textContent = 'Registrar Asignatura y Simular Notas';
    btnSaveCourse.textContent = 'Guardar Asignatura';
    btnCancelEdit.classList.add('d-none');
    actualizarSimuladorEnVivo();
}

btnCancelEdit.addEventListener('click', limpiarFormulario);
btnRefresh.addEventListener('click', cargarAsignaturas);

// 6. Guardar (POST) o Actualizar (PUT) asignatura con los 6 pesos y 6 notas
courseForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('cursoId').value;
    const valOrNull = (elId) => {
        const v = document.getElementById(elId).value.trim();
        return v === '' ? null : Number(v);
    };

    const payload = {
        nombre_curso: document.getElementById('nombre_curso').value.trim(),
        creditos: Number(document.getElementById('creditos').value),
        nota_minima_aprobatoria: Number(document.getElementById('nota_minima_aprobatoria').value),
        peso_parcial1: Number(document.getElementById('peso_parcial1').value),
        nota_parcial1: valOrNull('nota_parcial1'),
        peso_continua1: Number(document.getElementById('peso_continua1').value),
        nota_continua1: valOrNull('nota_continua1'),
        peso_parcial2: Number(document.getElementById('peso_parcial2').value),
        nota_parcial2: valOrNull('nota_parcial2'),
        peso_continua2: Number(document.getElementById('peso_continua2').value),
        nota_continua2: valOrNull('nota_continua2'),
        peso_final: Number(document.getElementById('peso_final').value),
        nota_final: valOrNull('nota_final'),
        peso_continua3: Number(document.getElementById('peso_continua3').value),
        nota_continua3: valOrNull('nota_continua3')
    };

    btnSaveCourse.disabled = true;

    try {
        const url = id ? `/api/asignaturas/${id}` : '/api/asignaturas';
        const method = id ? 'PUT' : 'POST';

        const result = await peticionAPI(url, {
            method,
            body: JSON.stringify(payload)
        });

        mostrarMensaje(result.message, 'success');
        limpiarFormulario();
        await cargarAsignaturas();
    } catch (error) {
        mostrarMensaje(error.message, 'danger');
    } finally {
        btnSaveCourse.disabled = false;
    }
});

// 7. Eliminar asignatura (DELETE)
async function eliminarAsignatura(id, nombre) {
    if (!confirm(`¿Estás seguro de eliminar la asignatura "${nombre}"?`)) {
        return;
    }
    try {
        const result = await peticionAPI(`/api/asignaturas/${id}`, {
            method: 'DELETE'
        });
        mostrarMensaje(result.message, 'success');
        await cargarAsignaturas();
    } catch (error) {
        mostrarMensaje(error.message, 'danger');
    }
}

// 8. Cerrar Sesión (POST /api/auth/logout)
btnLogout.addEventListener('click', async () => {
    try {
        await peticionAPI('/api/auth/logout', { method: 'POST' });
        window.location.replace('/');
    } catch (error) {
        mostrarMensaje(error.message, 'danger');
    }
});

// Inicializar vista
cargarPerfilUsuario();
cargarCatalogoSistemas();
cargarAsignaturas();
actualizarSimuladorEnVivo();
