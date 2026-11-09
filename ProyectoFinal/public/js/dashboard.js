
const courseForm = document.getElementById('courseForm');
const coursesTableBody = document.getElementById('coursesTableBody');
const globalAlert = document.getElementById('globalAlert');
const formTitle = document.getElementById('formTitle');
const btnSaveCourse = document.getElementById('btnSaveCourse');
const btnCancelEdit = document.getElementById('btnCancelEdit');
const btnRefresh = document.getElementById('btnRefresh');
const btnLogout = document.getElementById('btnLogout');

let listaAsignaturasCache = [];

const selectorCatalogoSistemas = document.getElementById('selectorCatalogoSistemas');
let catalogoCursosSistemas = [];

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

        selectorCatalogoSistemas.innerHTML = '<option value="">-- Selecciona un curso de la malla o escribe uno personalizado --</option>';

        Object.keys(ciclosMap).forEach((nombreCiclo) => {
            const optgroup = document.createElement('optgroup');
            optgroup.label = `Ingeniería de Sistemas · ${nombreCiclo}`;

            ciclosMap[nombreCiclo].forEach((c) => {
                const option = document.createElement('option');
                option.value = c.codigo;
                option.textContent = `${c.codigo} - ${c.nombre_curso} (${c.creditos} créd. | Pesos: ${Number(c.peso_parcial1)}% / ${Number(c.peso_parcial2)}% / ${Number(c.peso_final)}%)`;
                optgroup.appendChild(option);
            });

            selectorCatalogoSistemas.appendChild(optgroup);
        });
    } catch (error) {
        console.error('Error cargando catálogo de Ingeniería de Sistemas:', error);
    }
}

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
        document.getElementById('peso_parcial2').value = Number(cursoPlantilla.peso_parcial2);
        document.getElementById('peso_final').value = Number(cursoPlantilla.peso_final);


        actualizarSimuladorEnVivo();
    });
}


function mostrarMensaje(texto, tipo = 'success') {
    globalAlert.textContent = texto;
    globalAlert.className = `alert alert-${tipo}`;
    setTimeout(() => {
        globalAlert.className = 'alert d-none';
    }, 4500);
}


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


function actualizarSimuladorEnVivo() {
    const minAprobatoria = Number(document.getElementById('nota_minima_aprobatoria').value) || 11.5;
    const p1Peso = Number(document.getElementById('peso_parcial1').value) || 0;
    const p2Peso = Number(document.getElementById('peso_parcial2').value) || 0;
    const pfPeso = Number(document.getElementById('peso_final').value) || 0;

    const valNota = (id) => {
        const raw = document.getElementById(id).value.trim();
        return raw === '' ? null : Number(raw);
    };

    const n1 = valNota('nota_parcial1');
    const n2 = valNota('nota_parcial2');
    const nf = valNota('nota_final');

    const sumaPesos = Number((p1Peso + p2Peso + pfPeso).toFixed(2));
    const badgePesos = document.getElementById('liveSumaPesos');
    badgePesos.textContent = `Pesos: ${sumaPesos}%`;
    badgePesos.className = sumaPesos === 100 ? 'badge bg-primary' : 'badge bg-danger';

    let acumulados = 0;
    let pesoRestante = 0;

    if (n1 !== null) acumulados += n1 * (p1Peso / 100); else pesoRestante += p1Peso;
    if (n2 !== null) acumulados += n2 * (p2Peso / 100); else pesoRestante += p2Peso;
    if (nf !== null) acumulados += nf * (pfPeso / 100); else pesoRestante += pfPeso;

    document.getElementById('livePuntosAcumulados').textContent = acumulados.toFixed(2);
    document.getElementById('liveMetaNota').textContent = minAprobatoria.toFixed(2);

    const textoEl = document.getElementById('liveProyeccionTexto');

    if (sumaPesos !== 100) {
        textoEl.textContent = 'Ajusta los porcentajes para que los 3 pesos sumen exactamente 100%.';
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
            textoEl.textContent = `Proyección: Necesitas obtener al menos ${requerida.toFixed(2)} / 20 en el ${pesoRestante}% restante.`;
            textoEl.className = 'small fw-semibold text-primary';
        }
    }
}

document.querySelectorAll('.calc-input').forEach((input) => {
    input.addEventListener('input', actualizarSimuladorEnVivo);
});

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
        td.textContent = 'Aún no has registrado asignaturas. Usa el formulario izquierdo para simular tu primer curso.';
        tr.appendChild(td);
        coursesTableBody.appendChild(tr);
        return;
    }

    cursos.forEach((curso) => {
        const tr = document.createElement('tr');

        const tdCurso = document.createElement('td');
        tdCurso.className = 'ps-3';
        const divNombre = document.createElement('div');
        divNombre.className = 'fw-bold text-dark';
        divNombre.textContent = curso.nombre_curso;
        const divMeta = document.createElement('div');
        divMeta.className = 'text-secondary small';
        divMeta.textContent = `${curso.creditos} créd. · Mín. aprobatoria: ${Number(curso.nota_minima_aprobatoria).toFixed(1)}`;
        tdCurso.append(divNombre, divMeta);

        const tdNotas = document.createElement('td');
        tdNotas.className = 'small';
        const fmt = (nota, peso) => `${nota !== null ? Number(nota).toFixed(1) : 'Pend.'} (${Number(peso).toFixed(0)}%)`;
        tdNotas.textContent = `${fmt(curso.nota_parcial1, curso.peso_parcial1)} | ${fmt(curso.nota_parcial2, curso.peso_parcial2)} | ${fmt(curso.nota_final, curso.peso_final)}`;

        const tdAcum = document.createElement('td');
        const strongAcum = document.createElement('strong');
        strongAcum.className = 'text-dark';
        strongAcum.textContent = `${curso.calculos.puntos_acumulados.toFixed(2)} pts`;
        const divEval = document.createElement('div');
        divEval.className = 'text-muted small';
        divEval.textContent = `Evaluado: ${curso.calculos.peso_evaluado}%`;
        tdAcum.append(strongAcum, divEval);

        const tdProy = document.createElement('td');
        const infoBadge = obtenerBadgeEstado(curso.calculos.estado_proyeccion);
        const spanBadge = document.createElement('span');
        spanBadge.className = `badge ${infoBadge.clase} badge-estado mb-1`;
        spanBadge.textContent = infoBadge.etiqueta;
        const divMsg = document.createElement('div');
        divMsg.className = 'small text-secondary';
        divMsg.textContent = curso.calculos.mensaje_proyeccion;
        tdProy.append(spanBadge, divMsg);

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

function cargarEnFormulario(curso) {
    document.getElementById('cursoId').value = curso.id;
    document.getElementById('nombre_curso').value = curso.nombre_curso;
    document.getElementById('creditos').value = curso.creditos;
    document.getElementById('nota_minima_aprobatoria').value = curso.nota_minima_aprobatoria;
    document.getElementById('peso_parcial1').value = curso.peso_parcial1;
    document.getElementById('nota_parcial1').value = curso.nota_parcial1 ?? '';
    document.getElementById('peso_parcial2').value = curso.peso_parcial2;
    document.getElementById('nota_parcial2').value = curso.nota_parcial2 ?? '';
    document.getElementById('peso_final').value = curso.peso_final;
    document.getElementById('nota_final').value = curso.nota_final ?? '';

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
    document.getElementById('nota_minima_aprobatoria').value = 11.5;
    document.getElementById('peso_parcial1').value = 30;
    document.getElementById('peso_parcial2').value = 30;
    document.getElementById('peso_final').value = 40;

    formTitle.textContent = 'Registrar Asignatura y Simular Notas';
    btnSaveCourse.textContent = 'Guardar Asignatura';
    btnCancelEdit.classList.add('d-none');
    actualizarSimuladorEnVivo();
}

btnCancelEdit.addEventListener('click', limpiarFormulario);
btnRefresh.addEventListener('click', cargarAsignaturas);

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
        peso_parcial2: Number(document.getElementById('peso_parcial2').value),
        nota_parcial2: valOrNull('nota_parcial2'),
        peso_final: Number(document.getElementById('peso_final').value),
        nota_final: valOrNull('nota_final')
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

btnLogout.addEventListener('click', async () => {
    try {
        await peticionAPI('/api/auth/logout', { method: 'POST' });
        window.location.replace('/');
    } catch (error) {
        mostrarMensaje(error.message, 'danger');
    }
});

cargarPerfilUsuario();
cargarCatalogoSistemas();
cargarAsignaturas();
actualizarSimuladorEnVivo();
