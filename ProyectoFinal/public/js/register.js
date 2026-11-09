const registerForm = document.getElementById('registerForm');
const alertMessage = document.getElementById('alertMessage');
const btnRegister = document.getElementById('btnRegister');

function mostrarAlerta(texto, tipo = 'danger') {
    alertMessage.textContent = texto;
    alertMessage.className = `alert alert-${tipo}`;
}

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nombre = document.getElementById('nombre').value.trim();
    const email = document.getElementById('email').value.trim();
    const carrera = document.getElementById('carrera').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (!nombre || !email || !carrera || !password) {
        mostrarAlerta('Todos los campos son obligatorios.', 'warning');
        return;
    }

    if (password.length < 6) {
        mostrarAlerta('La contraseña debe tener al menos 6 caracteres.', 'warning');
        return;
    }

    if (password !== confirmPassword) {
        mostrarAlerta('Las contraseñas ingresadas no coinciden.', 'danger');
        return;
    }

    btnRegister.disabled = true;
    btnRegister.textContent = 'Registrando cuenta...';

    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, email, carrera, password })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'No se pudo completar el registro.');
        }

        mostrarAlerta('Cuenta creada con éxito. Redirigiendo al inicio de sesión...', 'success');
        registerForm.reset();
        setTimeout(() => {
            window.location.assign('/');
        }, 1200);
    } catch (error) {
        mostrarAlerta(error.message, 'danger');
    } finally {
        btnRegister.disabled = false;
        btnRegister.textContent = 'Registrarme';
    }
});
