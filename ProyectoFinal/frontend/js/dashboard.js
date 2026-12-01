let currentUser = null;
let catalogoCursos = [];
let listaUsuarios = [];
let listaCursos = [];
let modalUsuarioBS = null;
let modalCursoBS = null;

async function initDashboard() {
    document.getElementById('btnLogout').addEventListener('click', AppAPI.logout);

    modalUsuarioBS = new bootstrap.Modal(document.getElementById('modalUsuario'));
    modalCursoBS = new bootstrap.Modal(document.getElementById('modalCurso'));

    try {
        const perfil = await AppAPI.fetchJSON('/api/auth/me');
        currentUser = perfil.data;
    } catch (_) {
        window.location.replace('/');
        return;
    }

    renderHeader();
    configurarVistasPorRol();
    await cargarDatosSegunRol();
    bindEventListeners();
}

function renderHeader() {
    const rolLabel = currentUser.rol === 'docente' ? 'Profesor' : 'Estudiante';
    document.getElementById('userNameDisplay').textContent = `${currentUser.nombre} (${rolLabel})`;
    document.getElementById('userMetaDisplay').textContent = currentUser.codigo_universitario ? `CUI: ${currentUser.codigo_universitario} · ${currentUser.carrera}` : `${currentUser.carrera}`;
}

function configurarVistasPorRol() {
    if (currentUser.rol === 'docente') {
        document.getElementById('tab-cursos').textContent = 'Gestión de Cursos';
        document.getElementById('cursosSectionTitle').textContent = 'Cursos del Aula Virtual';
        document.getElementById('cursosSectionSubtitle').textContent = 'Crea cursos, asigna profesores y entra a cada aula para publicar materiales, actividades y calificaciones.';
        document.getElementById('btnNuevoCurso').classList.remove('d-none');
        document.getElementById('li-tab-usuarios').classList.remove('d-none');
        document.getElementById('li-tab-matriculas').classList.remove('d-none');
    } else {
        document.getElementById('tab-cursos').textContent = 'Mis Cursos Matriculados';
        document.getElementById('cursosSectionTitle').textContent = 'Mis Cursos del Semestre';
        document.getElementById('li-tab-oferta').classList.remove('d-none');
        document.getElementById('li-tab-notas').classList.remove('d-none');
    }
}

async function cargarDatosSegunRol() {
    await cargarCursos();

    if (currentUser.rol === 'docente') {
        await Promise.all([cargarCatalogo(), cargarUsuarios(), cargarMatriculasDocente()]);
        renderKPIsDocente();
    } else {
        await Promise.all([cargarOfertaEstudiante(), cargarMisNotasEstudiante()]);
    }
}

function renderKPIs(items) {
    document.getElementById('kpiRow').innerHTML = items.map((k) => `
        <div class="col-md-3 col-sm-6">
            <div class="kpi-card p-3 h-100">
                <div class="text-secondary small fw-semibold">${AppAPI.escapeHTML(k.label)}</div>
                <div class="h3 fw-bold ${k.color || 'text-dark'} mt-1 mb-0">${AppAPI.escapeHTML(k.value)}</div>
                <div class="text-muted small">${AppAPI.escapeHTML(k.sub || '')}</div>
            </div>
        </div>
    `).join('');
}

function renderKPIsDocente() {
    const estudiantes = listaUsuarios.filter((u) => u.rol === 'estudiante').length;
    const profesores = listaUsuarios.filter((u) => u.rol === 'docente').length;
    const totalMat = listaCursos.reduce((acc, c) => acc + Number(c.total_estudiantes || 0), 0);

    renderKPIs([
        { label: 'Cursos / Secciones', value: listaCursos.length, sub: 'Aulas activas en el sistema', color: 'text-dark' },
        { label: 'Estudiantes', value: estudiantes, sub: 'Alumnos registrados', color: 'text-guinda' },
        { label: 'Profesores', value: profesores, sub: 'Docentes registrados', color: 'text-success' },
        { label: 'Matrículas Activas', value: totalMat, sub: 'Inscripciones vigentes', color: 'text-warning' }
    ]);
}

// ==================== CURSOS ====================
async function cargarCursos() {
    const res = await AppAPI.fetchJSON('/api/cursos');
    listaCursos = res.data || [];
    const grid = document.getElementById('cursosGrid');

    if (listaCursos.length === 0) {
        grid.innerHTML = `
            <div class="col-12">
                <div class="card border-0 shadow-sm rounded-3 p-4 text-center text-secondary">
                    ${currentUser.rol === 'estudiante'
                        ? 'Aún no estás matriculado en ningún curso. Ve a la pestaña <strong>Matricularme en Cursos</strong>.'
                        : 'No hay cursos registrados todavía. Usa el botón <strong>+ Nuevo Curso</strong>.'}
                </div>
            </div>`;
        return;
    }

    grid.innerHTML = listaCursos.map((c) => `
        <div class="col-md-6 col-lg-4">
            <div class="card border-0 shadow-sm rounded-3 h-100">
                <div class="card-body p-4 d-flex flex-column">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                        <span class="badge bg-guinda">${AppAPI.escapeHTML(c.codigo)} · G-${AppAPI.escapeHTML(c.grupo)}</span>
                        <span class="badge bg-light text-dark border">${AppAPI.escapeHTML(c.periodo)} · ${c.creditos} créd.</span>
                    </div>
                    <h3 class="h6 fw-bold text-dark mb-1">${AppAPI.escapeHTML(c.nombre)}</h3>
                    <p class="small text-secondary mb-3 flex-grow-1">${AppAPI.escapeHTML(c.descripcion || 'Sin descripción registrada.')}</p>
                    <div class="small text-muted mb-3">
                        <div><strong>Profesor:</strong> ${AppAPI.escapeHTML(c.docente_nombre || 'Sin asignar')}</div>
                        <div>
                            Materiales: <strong>${c.total_materiales || 0}</strong> ·
                            Actividades: <strong>${c.total_actividades || 0}</strong>
                            ${currentUser.rol === 'docente' ? ` · Alumnos: <strong>${c.total_estudiantes || 0}</strong>` : ''}
                        </div>
                    </div>
                    <div class="d-flex gap-2 mt-auto">
                        <a href="/curso.html?id=${c.id}" class="btn btn-guinda btn-sm fw-semibold flex-grow-1">Ingresar al Aula</a>
                        ${currentUser.rol === 'docente' ? `
                            <button class="btn btn-outline-guinda btn-sm btn-edit-curso" data-id="${c.id}">Editar</button>
                            <button class="btn btn-outline-danger btn-sm btn-del-curso" data-id="${c.id}">Eliminar</button>
                        ` : ''}
                    </div>
                </div>
            </div>
        </div>
    `).join('');

    grid.querySelectorAll('.btn-edit-curso').forEach((btn) => {
        btn.addEventListener('click', () => abrirModalEditarCurso(Number(btn.dataset.id)));
    });
    grid.querySelectorAll('.btn-del-curso').forEach((btn) => {
        btn.addEventListener('click', () => eliminarCurso(Number(btn.dataset.id)));
    });
}

async function cargarCatalogo() {
    const res = await AppAPI.fetchJSON('/api/asignaturas/catalogo');
    catalogoCursos = res.data || [];
    const sel = document.getElementById('curCatalogoSelect');
    sel.innerHTML = '<option value="">-- Selecciona un curso del Plan de Estudios o personaliza --</option>' +
        catalogoCursos.map((c) =>
            `<option value="${c.id}">${AppAPI.escapeHTML(c.codigo)} - ${AppAPI.escapeHTML(c.nombre_curso)} (${c.creditos} créd.)</option>`
        ).join('');
}

function actualizarSumaPesosCurso() {
    const vals = ['curPesoP1', 'curPesoC1', 'curPesoP2', 'curPesoC2', 'curPesoF', 'curPesoC3']
        .map((id) => Number(document.getElementById(id).value || 0));
    const suma = Number(vals.reduce((a, b) => a + b, 0).toFixed(2));
    const badge = document.getElementById('curSumaPesosBadge');
    badge.textContent = `Suma Total: ${suma}%`;
    badge.className = `badge ${suma === 100 ? 'bg-guinda' : 'bg-danger'}`;
}

function poblarSelectDocentes() {
    const sel = document.getElementById('curDocenteId');
    const docentes = listaUsuarios.filter((u) => u.rol === 'docente');
    sel.innerHTML = '<option value="">-- Sin asignar --</option>' +
        docentes.map((d) => `<option value="${d.id}">${AppAPI.escapeHTML(d.nombre)} (${AppAPI.escapeHTML(d.codigo_universitario ? 'CUI: ' + d.codigo_universitario : d.email)})</option>`).join('');
}

function abrirModalNuevoCurso() {
    document.getElementById('modalCursoTitle').textContent = 'Nuevo Curso / Sección';
    document.getElementById('formCurso').reset();
    document.getElementById('curId').value = '';
    document.getElementById('curPeriodo').value = '2026-B';
    document.getElementById('curGrupo').value = 'A';
    document.getElementById('curNotaMinima').value = '10.5';
    poblarSelectDocentes();
    document.getElementById('curDocenteId').value = currentUser.id;
    actualizarSumaPesosCurso();
    modalCursoBS.show();
}

function abrirModalEditarCurso(cursoId) {
    const c = listaCursos.find((x) => x.id === cursoId);
    if (!c) return;
    poblarSelectDocentes();
    document.getElementById('modalCursoTitle').textContent = `Editando: ${c.nombre}`;
    document.getElementById('curId').value = c.id;
    document.getElementById('curCodigo').value = c.codigo;
    document.getElementById('curNombre').value = c.nombre;
    document.getElementById('curCreditos').value = c.creditos;
    document.getElementById('curPeriodo').value = c.periodo;
    document.getElementById('curGrupo').value = c.grupo;
    document.getElementById('curDocenteId').value = c.docente_id || '';
    document.getElementById('curNotaMinima').value = c.nota_minima_aprobatoria;
    document.getElementById('curDescripcion').value = c.descripcion || '';
    document.getElementById('curPesoP1').value = c.peso_parcial1;
    document.getElementById('curPesoC1').value = c.peso_continua1;
    document.getElementById('curPesoP2').value = c.peso_parcial2;
    document.getElementById('curPesoC2').value = c.peso_continua2;
    document.getElementById('curPesoF').value = c.peso_final;
    document.getElementById('curPesoC3').value = c.peso_continua3;
    actualizarSumaPesosCurso();
    modalCursoBS.show();
}

async function eliminarCurso(id) {
    if (!confirm('¿Estás seguro de eliminar este curso y sus registros asociados?')) return;
    try {
        await AppAPI.fetchJSON(`/api/cursos/${id}`, { method: 'DELETE' });
        AppAPI.showAlert('globalAlert', 'Curso eliminado correctamente.', 'success');
        await cargarDatosSegunRol();
    } catch (error) {
        AppAPI.showAlert('globalAlert', error.message, 'danger');
    }
}

// ==================== ESTUDIANTE: OFERTA Y CALIFICACIONES ====================
async function cargarOfertaEstudiante() {
    const res = await AppAPI.fetchJSON('/api/cursos?scope=disponibles');
    const cursos = res.data || [];
    const tbody = document.getElementById('tablaOfertaCursos');

    if (cursos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-secondary py-4">No hay cursos activos disponibles.</td></tr>';
        return;
    }

    tbody.innerHTML = cursos.map((c) => `
        <tr>
            <td class="ps-3"><code>${AppAPI.escapeHTML(c.codigo)}</code></td>
            <td class="fw-bold text-dark">${AppAPI.escapeHTML(c.nombre)}</td>
            <td>${AppAPI.escapeHTML(c.periodo)} · G-${AppAPI.escapeHTML(c.grupo)}</td>
            <td>${c.creditos} créd.</td>
            <td>${AppAPI.escapeHTML(c.docente_nombre || 'Por asignar')}</td>
            <td class="text-end pe-3">
                ${c.ya_matriculado
                    ? '<span class="badge bg-success badge-estado">Matriculado</span>'
                    : `<button class="btn btn-guinda btn-sm fw-semibold btn-matricular-self" data-curso-id="${c.id}">Matricularme</button>`}
            </td>
        </tr>
    `).join('');

    tbody.querySelectorAll('.btn-matricular-self').forEach((btn) => {
        btn.addEventListener('click', async () => {
            try {
                await AppAPI.fetchJSON('/api/matriculas', {
                    method: 'POST',
                    body: { curso_id: Number(btn.dataset.cursoId) }
                });
                AppAPI.showAlert('globalAlert', 'Matrícula registrada correctamente.', 'success');
                await cargarDatosSegunRol();
            } catch (error) {
                AppAPI.showAlert('globalAlert', error.message, 'danger');
            }
        });
    });
}

async function cargarMisNotasEstudiante() {
    const res = await AppAPI.fetchJSON('/api/calificaciones/mis-notas');
    const notas = res.data || [];
    const tbody = document.getElementById('tablaMisNotas');

    const totalCreditos = notas.reduce((acc, n) => acc + Number(n.creditos || 0), 0);
    let sumaPonderada = 0;
    let aprobados = 0;
    let pendientes = 0;

    notas.forEach((n) => {
        sumaPonderada += Number(n.calculos.puntos_acumulados || 0) * Number(n.creditos || 0);
        if (n.calculos.estado_proyeccion === 'APROBADO' || n.calculos.estado_proyeccion === 'APROBADO_ASEGURADO') {
            aprobados++;
        } else {
            pendientes++;
        }
    });

    const promPond = totalCreditos > 0 ? (sumaPonderada / totalCreditos).toFixed(2) : '0.00';

    renderKPIs([
        { label: 'Asignaturas Matriculadas', value: notas.length, sub: `${totalCreditos} créditos inscritos`, color: 'text-dark' },
        { label: 'Promedio Ponderado Actual', value: promPond, sub: 'Ponderado por créditos', color: 'text-guinda' },
        { label: 'Cursos Aprobados / Asegurados', value: aprobados, sub: 'Meta superada', color: 'text-success' },
        { label: 'Cursos por Definir / Riesgo', value: pendientes, sub: 'Con evaluaciones pendientes', color: 'text-warning' }
    ]);

    if (notas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-secondary py-4">No tienes cursos matriculados todavía.</td></tr>';
        return;
    }

    const fmt = (nota, peso) => `${nota !== null && nota !== undefined ? Number(nota).toFixed(1) : 'Pend.'} (${Number(peso).toFixed(0)}%)`;

    tbody.innerHTML = notas.map((n) => `
        <tr>
            <td class="ps-3">
                <div class="fw-bold text-dark">${AppAPI.escapeHTML(n.nombre_curso)}</div>
                <div class="text-secondary small">${AppAPI.escapeHTML(n.curso_codigo)} · ${n.creditos} créd.</div>
            </td>
            <td class="small">
                <div>F1: Ex ${fmt(n.nota_parcial1, n.peso_parcial1)} | EC ${fmt(n.nota_continua1, n.peso_continua1)}</div>
                <div>F2: Ex ${fmt(n.nota_parcial2, n.peso_parcial2)} | EC ${fmt(n.nota_continua2, n.peso_continua2)}</div>
                <div>F3: Ex ${fmt(n.nota_final, n.peso_final)} | EC ${fmt(n.nota_continua3, n.peso_continua3)}</div>
            </td>
            <td>
                <strong class="text-dark">${n.calculos.puntos_acumulados.toFixed(2)} pts</strong>
                <div class="text-muted small">Evaluado: ${n.calculos.peso_evaluado}%</div>
            </td>
            <td>
                ${AppAPI.badgeEstadoHTML(n.calculos.estado_proyeccion)}
                <div class="small text-secondary">${AppAPI.escapeHTML(n.calculos.mensaje_proyeccion)}</div>
            </td>
            <td class="text-end pe-3">
                <a href="/calculadora.html?cursoId=${n.curso_id}" class="btn btn-outline-guinda btn-sm">Simular</a>
            </td>
        </tr>
    `).join('');
}

// ==================== PROFESOR: USUARIOS Y MATRÍCULAS ====================
async function cargarUsuarios() {
    const rolFiltro = document.getElementById('filtroRolUsuario').value;
    const url = rolFiltro ? `/api/usuarios?rol=${encodeURIComponent(rolFiltro)}` : '/api/usuarios';
    const res = await AppAPI.fetchJSON(url);
    if (!rolFiltro) listaUsuarios = res.data || [];
    const rows = res.data || [];

    const tbody = document.getElementById('tablaUsuarios');
    tbody.innerHTML = rows.map((u) => `
        <tr>
            <td class="ps-3"><code>${u.codigo_universitario ? AppAPI.escapeHTML(u.codigo_universitario) : 'N/A'}</code></td>
            <td class="fw-bold text-dark">${AppAPI.escapeHTML(u.nombre)}</td>
            <td>${AppAPI.escapeHTML(u.email)}</td>
            <td class="small">${AppAPI.escapeHTML(u.carrera)}</td>
            <td>${AppAPI.badgeRol(u.rol)}</td>
            <td>${u.activo ? '<span class="badge bg-success">Activo</span>' : '<span class="badge bg-danger">Inactivo</span>'}</td>
            <td class="text-end pe-3">
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-guinda btn-edit-usr" data-id="${u.id}">Editar</button>
                    <button class="btn btn-outline-danger btn-del-usr" data-id="${u.id}">Eliminar</button>
                </div>
            </td>
        </tr>
    `).join('');

    tbody.querySelectorAll('.btn-edit-usr').forEach((btn) => {
        btn.addEventListener('click', () => {
            const u = rows.find((x) => x.id === Number(btn.dataset.id));
            if (!u) return;
            document.getElementById('modalUsuarioTitle').textContent = 'Editar Usuario';
            document.getElementById('usrId').value = u.id;
            document.getElementById('usrCodigo').value = u.codigo_universitario || '';
            document.getElementById('usrRol').value = u.rol;
            document.getElementById('usrNombre').value = u.nombre;
            document.getElementById('usrEmail').value = u.email;
            document.getElementById('usrCarrera').value = u.carrera;
            document.getElementById('usrPassword').value = '';
            document.getElementById('usrPasswordHint').textContent = '(dejar vacía para no cambiar)';
            document.getElementById('usrActivo').checked = Boolean(u.activo);
            modalUsuarioBS.show();
        });
    });

    tbody.querySelectorAll('.btn-del-usr').forEach((btn) => {
        btn.addEventListener('click', async () => {
            if (!confirm('¿Estás seguro de eliminar este usuario?')) return;
            try {
                await AppAPI.fetchJSON(`/api/usuarios/${btn.dataset.id}`, { method: 'DELETE' });
                AppAPI.showAlert('globalAlert', 'Usuario eliminado.', 'success');
                await cargarDatosSegunRol();
            } catch (error) {
                AppAPI.showAlert('globalAlert', error.message, 'danger');
            }
        });
    });

    const estudiantes = listaUsuarios.filter((u) => u.rol === 'estudiante' && u.activo);
    document.getElementById('matEstudianteId').innerHTML =
        estudiantes.map((e) => `<option value="${e.id}">${AppAPI.escapeHTML(e.codigo_universitario)} - ${AppAPI.escapeHTML(e.nombre)}</option>`).join('');
    document.getElementById('matCursoId').innerHTML =
        listaCursos.map((c) => `<option value="${c.id}">${AppAPI.escapeHTML(c.codigo)} - ${AppAPI.escapeHTML(c.nombre)} (${AppAPI.escapeHTML(c.periodo)} G-${AppAPI.escapeHTML(c.grupo)})</option>`).join('');
}

async function cargarMatriculasDocente() {
    const res = await AppAPI.fetchJSON('/api/matriculas');
    const mats = res.data || [];
    const tbody = document.getElementById('tablaMatriculas');

    if (mats.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-secondary py-4">Sin matrículas registradas.</td></tr>';
        return;
    }

    tbody.innerHTML = mats.map((m) => `
        <tr>
            <td class="ps-3">
                <div class="fw-bold text-dark">${AppAPI.escapeHTML(m.estudiante_nombre)}</div>
                <div class="small text-secondary">CUI: ${AppAPI.escapeHTML(m.estudiante_codigo)} · ${AppAPI.escapeHTML(m.estudiante_email)}</div>
            </td>
            <td><code>${AppAPI.escapeHTML(m.curso_codigo)}</code> · ${AppAPI.escapeHTML(m.curso_nombre)}</td>
            <td>${AppAPI.escapeHTML(m.periodo)} · G-${AppAPI.escapeHTML(m.grupo)}</td>
            <td>${AppAPI.escapeHTML(m.docente_nombre || 'Sin asignar')}</td>
            <td><span class="badge ${m.estado === 'activa' ? 'bg-success' : 'bg-secondary'}">${AppAPI.escapeHTML(m.estado)}</span></td>
            <td class="text-end pe-3">
                <button class="btn btn-outline-danger btn-sm btn-del-mat" data-id="${m.id}">Eliminar</button>
            </td>
        </tr>
    `).join('');

    tbody.querySelectorAll('.btn-del-mat').forEach((btn) => {
        btn.addEventListener('click', async () => {
            if (!confirm('¿Eliminar esta matrícula y sus calificaciones?')) return;
            try {
                await AppAPI.fetchJSON(`/api/matriculas/${btn.dataset.id}`, { method: 'DELETE' });
                AppAPI.showAlert('globalAlert', 'Matrícula eliminada.', 'success');
                await cargarDatosSegunRol();
            } catch (error) {
                AppAPI.showAlert('globalAlert', error.message, 'danger');
            }
        });
    });
}

function bindEventListeners() {
    document.getElementById('btnNuevoCurso').addEventListener('click', abrirModalNuevoCurso);
    document.getElementById('filtroRolUsuario').addEventListener('change', cargarUsuarios);

    document.querySelectorAll('.peso-curso-input').forEach((inp) => {
        inp.addEventListener('input', actualizarSumaPesosCurso);
    });

    document.getElementById('curCatalogoSelect').addEventListener('change', (e) => {
        const cat = catalogoCursos.find((c) => String(c.id) === e.target.value);
        if (!cat) return;
        document.getElementById('curCodigo').value = cat.codigo;
        document.getElementById('curNombre').value = cat.nombre_curso;
        document.getElementById('curCreditos').value = cat.creditos;
        document.getElementById('curNotaMinima').value = cat.nota_minima_aprobatoria;
        document.getElementById('curPesoP1').value = cat.peso_parcial1;
        document.getElementById('curPesoC1').value = cat.peso_continua1;
        document.getElementById('curPesoP2').value = cat.peso_parcial2;
        document.getElementById('curPesoC2').value = cat.peso_continua2;
        document.getElementById('curPesoF').value = cat.peso_final;
        document.getElementById('curPesoC3').value = cat.peso_continua3;
        actualizarSumaPesosCurso();
    });

    document.getElementById('btnNuevoUsuario').addEventListener('click', () => {
        document.getElementById('modalUsuarioTitle').textContent = 'Nuevo Usuario';
        document.getElementById('formUsuario').reset();
        document.getElementById('usrId').value = '';
        document.getElementById('usrCarrera').value = 'Ingeniería de Sistemas';
        document.getElementById('usrActivo').checked = true;
        document.getElementById('usrPasswordHint').textContent = '(por defecto 123456 si se deja vacía)';
        modalUsuarioBS.show();
    });

    document.getElementById('formUsuario').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('usrId').value;
        const rolSeleccionado = document.getElementById('usrRol').value;
        const cui = document.getElementById('usrCodigo').value.trim();
        if (rolSeleccionado === 'estudiante' && (cui.length !== 8 || /\s/.test(cui))) {
            AppAPI.showAlert('globalAlert', 'El CUI es obligatorio para estudiantes y debe tener exactamente 8 caracteres.', 'warning');
            return;
        }
        const payload = {
            codigo_universitario: rolSeleccionado === 'estudiante' ? cui : null,
            rol: rolSeleccionado,
            nombre: document.getElementById('usrNombre').value.trim(),
            email: document.getElementById('usrEmail').value.trim(),
            carrera: document.getElementById('usrCarrera').value,
            password: document.getElementById('usrPassword').value,
            activo: document.getElementById('usrActivo').checked
        };

        try {
            if (id) {
                await AppAPI.fetchJSON(`/api/usuarios/${id}`, { method: 'PUT', body: payload });
            } else {
                await AppAPI.fetchJSON('/api/usuarios', { method: 'POST', body: payload });
            }
            modalUsuarioBS.hide();
            AppAPI.showAlert('globalAlert', 'Usuario guardado correctamente.', 'success');
            await cargarDatosSegunRol();
        } catch (error) {
            AppAPI.showAlert('globalAlert', error.message, 'danger');
        }
    });

    document.getElementById('formCurso').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('curId').value;
        const payload = {
            catalogo_id: document.getElementById('curCatalogoSelect').value || null,
            codigo: document.getElementById('curCodigo').value.trim(),
            nombre: document.getElementById('curNombre').value.trim(),
            creditos: Number(document.getElementById('curCreditos').value),
            periodo: document.getElementById('curPeriodo').value.trim(),
            grupo: document.getElementById('curGrupo').value.trim(),
            docente_id: document.getElementById('curDocenteId').value || null,
            nota_minima_aprobatoria: Number(document.getElementById('curNotaMinima').value),
            descripcion: document.getElementById('curDescripcion').value.trim(),
            peso_parcial1: Number(document.getElementById('curPesoP1').value),
            peso_continua1: Number(document.getElementById('curPesoC1').value),
            peso_parcial2: Number(document.getElementById('curPesoP2').value),
            peso_continua2: Number(document.getElementById('curPesoC2').value),
            peso_final: Number(document.getElementById('curPesoF').value),
            peso_continua3: Number(document.getElementById('curPesoC3').value)
        };

        try {
            if (id) {
                await AppAPI.fetchJSON(`/api/cursos/${id}`, { method: 'PUT', body: payload });
            } else {
                await AppAPI.fetchJSON('/api/cursos', { method: 'POST', body: payload });
            }
            modalCursoBS.hide();
            AppAPI.showAlert('globalAlert', 'Curso guardado correctamente.', 'success');
            await cargarDatosSegunRol();
        } catch (error) {
            AppAPI.showAlert('globalAlert', error.message, 'danger');
        }
    });

    document.getElementById('formDocenteMatricula').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            await AppAPI.fetchJSON('/api/matriculas', {
                method: 'POST',
                body: {
                    estudiante_id: Number(document.getElementById('matEstudianteId').value),
                    curso_id: Number(document.getElementById('matCursoId').value)
                }
            });
            AppAPI.showAlert('globalAlert', 'Matrícula registrada con éxito.', 'success');
            await cargarDatosSegunRol();
        } catch (error) {
            AppAPI.showAlert('globalAlert', error.message, 'danger');
        }
    });
}

initDashboard();
