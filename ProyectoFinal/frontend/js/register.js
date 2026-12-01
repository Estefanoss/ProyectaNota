const registerForm = document.getElementById('registerForm');
const alertMessage = document.getElementById('alertMessage');
const btnRegister = document.getElementById('btnRegister');
const codigoDocenteGroup = document.getElementById('codigoDocenteGroup');
const codigoDocenteInput = document.getElementById('codigo_docente');
const rolRadios = document.querySelectorAll('input[name="rolRegister"]');

function actualizarCampoDocente() {
    const rolRadio = document.querySelector('input[name="rolRegister"]:checked');
    const esDocente = rolRadio && rolRadio.value === 'docente';
    if (codigoDocenteGroup) {
        codigoDocenteGroup.classList.toggle('d-none', !esDocente);
    }
    if (codigoDocenteInput) {
        codigoDocenteInput.required = esDocente;
        if (!esDocente) codigoDocenteInput.value = '';
    }
}

rolRadios.forEach((radio) => radio.addEventListener('change', actualizarCampoDocente));
actualizarCampoDocente();

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const rolRadio = document.querySelector('input[name="rolRegister"]:checked');
    const rol = rolRadio ? rolRadio.value : 'estudiante';
    const codigo_universitario = document.getElementById('codigo_universitario').value.trim();
    const nombre = document.getElementById('nombre').value.trim();
    const email = document.getElementById('email').value.trim();
    const carrera = document.getElementById('carrera').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const codigo_docente = codigoDocenteInput ? codigoDocenteInput.value.trim() : '';

    if (!codigo_universitario || !nombre || !email || !carrera || !password) {
        AppAPI.showAlert(alertMessage, 'Todos los campos son obligatorios.', 'warning');
        return;
    }
    if (rol === 'docente' && !codigo_docente) {
        AppAPI.showAlert(alertMessage, 'Debes ingresar el código de autorización docente.', 'warning');
        return;
    }
    if (codigo_universitario.length !== 8 || /\s/.test(codigo_universitario)) {
        AppAPI.showAlert(alertMessage, 'El CUI es obligatorio y debe tener exactamente 8 caracteres sin espacios.', 'warning');
        return;
    }
    if (password.length < 6) {
        AppAPI.showAlert(alertMessage, 'La contraseña debe tener al menos 6 caracteres.', 'warning');
        return;
    }
    if (password !== confirmPassword) {
        AppAPI.showAlert(alertMessage, 'Las contraseñas ingresadas no coinciden.', 'danger');
        return;
    }

    btnRegister.disabled = true;
    btnRegister.textContent = 'Registrando cuenta...';

    try {
        const payload = { rol, codigo_universitario, nombre, email, carrera, password };
        if (rol === 'docente') {
            payload.codigo_docente = codigo_docente;
        }
        await AppAPI.fetchJSON('/api/auth/register', {
            method: 'POST',
            body: payload
        });
        AppAPI.showAlert(alertMessage, 'Cuenta creada con éxito. Redirigiendo al inicio de sesión...', 'success');
        registerForm.reset();
        actualizarCampoDocente();
        setTimeout(() => window.location.assign('/'), 1200);
    } catch (error) {
        AppAPI.showAlert(alertMessage, error.message, 'danger');
    } finally {
        btnRegister.disabled = false;
        btnRegister.textContent = 'Registrarme';
    }
});
