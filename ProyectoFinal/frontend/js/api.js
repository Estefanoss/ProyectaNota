window.AppAPI = (() => {
    function escapeHTML(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    async function fetchJSON(url, options = {}) {
        const config = {
            credentials: 'same-origin',
            ...options
        };

        if (config.body && !(config.body instanceof FormData)) {
            config.headers = {
                'Content-Type': 'application/json',
                ...(config.headers || {})
            };
            if (typeof config.body !== 'string') {
                config.body = JSON.stringify(config.body);
            }
        }

        const res = await fetch(url, config);
        const data = await res.json().catch(() => ({}));

        if (res.status === 401 && !url.includes('/api/auth/login') && !url.includes('/api/auth/me')) {
            window.location.replace('/');
            throw new Error('Sesión expirada.');
        }

        if (!res.ok) {
            throw new Error(data.message || `Error HTTP ${res.status}`);
        }
        return data;
    }

    function showAlert(elOrId, message, type = 'success') {
        const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
        if (!el) return;
        el.textContent = message;
        el.className = `alert alert-${type}`;
        if (type === 'success' || type === 'info') {
            clearTimeout(el._timer);
            el._timer = setTimeout(() => {
                el.className = 'alert d-none';
            }, 4500);
        }
    }

    function formatDate(dateStr) {
        if (!dateStr) return 'Sin fecha límite';
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return 'Sin fecha';
        return d.toLocaleString('es-PE', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    }

    function obtenerBadgeEstado(estado) {
        switch (estado) {
            case 'APROBADO':
            case 'APROBADO_ASEGURADO':
                return { clase: 'bg-success', etiqueta: 'Aprobado' };
            case 'ALCANZABLE':
                return { clase: 'bg-guinda', etiqueta: 'Meta Alcanzable' };
            case 'EXIGENTE':
                return { clase: 'bg-warning text-dark', etiqueta: 'Meta Exigente' };
            case 'RIESGO_CRITICO':
            case 'DESAPROBADO':
                return { clase: 'bg-danger', etiqueta: 'En Riesgo / Desaprobado' };
            default:
                return { clase: 'bg-secondary', etiqueta: 'En curso' };
        }
    }

    function badgeEstadoHTML(estado) {
        const info = obtenerBadgeEstado(estado);
        return `<span class="badge ${info.clase} badge-estado mb-1">${info.etiqueta}</span>`;
    }

    function badgeRol(rol) {
        if (rol === 'docente') {
            return '<span class="badge bg-guinda">Profesor</span>';
        }
        return '<span class="badge bg-success">Estudiante</span>';
    }

    function labelComponente(comp) {
        const map = {
            parcial1: 'Examen Teoría 1',
            continua1: 'Eval. Continua 1',
            parcial2: 'Examen Teoría 2',
            continua2: 'Eval. Continua 2',
            final: 'Examen Teoría 3',
            continua3: 'Eval. Continua 3'
        };
        return map[comp] || comp;
    }

    function calcularProyeccionCliente(curso) {
        const notaMinima = Number(curso.nota_minima_aprobatoria ?? 10.5);
        const campos = [
            { peso: Number(curso.peso_parcial1 || 0), nota: curso.nota_parcial1 },
            { peso: Number(curso.peso_continua1 || 0), nota: curso.nota_continua1 },
            { peso: Number(curso.peso_parcial2 || 0), nota: curso.nota_parcial2 },
            { peso: Number(curso.peso_continua2 || 0), nota: curso.nota_continua2 },
            { peso: Number(curso.peso_final || 0), nota: curso.nota_final },
            { peso: Number(curso.peso_continua3 || 0), nota: curso.nota_continua3 }
        ];

        let puntos = 0;
        let pesoEval = 0;
        let pesoRest = 0;

        campos.forEach((c) => {
            if (c.nota !== null && c.nota !== undefined && String(c.nota).trim() !== '' && !Number.isNaN(Number(c.nota))) {
                puntos += Number(c.nota) * (c.peso / 100);
                pesoEval += c.peso;
            } else {
                pesoRest += c.peso;
            }
        });

        puntos = Number(puntos.toFixed(2));
        let estado = 'ALCANZABLE';
        let mensaje = '';
        let requerida = 0;

        if (pesoRest === 0) {
            estado = puntos >= notaMinima ? 'APROBADO' : 'DESAPROBADO';
            mensaje = puntos >= notaMinima
                ? `Asignatura aprobada con promedio final de ${puntos.toFixed(2)}.`
                : `Asignatura finalizada con ${puntos.toFixed(2)} (requería ${notaMinima.toFixed(2)}).`;
        } else {
            const raw = (notaMinima - puntos) / (pesoRest / 100);
            requerida = Number(Math.max(0, raw).toFixed(2));
            if (raw <= 0) {
                estado = 'APROBADO_ASEGURADO';
                mensaje = `¡Ya aseguraste aprobar! Tienes ${puntos.toFixed(2)} pts acumulados.`;
            } else if (requerida > 20) {
                estado = 'RIESGO_CRITICO';
                mensaje = `Necesitarías ${requerida.toFixed(2)}/20 en el ${pesoRest.toFixed(0)}% restante (supera 20).`;
            } else if (requerida >= 14) {
                estado = 'EXIGENTE';
                mensaje = `Necesitas promediar ${requerida.toFixed(2)}/20 en el ${pesoRest.toFixed(0)}% restante (Exámenes/Continuas pendientes).`;
            } else {
                estado = 'ALCANZABLE';
                mensaje = `Necesitas promediar ${requerida.toFixed(2)}/20 en el ${pesoRest.toFixed(0)}% restante (Exámenes/Continuas pendientes).`;
            }
        }

        return {
            puntos_acumulados: puntos,
            peso_evaluado: Number(pesoEval.toFixed(2)),
            peso_restante: Number(pesoRest.toFixed(2)),
            nota_requerida_restante: requerida,
            estado_proyeccion: estado,
            mensaje_proyeccion: mensaje
        };
    }

    async function logout() {
        try {
            await fetchJSON('/api/auth/logout', { method: 'POST' });
        } finally {
            window.location.replace('/');
        }
    }

    return {
        escapeHTML,
        fetchJSON,
        showAlert,
        formatDate,
        obtenerBadgeEstado,
        badgeEstadoHTML,
        badgeRol,
        labelComponente,
        calcularProyeccionCliente,
        logout
    };
})();
