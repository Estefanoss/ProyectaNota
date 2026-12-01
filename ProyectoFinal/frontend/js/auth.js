const loginForm = document.getElementById('loginForm');
const alertMessage = document.getElementById('alertMessage');
const btnSubmit = document.getElementById('btnSubmit');
const emailInput = document.getElementById('email');
const rolLoginRadios = document.querySelectorAll('input[name="rolLogin"]');

function actualizarPlaceholderCorreoLogin() {
    const rolRadio = document.querySelector('input[name="rolLogin"]:checked');
    const esDocente = rolRadio && rolRadio.value === 'docente';
    if (emailInput) {
        emailInput.placeholder = esDocente ? 'profesor@unsa.edu.pe' : 'estudiante@unsa.edu.pe';
    }
}

rolLoginRadios.forEach((radio) => radio.addEventListener('change', actualizarPlaceholderCorreoLogin));
actualizarPlaceholderCorreoLogin();

async function verificarSesionActiva() {
    try {
        const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
        if (res.ok) {
            window.location.replace('/dashboard.html');
        }
    } catch (_) {}
}

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = document.getElementById('password').value;
    const rolRadio = document.querySelector('input[name="rolLogin"]:checked');
    const rol = rolRadio ? rolRadio.value : 'estudiante';

    if (!email || !password) {
        AppAPI.showAlert(alertMessage, 'Por favor, completa tu correo y contraseña.', 'warning');
        return;
    }

    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Verificando credenciales...';

    try {
        await AppAPI.fetchJSON('/api/auth/login', {
            method: 'POST',
            body: { email, password, rol }
        });
        AppAPI.showAlert(alertMessage, 'Acceso concedido. Redirigiendo a tu panel...', 'success');
        setTimeout(() => window.location.assign('/dashboard.html'), 450);
    } catch (error) {
        AppAPI.showAlert(alertMessage, error.message, 'danger');
    } finally {
        btnSubmit.disabled = false;
        btnSubmit.textContent = 'Iniciar sesión';
    }
});

verificarSesionActiva();
