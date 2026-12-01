document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('error-msg');
    const btn = e.target.querySelector('button');

    errorMsg.textContent = '';
    btn.textContent = 'Verificando...';
    btn.disabled = true;

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (res.ok) {
            window.location.href = '/admin';
        } else {
            errorMsg.textContent = data.error || 'Error al iniciar sesión';
            btn.textContent = 'Iniciar Sesión';
            btn.disabled = false;
        }
    } catch (err) {
        errorMsg.textContent = 'Error de conexión con el servidor';
        btn.textContent = 'Iniciar Sesión';
        btn.disabled = false;
    }
});