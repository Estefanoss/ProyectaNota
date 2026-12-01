const courseForm = document.getElementById('courseForm');
const coursesTableBody = document.getElementById('coursesTableBody');
const globalAlert = document.getElementById('globalAlert');
const formTitle = document.getElementById('formTitle');
const btnSaveCourse = document.getElementById('btnSaveCourse');
const btnCancelEdit = document.getElementById('btnCancelEdit');
const btnRefresh = document.getElementById('btnRefresh');
const btnLogout = document.getElementById('btnLogout');
const selectorCatalogoSistemas = document.getElementById('selectorCatalogoSistemas');

const selectorCursoAula = document.getElementById('selectorCursoAula');
const simCoursesTableBody = document.getElementById('simCoursesTableBody');
const btnRestaurarOficiales = document.getElementById('btnRestaurarOficiales');
const btnRefreshAula = document.getElementById('btnRefreshAula');

let listaAsignaturasCache = [];
let catalogoCursosSistemas = [];
let cursosAulaOriginal = [];
let cursosAulaSimulados = [];
let indiceCursoAulaActivo = -1;

async function initCalculadora() {
    btnLogout.addEventListener('click', AppAPI.logout);

    try {
        const res = await AppAPI.fetchJSON('/api/perfil');
        const user = res.data;
        const rolLabel = user.rol === 'docente' ? 'Profesor' : 'Estudiante';
        document.getElementById('userNameDisplay').textContent = `${user.nombre} (${rolLabel})`;
        document.getElementById('userMetaDisplay').textContent = `CUI: ${user.codigo_universitario} · ${user.carrera}`;
    } catch (_) {
        window.location.replace('/');
        return;
    }

    await Promise.all([cargarSimuladorAula(), cargarAsignaturas()]);
    actualizarSimuladorEnVivo();

    if (cursosAulaSimulados.length === 0) {
        const tabLibre = document.getElementById('tab-modo-libre');
        if (tabLibre) new bootstrap.Tab(tabLibre).show();
    }
}


async function cargarSimuladorAula() {
    try {
        const res = await AppAPI.fetchJSON('/api/asignaturas/simulador-aula');
        cursosAulaOriginal = res.data || [];
        cursosAulaSimulados = cursosAulaOriginal.map((c) => ({ ...c }));

        selectorCursoAula.innerHTML = '<option value="">-- Selecciona un curso matriculado --</option>' +
            cursosAulaSimulados.map((c, idx) =>
                `<option value="${idx}">${AppAPI.escapeHTML(c.curso_codigo)} - ${AppAPI.escapeHTML(c.nombre_curso)} (${c.creditos} créd.)</option>`
            ).join('');

        const params = new URLSearchParams(window.location.search);
        const targetId = params.get('cursoId') ? Number(params.get('cursoId')) : null;
        let idxInicial = cursosAulaSimulados.length > 0 ? 0 : -1;
        if (targetId) {
            const found = cursosAulaSimulados.findIndex((c) => c.curso_id === targetId);
            if (found >= 0) idxInicial = found;
        }

        renderizarTablaSimuladorAula();
        actualizarKPIsSimuladorAula();

        if (idxInicial >= 0) {
            seleccionarCursoAula(idxInicial);
        }
    } catch (error) {
        AppAPI.showAlert(globalAlert, error.message, 'danger');
    }
}

function seleccionarCursoAula(idx) {
    indiceCursoAulaActivo = idx;
    selectorCursoAula.value = idx >= 0 ? String(idx) : '';
    const c = cursosAulaSimulados[idx];
    if (!c) return;

    document.getElementById('simFormTitle').textContent = `Simulando: ${c.nombre_curso}`;
    const f1 = Number(c.peso_parcial1) + Number(c.peso_continua1);
    const f2 = Number(c.peso_parcial2) + Number(c.peso_continua2);
    const f3 = Number(c.peso_final) + Number(c.peso_continua3);

    document.getElementById('simSubtotalFase1').textContent = `Total Fase 1: ${Number(f1.toFixed(1))}%`;
    document.getElementById('simSubtotalFase2').textContent = `Total Fase 2: ${Number(f2.toFixed(1))}%`;
    document.getElementById('simSubtotalFase3').textContent = `Total Fase 3: ${Number(f3.toFixed(1))}%`;

    document.getElementById('simPesoP1Txt').textContent = `${Number(c.peso_parcial1)}%`;
    document.getElementById('simPesoC1Txt').textContent = `${Number(c.peso_continua1)}%`;
    document.getElementById('simPesoP2Txt').textContent = `${Number(c.peso_parcial2)}%`;
    document.getElementById('simPesoC2Txt').textContent = `${Number(c.peso_continua2)}%`;
    document.getElementById('simPesoFTxt').textContent = `${Number(c.peso_final)}%`;
    document.getElementById('simPesoC3Txt').textContent = `${Number(c.peso_continua3)}%`;

    document.getElementById('sim_nota_parcial1').value = c.nota_parcial1 ?? '';
    document.getElementById('sim_nota_continua1').value = c.nota_continua1 ?? '';
    document.getElementById('sim_nota_parcial2').value = c.nota_parcial2 ?? '';
    document.getElementById('sim_nota_continua2').value = c.nota_continua2 ?? '';
    document.getElementById('sim_nota_final').value = c.nota_final ?? '';
    document.getElementById('sim_nota_continua3').value = c.nota_continua3 ?? '';

    actualizarBoxSimuladorAula();
}

function actualizarBoxSimuladorAula() {
    const c = cursosAulaSimulados[indiceCursoAulaActivo];
    if (!c) return;

    const calc = AppAPI.calcularProyeccionCliente(c);
    document.getElementById('simLivePuntos').textContent = calc.puntos_acumulados.toFixed(2);
    document.getElementById('simLiveMeta').textContent = Number(c.nota_minima_aprobatoria || 10.5).toFixed(2);

    const txt = document.getElementById('simLiveTexto');
    txt.textContent = calc.mensaje_proyeccion;
    if (calc.estado_proyeccion === 'APROBADO' || calc.estado_proyeccion === 'APROBADO_ASEGURADO') {
        txt.className = 'small fw-semibold text-success';
    } else if (calc.estado_proyeccion === 'RIESGO_CRITICO' || calc.estado_proyeccion === 'DESAPROBADO') {
        txt.className = 'small fw-semibold text-danger';
    } else {
        txt.className = 'small fw-semibold text-guinda';
    }
}

function actualizarKPIsSimuladorAula() {
    let totalCreditos = 0;
    let sumaPonderada = 0;
    let aprobados = 0;
    let pendientes = 0;

    cursosAulaSimulados.forEach((c) => {
        const calc = AppAPI.calcularProyeccionCliente(c);
        const cred = Number(c.creditos);
        totalCreditos += cred;
        sumaPonderada += calc.puntos_acumulados * cred;

        if (calc.estado_proyeccion === 'APROBADO' || calc.estado_proyeccion === 'APROBADO_ASEGURADO') {
            aprobados++;
        } else {
            pendientes++;
        }
    });

    document.getElementById('simKpiTotalCursos').textContent = cursosAulaSimulados.length;
    document.getElementById('simKpiTotalCreditos').textContent = `${totalCreditos} créditos inscritos`;
    document.getElementById('simKpiPromedioSemestre').textContent = totalCreditos > 0 ? (sumaPonderada / totalCreditos).toFixed(2) : '0.00';
    document.getElementById('simKpiCursosAprobados').textContent = aprobados;
    document.getElementById('simKpiCursosPendientes').textContent = pendientes;
}

function renderizarTablaSimuladorAula() {
    simCoursesTableBody.replaceChildren();

    if (cursosAulaSimulados.length === 0) {
        simCoursesTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-4 text-secondary">
                    No tienes cursos matriculados en el Aula Virtual. Usa la pestaña <strong>Modo Libre</strong> para simular cualquier asignatura.
                </td>
            </tr>`;
        return;
    }

    const fmt = (nota, peso) => `${nota !== null && nota !== undefined ? Number(nota).toFixed(1) : 'Pend.'} (${Number(peso).toFixed(0)}%)`;

    cursosAulaSimulados.forEach((curso, idx) => {
        const calc = AppAPI.calcularProyeccionCliente(curso);
        const tr = document.createElement('tr');
        if (idx === indiceCursoAulaActivo) tr.className = 'table-guinda';

        tr.innerHTML = `
            <td class="ps-3">
                <div class="fw-bold text-dark">${AppAPI.escapeHTML(curso.nombre_curso)}</div>
                <div class="text-secondary small">${AppAPI.escapeHTML(curso.curso_codigo)} · ${curso.creditos} créd.</div>
            </td>
            <td class="small">
                <div>F1: Ex ${fmt(curso.nota_parcial1, curso.peso_parcial1)} | EC ${fmt(curso.nota_continua1, curso.peso_continua1)}</div>
                <div>F2: Ex ${fmt(curso.nota_parcial2, curso.peso_parcial2)} | EC ${fmt(curso.nota_continua2, curso.peso_continua2)}</div>
                <div>F3: Ex ${fmt(curso.nota_final, curso.peso_final)} | EC ${fmt(curso.nota_continua3, curso.peso_continua3)}</div>
            </td>
            <td>
                <strong class="text-dark">${calc.puntos_acumulados.toFixed(2)} pts</strong>
                <div class="text-muted small">Evaluado: ${calc.peso_evaluado}%</div>
            </td>
            <td>
                ${AppAPI.badgeEstadoHTML(calc.estado_proyeccion)}
                <div class="small text-secondary">${AppAPI.escapeHTML(calc.mensaje_proyeccion)}</div>
            </td>
            <td class="text-end pe-3">
                <button type="button" class="btn btn-outline-guinda btn-sm btn-sim-select" data-idx="${idx}">Simular</button>
            </td>
        `;
        simCoursesTableBody.appendChild(tr);
    });

    simCoursesTableBody.querySelectorAll('.btn-sim-select').forEach((btn) => {
        btn.addEventListener('click', () => {
            seleccionarCursoAula(Number(btn.dataset.idx));
            renderizarTablaSimuladorAula();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });
}

selectorCursoAula.addEventListener('change', (e) => {
    if (e.target.value === '') return;
    seleccionarCursoAula(Number(e.target.value));
    renderizarTablaSimuladorAula();
});

document.querySelectorAll('.sim-calc-input').forEach((inp) => {
    inp.addEventListener('input', () => {
        if (indiceCursoAulaActivo < 0) return;
        const c = cursosAulaSimulados[indiceCursoAulaActivo];
        const parseVal = (id) => {
            const raw = document.getElementById(id).value.trim();
            return raw === '' ? null : Number(raw);
        };
        c.nota_parcial1 = parseVal('sim_nota_parcial1');
        c.nota_continua1 = parseVal('sim_nota_continua1');
        c.nota_parcial2 = parseVal('sim_nota_parcial2');
        c.nota_continua2 = parseVal('sim_nota_continua2');
        c.nota_final = parseVal('sim_nota_final');
        c.nota_continua3 = parseVal('sim_nota_continua3');

        actualizarBoxSimuladorAula();
        renderizarTablaSimuladorAula();
        actualizarKPIsSimuladorAula();
    });
});

btnRestaurarOficiales.addEventListener('click', () => {
    if (indiceCursoAulaActivo < 0) return;
    cursosAulaSimulados[indiceCursoAulaActivo] = { ...cursosAulaOriginal[indiceCursoAulaActivo] };
    seleccionarCursoAula(indiceCursoAulaActivo);
    renderizarTablaSimuladorAula();
    actualizarKPIsSimuladorAula();
    AppAPI.showAlert(globalAlert, 'Notas oficiales del curso restauradas.', 'guinda');
});

btnRefreshAula.addEventListener('click', () => {
    cursosAulaSimulados = cursosAulaOriginal.map((c) => ({ ...c }));
    if (indiceCursoAulaActivo >= 0) seleccionarCursoAula(indiceCursoAulaActivo);
    renderizarTablaSimuladorAula();
    actualizarKPIsSimuladorAula();
    AppAPI.showAlert(globalAlert, 'Todas las notas oficiales fueron restauradas.', 'guinda');
});

async function cargarCatalogoSistemas() {
    if (!selectorCatalogoSistemas) return;
    try {
        const res = await AppAPI.fetchJSON('/api/asignaturas/catalogo');
        catalogoCursosSistemas = res.data || [];

        const ciclosMap = {};
        catalogoCursosSistemas.forEach((curso) => {
            if (!ciclosMap[curso.ciclo]) ciclosMap[curso.ciclo] = [];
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
        console.error('Error cargando catálogo:', error);
    }
}

if (selectorCatalogoSistemas) selectorCatalogoSistemas.addEventListener('change', (e) => {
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

function actualizarSimuladorEnVivo() {
    const minAprobatoria = Number(document.getElementById('nota_minima_aprobatoria').value) || 10.5;

    const pEx1 = Number(document.getElementById('peso_parcial1').value) || 0;
    const pEc1 = Number(document.getElementById('peso_continua1').value) || 0;
    const pEx2 = Number(document.getElementById('peso_parcial2').value) || 0;
    const pEc2 = Number(document.getElementById('peso_continua2').value) || 0;
    const pEx3 = Number(document.getElementById('peso_final').value) || 0;
    const pEc3 = Number(document.getElementById('peso_continua3').value) || 0;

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
    badgePesos.className = sumaPesos === 100 ? 'badge bg-guinda' : 'badge bg-danger';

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
            textoEl.className = 'small fw-semibold text-guinda';
        }
    }
}

document.querySelectorAll('.calc-input').forEach((input) => {
    input.addEventListener('input', actualizarSimuladorEnVivo);
});

async function cargarAsignaturas() {
    try {
        const res = await AppAPI.fetchJSON('/api/asignaturas');
        listaAsignaturasCache = res.data || [];
        renderizarTabla(listaAsignaturasCache);
        actualizarKPIs(listaAsignaturasCache);
    } catch (error) {
        AppAPI.showAlert(globalAlert, error.message, 'danger');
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
        const fmt = (nota, peso) => `${nota !== null && nota !== undefined ? Number(nota).toFixed(1) : 'Pend.'} (${Number(peso).toFixed(0)}%)`;

        const divF1 = document.createElement('div');
        divF1.textContent = `F1: Ex ${fmt(curso.nota_parcial1, curso.peso_parcial1)} | EC ${fmt(curso.nota_continua1, curso.peso_continua1)}`;
        const divF2 = document.createElement('div');
        divF2.textContent = `F2: Ex ${fmt(curso.nota_parcial2, curso.peso_parcial2)} | EC ${fmt(curso.nota_continua2, curso.peso_continua2)}`;
        const divF3 = document.createElement('div');
        divF3.textContent = `F3: Ex ${fmt(curso.nota_final, curso.peso_final)} | EC ${fmt(curso.nota_continua3, curso.peso_continua3)}`;
        tdNotas.append(divF1, divF2, divF3);

        const tdAcum = document.createElement('td');
        const strongAcum = document.createElement('strong');
        strongAcum.className = 'text-dark';
        strongAcum.textContent = `${curso.calculos.puntos_acumulados.toFixed(2)} pts`;
        const divEval = document.createElement('div');
        divEval.className = 'text-muted small';
        divEval.textContent = `Evaluado: ${curso.calculos.peso_evaluado}%`;
        tdAcum.append(strongAcum, divEval);

        const tdProy = document.createElement('td');
        const infoBadge = AppAPI.obtenerBadgeEstado(curso.calculos.estado_proyeccion);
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
        btnEdit.className = 'btn btn-outline-guinda';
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

        const result = await AppAPI.fetchJSON(url, {
            method,
            body: payload
        });

        AppAPI.showAlert(globalAlert, result.message, 'success');
        limpiarFormulario();
        await cargarAsignaturas();
    } catch (error) {
        AppAPI.showAlert(globalAlert, error.message, 'danger');
    } finally {
        btnSaveCourse.disabled = false;
    }
});

async function eliminarAsignatura(id, nombre) {
    if (!confirm(`¿Estás seguro de eliminar la asignatura "${nombre}"?`)) return;
    try {
        const result = await AppAPI.fetchJSON(`/api/asignaturas/${id}`, { method: 'DELETE' });
        AppAPI.showAlert(globalAlert, result.message, 'success');
        await cargarAsignaturas();
    } catch (error) {
        AppAPI.showAlert(globalAlert, error.message, 'danger');
    }
}

initCalculadora();
