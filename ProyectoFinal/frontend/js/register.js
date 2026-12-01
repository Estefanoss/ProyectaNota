const registerForm = document.getElementById('registerForm');
const alertMessage = document.getElementById('alertMessage');
const btnRegister = document.getElementById('btnRegister');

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

    if (!codigo_universitario || !nombre || !email || !carrera || !password) {
        AppAPI.showAlert(alertMessage, 'Todos los campos son obligatorios.', 'warning');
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
        await AppAPI.fetchJSON('/api/auth/register', {
            method: 'POST',
            body: { rol, codigo_universitario, nombre, email, carrera, password }
        });
        AppAPI.showAlert(alertMessage, 'Cuenta creada con éxito. Redirigiendo al inicio de sesión...', 'success');
        registerForm.reset();
        setTimeout(() => window.location.assign('/'), 1200);
    } catch (error) {
        AppAPI.showAlert(alertMessage, error.message, 'danger');
    } finally {
        btnRegister.disabled = false;
        btnRegister.textContent = 'Registrarme';
    }
});
