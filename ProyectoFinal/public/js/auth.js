const loginForm = document.getElementById('loginForm');
const alertMessage = document.getElementById('alertMessage');
const btnSubmit = document.getElementById('btnSubmit');

function mostrarAlerta(texto, tipo = 'danger') {
    alertMessage.textContent = texto;
    alertMessage.className = `alert alert-${tipo}`;
}

// Verificar si ya tiene sesión activa
async function verificarSesionActiva() {
    try {
        const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
        if (res.ok) {
            window.location.replace('/dashboard.html');
        }
    } catch (err) {
        // Sin sesión previa
    }
}

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
        mostrarAlerta('Por favor, completa tu correo y contraseña.', 'warning');
        return;
    }

    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Verificando credenciales...';

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Credenciales incorrectas.');
        }

        mostrarAlerta('Acceso concedido. Redirigiendo a tu panel...', 'success');
        setTimeout(() => {
            window.location.assign('/dashboard.html');
        }, 500);
    } catch (error) {
        mostrarAlerta(error.message, 'danger');
    } finally {
        btnSubmit.disabled = false;
        btnSubmit.textContent = 'Iniciar sesión';
    }
});

verificarSesionActiva();
