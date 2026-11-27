let currentUser = null;
let cursoActual = null;
let cursoId = null;
let esProfesor = false;

let modalMaterialBS = null;
let modalActividadBS = null;
let modalEntregaBS = null;
let modalVerEntregasBS = null;

async function initCurso() {
    document.getElementById('btnLogout').addEventListener('click', AppAPI.logout);

    const params = new URLSearchParams(window.location.search);
    cursoId = Number(params.get('id'));
    if (!cursoId) {
        window.location.replace('/dashboard.html');
        return;
    }

    document.getElementById('btnIrCalculadoraCurso').href = `/calculadora.html?cursoId=${cursoId}`;

    modalMaterialBS = new bootstrap.Modal(document.getElementById('modalMaterial'));
    modalActividadBS = new bootstrap.Modal(document.getElementById('modalActividad'));
    modalEntregaBS = new bootstrap.Modal(document.getElementById('modalEntrega'));
    modalVerEntregasBS = new bootstrap.Modal(document.getElementById('modalVerEntregas'));

    try {
        const perfil = await AppAPI.fetchJSON('/api/auth/me');
        currentUser = perfil.data;
        esProfesor = currentUser.rol === 'docente';

        const cRes = await AppAPI.fetchJSON(`/api/cursos/${cursoId}`);
        cursoActual = cRes.data;
    } catch (error) {
        AppAPI.showAlert('cursoAlert', error.message, 'danger');
        return;
    }

    renderCabeceraCurso();
    if (esProfesor) {
        document.getElementById('btnNuevoMaterial').classList.remove('d-none');
        document.getElementById('btnNuevaActividad').classList.remove('d-none');
        document.getElementById('panelSincronizar').classList.remove('d-none');
    }

    bindEvents();
    await Promise.all([cargarMateriales(), cargarActividades(), cargarCalificaciones()]);
}

function renderCabeceraCurso() {
    document.getElementById('cursoCodigoBadge').textContent = `${cursoActual.codigo} · Grupo ${cursoActual.grupo}`;
    document.getElementById('cursoPeriodoBadge').textContent = cursoActual.periodo;
    document.getElementById('cursoCreditosBadge').textContent = `${cursoActual.creditos} créditos`;
    document.getElementById('cursoTitulo').textContent = cursoActual.nombre;
    document.getElementById('cursoDescripcion').textContent = cursoActual.descripcion || 'Curso oficial del Aula Virtual.';
    document.getElementById('cursoDocente').textContent = `Profesor: ${cursoActual.docente_nombre || 'Sin asignar'}`;

    const pesos = [
        ['Ex. 1', cursoActual.peso_parcial1],
        ['EC 1', cursoActual.peso_continua1],
        ['Ex. 2', cursoActual.peso_parcial2],
        ['EC 2', cursoActual.peso_continua2],
        ['Ex. 3', cursoActual.peso_final],
        ['EC 3', cursoActual.peso_continua3]
    ];
    document.getElementById('cursoPesosResumen').innerHTML = pesos
        .map(([lbl, p]) => `<span class="badge bg-light text-dark border">${lbl}: ${Number(p)}%</span>`)
        .join('');
}

async function cargarMateriales() {
    const res = await AppAPI.fetchJSON(`/api/materiales/curso/${cursoId}`);
    const mats = res.data || [];
    const cont = document.getElementById('listaMateriales');

    if (mats.length === 0) {
        cont.innerHTML = '<div class="col-12"><div class="card border-0 shadow-sm rounded-3 p-4 text-center text-secondary">No hay materiales publicados en este curso todavía.</div></div>';
        return;
    }

    cont.innerHTML = mats.map((m) => `
        <div class="col-md-6">
            <div class="card border-0 shadow-sm rounded-3 h-100">
                <div class="card-body p-4 d-flex flex-column">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <span class="badge bg-guinda">${AppAPI.escapeHTML(m.fase)}</span>
                        <span class="badge bg-light text-secondary border text-uppercase">${AppAPI.escapeHTML(m.tipo)}</span>
                    </div>
                    <h3 class="h6 fw-bold text-dark mb-1">${AppAPI.escapeHTML(m.titulo)}</h3>
                    <p class="small text-secondary flex-grow-1 mb-3">${AppAPI.escapeHTML(m.descripcion || '')}</p>
                    <div class="d-flex justify-content-between align-items-center mt-auto pt-2 border-top">
                        <a href="${AppAPI.escapeHTML(m.url_recurso)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-guinda btn-sm fw-semibold">
                            Abrir / Descargar
                        </a>
                        ${esProfesor ? `<button class="btn btn-outline-danger btn-sm btn-del-mat" data-id="${m.id}">Eliminar</button>` : ''}
                    </div>
                </div>
            </div>
        </div>
    `).join('');

    cont.querySelectorAll('.btn-del-mat').forEach((btn) => {
        btn.addEventListener('click', async () => {
            if (!confirm('¿Eliminar este material?')) return;
            try {
                await AppAPI.fetchJSON(`/api/materiales/${btn.dataset.id}`, { method: 'DELETE' });
                AppAPI.showAlert('cursoAlert', 'Material eliminado.', 'success');
                await cargarMateriales();
            } catch (error) {
                AppAPI.showAlert('cursoAlert', error.message, 'danger');
            }
        });
    });
}

async function cargarActividades() {
    const res = await AppAPI.fetchJSON(`/api/actividades/curso/${cursoId}`);
    const acts = res.data || [];
    const cont = document.getElementById('listaActividades');

    if (acts.length === 0) {
        cont.innerHTML = '<div class="col-12"><div class="card border-0 shadow-sm rounded-3 p-4 text-center text-secondary">No hay actividades publicadas aún.</div></div>';
        return;
    }

    cont.innerHTML = acts.map((a) => {
        let footerHTML = '';
        if (esProfesor) {
            footerHTML = `
                <div class="d-flex gap-2">
                    <button class="btn btn-guinda btn-sm fw-semibold btn-ver-entregas" data-id="${a.id}" data-titulo="${AppAPI.escapeHTML(a.titulo)}">
                        Revisar Entregas (${a.total_entregas || 0})
                    </button>
                    <button class="btn btn-outline-danger btn-sm btn-del-act" data-id="${a.id}">Eliminar</button>
                </div>`;
        } else {
            const yaCalif = a.entrega_nota !== null && a.entrega_nota !== undefined;
            const estadoBadge = yaCalif
                ? `<span class="badge bg-success badge-estado">Calificada: ${Number(a.entrega_nota).toFixed(1)} / ${Number(a.puntaje_maximo)}</span>`
                : a.entrega_id
                    ? '<span class="badge bg-guinda badge-estado">Entregada (pendiente de nota)</span>'
                    : '<span class="badge bg-warning text-dark badge-estado">Pendiente</span>';
            footerHTML = `
                <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <div>
                        ${estadoBadge}
                        ${a.retroalimentacion ? `<div class="small text-secondary mt-1">Feedback: ${AppAPI.escapeHTML(a.retroalimentacion)}</div>` : ''}
                    </div>
                    ${yaCalif ? '' : `<button class="btn btn-guinda btn-sm fw-semibold btn-entregar" data-id="${a.id}" data-titulo="${AppAPI.escapeHTML(a.titulo)}">${a.entrega_id ? 'Actualizar Entrega' : 'Subir Entrega'}</button>`}
                </div>`;
        }

        return `
            <div class="col-md-6">
                <div class="card border-0 shadow-sm rounded-3 h-100">
                    <div class="card-body p-4 d-flex flex-column">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="badge bg-secondary">${AppAPI.labelComponente(a.componente)}</span>
                            <span class="small text-muted">Límite: ${AppAPI.formatDate(a.fecha_limite)}</span>
                        </div>
                        <h3 class="h6 fw-bold text-dark mb-1">${AppAPI.escapeHTML(a.titulo)}</h3>
                        <p class="small text-secondary flex-grow-1 mb-3">${AppAPI.escapeHTML(a.descripcion || 'Sin indicaciones adicionales.')}</p>
                        <div class="pt-2 border-top mt-auto">${footerHTML}</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    cont.querySelectorAll('.btn-del-act').forEach((btn) => {
        btn.addEventListener('click', async () => {
            if (!confirm('¿Eliminar esta actividad y sus entregas?')) return;
            try {
                await AppAPI.fetchJSON(`/api/actividades/${btn.dataset.id}`, { method: 'DELETE' });
                AppAPI.showAlert('cursoAlert', 'Actividad eliminada.', 'success');
                await cargarActividades();
            } catch (error) {
                AppAPI.showAlert('cursoAlert', error.message, 'danger');
            }
        });
    });

    cont.querySelectorAll('.btn-entregar').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.getElementById('formEntrega').reset();
            document.getElementById('entActividadId').value = btn.dataset.id;
            document.getElementById('modalEntregaTitle').textContent = `Entrega: ${btn.dataset.titulo}`;
            modalEntregaBS.show();
        });
    });

    cont.querySelectorAll('.btn-ver-entregas').forEach((btn) => {
        btn.addEventListener('click', () => abrirModalEntregas(Number(btn.dataset.id), btn.dataset.titulo));
    });
}

async function abrirModalEntregas(actividadId, titulo) {
    document.getElementById('modalVerEntregasTitle').textContent = `Entregas: ${titulo}`;
    const box = document.getElementById('contenedorEntregasActividad');
    box.innerHTML = '<div class="text-secondary small">Cargando entregas...</div>';
    modalVerEntregasBS.show();

    try {
        const res = await AppAPI.fetchJSON(`/api/actividades/${actividadId}/entregas`);
        const entregas = res.data || [];

        if (entregas.length === 0) {
            box.innerHTML = '<div class="alert alert-light border text-secondary mb-0">Ningún estudiante ha enviado entregas aún.</div>';
            return;
        }

        box.innerHTML = entregas.map((e) => `
            <div class="border rounded p-3 mb-3">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <div>
                        <div class="fw-bold">${AppAPI.escapeHTML(e.estudiante_nombre)}</div>
                        <div class="small text-muted">CUI: ${AppAPI.escapeHTML(e.codigo_universitario)} · Enviado: ${AppAPI.formatDate(e.fecha_entrega)}</div>
                    </div>
                    ${e.url_entrega ? `<a href="${AppAPI.escapeHTML(e.url_entrega)}" target="_blank" class="btn btn-outline-guinda btn-sm">Ver Adjunto / Link</a>` : ''}
                </div>
                ${e.comentario ? `<p class="small bg-light p-2 rounded mb-2">${AppAPI.escapeHTML(e.comentario)}</p>` : ''}
                <div class="row g-2 align-items-end">
                    <div class="col-md-3">
                        <label class="form-label small mb-0">Nota (0-20)</label>
                        <input type="number" step="0.5" min="0" max="20" class="form-control form-control-sm ent-nota" data-entrega-id="${e.id}" value="${e.nota ?? ''}">
                    </div>
                    <div class="col-md-6">
                        <label class="form-label small mb-0">Retroalimentación</label>
                        <input type="text" class="form-control form-control-sm ent-retro" data-entrega-id="${e.id}" value="${AppAPI.escapeHTML(e.retroalimentacion || '')}" placeholder="Comentarios para el estudiante...">
                    </div>
                    <div class="col-md-3">
                        <button class="btn btn-guinda btn-sm w-100 fw-semibold btn-guardar-nota-entrega" data-entrega-id="${e.id}">Guardar Nota</button>
                    </div>
                </div>
            </div>
        `).join('');

        box.querySelectorAll('.btn-guardar-nota-entrega').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const eid = btn.dataset.entregaId;
                const nota = box.querySelector(`.ent-nota[data-entrega-id="${eid}"]`).value;
                const retro = box.querySelector(`.ent-retro[data-entrega-id="${eid}"]`).value;
                try {
                    await AppAPI.fetchJSON(`/api/actividades/entregas/${eid}/calificar`, {
                        method: 'PUT',
                        body: { nota: Number(nota), retroalimentacion: retro }
                    });
                    btn.textContent = '¡Guardada!';
                    btn.classList.replace('btn-guinda', 'btn-success');
                    await cargarActividades();
                } catch (error) {
                    alert(error.message);
                }
            });
        });
    } catch (error) {
        box.innerHTML = `<div class="alert alert-danger">${AppAPI.escapeHTML(error.message)}</div>`;
    }
}

async function cargarCalificaciones() {
    const res = await AppAPI.fetchJSON(`/api/calificaciones/curso/${cursoId}`);
    const filas = res.data || [];
    const tbody = document.getElementById('tablaCalificacionesCurso');

    document.getElementById('calificacionesSubtitulo').textContent = esProfesor
        ? 'Registra las 6 evaluaciones oficiales por estudiante o usa "Promediar desde Actividades".'
        : 'Tus notas oficiales registradas por el profesor.';

    if (filas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="text-secondary py-4">No hay estudiantes matriculados en este curso.</td></tr>';
        return;
    }

    const fmt = (v) => (v === null || v === undefined ? 'Pend.' : Number(v).toFixed(1));

    tbody.innerHTML = filas.map((f) => {
        if (esProfesor) {
            return `
                <tr data-matricula-id="${f.matricula_id}">
                    <td class="text-start ps-3">
                        <div class="fw-bold text-dark">${AppAPI.escapeHTML(f.estudiante_nombre)}</div>
                        <div class="small text-secondary">CUI: ${AppAPI.escapeHTML(f.codigo_universitario)}</div>
                    </td>
                    <td><input type="number" step="0.1" min="0" max="20" class="form-control nota-input-sm mx-auto f-p1" value="${f.nota_parcial1 ?? ''}"></td>
                    <td><input type="number" step="0.1" min="0" max="20" class="form-control nota-input-sm mx-auto f-c1" value="${f.nota_continua1 ?? ''}"></td>
                    <td><input type="number" step="0.1" min="0" max="20" class="form-control nota-input-sm mx-auto f-p2" value="${f.nota_parcial2 ?? ''}"></td>
                    <td><input type="number" step="0.1" min="0" max="20" class="form-control nota-input-sm mx-auto f-c2" value="${f.nota_continua2 ?? ''}"></td>
                    <td><input type="number" step="0.1" min="0" max="20" class="form-control nota-input-sm mx-auto f-f" value="${f.nota_final ?? ''}"></td>
                    <td><input type="number" step="0.1" min="0" max="20" class="form-control nota-input-sm mx-auto f-c3" value="${f.nota_continua3 ?? ''}"></td>
                    <td class="fw-bold text-dark">${f.calculos.puntos_acumulados.toFixed(2)} pts</td>
                    <td>
                        ${AppAPI.badgeEstadoHTML(f.calculos.estado_proyeccion)}
                        <div class="small text-secondary">${AppAPI.escapeHTML(f.calculos.mensaje_proyeccion)}</div>
                    </td>
                    <td class="pe-3">
                        <button class="btn btn-guinda btn-sm fw-semibold btn-save-calif" data-matricula-id="${f.matricula_id}">Guardar</button>
                    </td>
                </tr>`;
        }

        return `
            <tr>
                <td class="text-start ps-3 fw-bold text-dark">${AppAPI.escapeHTML(f.estudiante_nombre)}</td>
                <td>${fmt(f.nota_parcial1)}</td>
                <td>${fmt(f.nota_continua1)}</td>
                <td>${fmt(f.nota_parcial2)}</td>
                <td>${fmt(f.nota_continua2)}</td>
                <td>${fmt(f.nota_final)}</td>
                <td>${fmt(f.nota_continua3)}</td>
                <td class="fw-bold text-dark">${f.calculos.puntos_acumulados.toFixed(2)} pts</td>
                <td>
                    ${AppAPI.badgeEstadoHTML(f.calculos.estado_proyeccion)}
                    <div class="small text-secondary">${AppAPI.escapeHTML(f.calculos.mensaje_proyeccion)}</div>
                </td>
                <td class="pe-3">
                    <a href="/calculadora.html?cursoId=${cursoId}" class="btn btn-outline-guinda btn-sm">Simular</a>
                </td>
            </tr>`;
    }).join('');

    tbody.querySelectorAll('.btn-save-calif').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const tr = btn.closest('tr');
            const matId = btn.dataset.matriculaId;
            const payload = {
                nota_parcial1: tr.querySelector('.f-p1').value,
                nota_continua1: tr.querySelector('.f-c1').value,
                nota_parcial2: tr.querySelector('.f-p2').value,
                nota_continua2: tr.querySelector('.f-c2').value,
                nota_final: tr.querySelector('.f-f').value,
                nota_continua3: tr.querySelector('.f-c3').value
            };
            try {
                await AppAPI.fetchJSON(`/api/calificaciones/matricula/${matId}`, {
                    method: 'PUT',
                    body: payload
                });
                AppAPI.showAlert('cursoAlert', 'Calificaciones guardadas correctamente.', 'success');
                await cargarCalificaciones();
            } catch (error) {
                AppAPI.showAlert('cursoAlert', error.message, 'danger');
            }
        });
    });
}

function bindEvents() {
    document.getElementById('btnNuevoMaterial').addEventListener('click', () => {
        document.getElementById('formMaterial').reset();
        modalMaterialBS.show();
    });

    document.getElementById('formMaterial').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData();
        fd.append('titulo', document.getElementById('matTitulo').value.trim());
        fd.append('fase', document.getElementById('matFase').value);
        fd.append('tipo', document.getElementById('matTipo').value);
        fd.append('descripcion', document.getElementById('matDescripcion').value.trim());
        fd.append('url_recurso', document.getElementById('matUrl').value.trim());
        const file = document.getElementById('matArchivo').files[0];
        if (file) fd.append('archivo', file);

        try {
            await AppAPI.fetchJSON(`/api/materiales/curso/${cursoId}`, { method: 'POST', body: fd });
            modalMaterialBS.hide();
            AppAPI.showAlert('cursoAlert', 'Material publicado correctamente.', 'success');
            await cargarMateriales();
        } catch (error) {
            AppAPI.showAlert('cursoAlert', error.message, 'danger');
        }
    });

    document.getElementById('btnNuevaActividad').addEventListener('click', () => {
        document.getElementById('formActividad').reset();
        modalActividadBS.show();
    });

    document.getElementById('formActividad').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            await AppAPI.fetchJSON(`/api/actividades/curso/${cursoId}`, {
                method: 'POST',
                body: {
                    titulo: document.getElementById('actTitulo').value.trim(),
                    descripcion: document.getElementById('actDescripcion').value.trim(),
                    componente: document.getElementById('actComponente').value,
                    puntaje_maximo: Number(document.getElementById('actPuntaje').value),
                    fecha_limite: document.getElementById('actFechaLimite').value || null
                }
            });
            modalActividadBS.hide();
            AppAPI.showAlert('cursoAlert', 'Actividad creada correctamente.', 'success');
            await cargarActividades();
        } catch (error) {
            AppAPI.showAlert('cursoAlert', error.message, 'danger');
        }
    });

    document.getElementById('formEntrega').addEventListener('submit', async (e) => {
        e.preventDefault();
        const actId = document.getElementById('entActividadId').value;
        const fd = new FormData();
        fd.append('comentario', document.getElementById('entComentario').value.trim());
        fd.append('url_entrega', document.getElementById('entUrl').value.trim());
        const file = document.getElementById('entArchivo').files[0];
        if (file) fd.append('archivo', file);

        try {
            await AppAPI.fetchJSON(`/api/actividades/${actId}/entregas`, { method: 'POST', body: fd });
            modalEntregaBS.hide();
            AppAPI.showAlert('cursoAlert', 'Entrega registrada con éxito.', 'success');
            await cargarActividades();
        } catch (error) {
            AppAPI.showAlert('cursoAlert', error.message, 'danger');
        }
    });

    document.getElementById('btnSincronizarNotas').addEventListener('click', async () => {
        const componente = document.getElementById('selectSyncComponente').value;
        try {
            const res = await AppAPI.fetchJSON(`/api/calificaciones/curso/${cursoId}/sincronizar`, {
                method: 'POST',
                body: { componente }
            });
            AppAPI.showAlert('cursoAlert', res.message, 'success');
            await cargarCalificaciones();
        } catch (error) {
            AppAPI.showAlert('cursoAlert', error.message, 'danger');
        }
    });
}

initCurso();
