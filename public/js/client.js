const API_URL = '/api/estudiantes';
const form = document.getElementById('studentForm');
const studentId = document.getElementById('studentId');
const nombre = document.getElementById('nombre');
const email = document.getElementById('email');
const carrera = document.getElementById('carrera');
const tableBody = document.getElementById('studentTableBody');
const message = document.getElementById('message');
const saveButton = document.getElementById('saveButton');
const cancelButton = document.getElementById('cancelButton');

function mostrarMensaje(texto, tipo) {
    message.textContent = texto;
    message.className = tipo;
}

// CARGAR ESTUDIANTES (GET)
async function cargarEstudiantes() {
    try {
        const response = await fetch(API_URL);
        const estudiantes = await response.json();
        
        tableBody.innerHTML = '';
        if (estudiantes.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="5">No hay estudiantes registrados.</td></tr>';
            return;
        }

        estudiantes.forEach(est => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${est.id}</td>
                <td>${est.nombre}</td>
                <td>${est.email}</td>
                <td>${est.carrera}</td>
                <td>
                    <button class="boton boton-secundario" onclick="prepararEdicion(${est.id}, '${est.nombre}', '${est.email}', '${est.carrera}')">Editar</button>
                    <button class="boton boton-peligro" onclick="eliminarEstudiante(${est.id})">Eliminar</button>
                </td>
            `;
            tableBody.appendChild(row);
        });
    } catch (error) {
        console.error('Error al cargar:', error);
        mostrarMensaje('No se pudieron cargar los datos de los estudiantes.', 'error');
    }
}

// CREAR O ACTUALIZAR (POST / PUT)
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
        nombre: nombre.value.trim(),
        email: email.value.trim(),
        carrera: carrera.value.trim()
    };

    const id = studentId.value;
    const method = id ? 'PUT' : 'POST';
    const url = id ? `${API_URL}/${id}` : API_URL;

    try {
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Error en la operación');

        mostrarMensaje(id ? '¡Estudiante actualizado exitosamente!' : '¡Estudiante registrado exitosamente!', 'success');
        limpiarFormulario();
        cargarEstudiantes();
    } catch (error) {
        mostrarMensaje(error.message, 'error');
    }
});

function prepararEdicion(id, nom, em, car) {
    studentId.value = id;
    nombre.value = nom;
    email.value = em;
    carrera.value = car;
    saveButton.textContent = 'Actualizar estudiante';
    cancelButton.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function limpiarFormulario() {
    form.reset();
    studentId.value = '';
    saveButton.textContent = 'Registrar estudiante';
    cancelButton.hidden = true;
}

cancelButton.addEventListener('click', limpiarFormulario);

// ELIMINAR (DELETE)
async function eliminarEstudiante(id) {
    if (!confirm('¿Estás segura de que deseas eliminar este estudiante?')) return;
    try {
        const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Error al eliminar el registro');
        
        mostrarMensaje('Estudiante eliminado correctamente.', 'success');
        cargarEstudiantes();
    } catch (error) {
        mostrarMensaje(error.message, 'error');
    }
}

cargarEstudiantes();