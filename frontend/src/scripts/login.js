// ==========================================
// 🔐 LOGIN.JS
// Este script maneja toda la autenticación:
// Registro, Login, validación de formularios
// y protección de rutas (NavGuard).
// ==========================================

const STRAPI_URL = "http://13.60.254.88:1337";

// ==========================================
// 🛠️ 1. UTILIDADES Y VALIDACIONES
// ==========================================

// Comprueba si un texto tiene formato de correo válido (ej: texto@texto.com)
function validateEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

// Muestra un texto rojo de error debajo de un input específico
function showError(inputId, message) {
    const errorSpan = document.getElementById(`${inputId}Error`);
    const inputField = document.getElementById(inputId);

    // Activamos el texto de error
    if (errorSpan) {
        errorSpan.innerText = message;
        errorSpan.classList.remove('hidden');
        errorSpan.classList.add('block');
    }

    // Le ponemos un borde rojo al input para que llame la atención
    if (inputField) {
        inputField.classList.add('border-rose-500/50', 'bg-rose-500/5');
    }
}

// Limpia todos los errores visuales de un formulario antes de volver a enviarlo
function clearErrors(form) {
    const spans = form.querySelectorAll('span[id$="Error"]');
    const inputs = form.querySelectorAll('input');

    spans.forEach(s => {
        s.classList.add('hidden');
        s.classList.remove('block');
        s.innerText = '';
    });

    inputs.forEach(i => i.classList.remove('border-rose-500/50', 'bg-rose-500/5'));
}

// ==========================================
// 👤 2. ESTADO DEL USUARIO (NAVBAR)
// ==========================================
// Revisa si hay sesión iniciada y cambia el botón "Acceder" por el Perfil del usuario
function updateNavbarAuth() {
    const container = document.getElementById('userStatusContainer');
    if (!container) return; // Si no hay navbar (ej. en la página de login), no hace nada

    // Leemos los datos de la memoria del navegador
    const token = localStorage.getItem('gameVaultToken');
    const userData = localStorage.getItem('gameVaultUser');

    if (token && userData) {
        // SI ESTÁ LOGUEADO: Mostramos su nombre y el botón de Cerrar Sesión
        const user = JSON.parse(userData);
        container.innerHTML = `
            <div class="flex items-center gap-4 animate-fade-in">
                <div class="flex flex-col items-end leading-none">
                    <span class="text-xs text-theme-text font-bold">${user.username}</span>
                </div>
                <button id="logoutBtn" class="w-8 h-8 rounded-lg bg-theme-surface border border-theme-border flex items-center justify-center text-rose-500 hover:bg-rose-500 hover:text-white transition-all shadow-lg">
                    ✕
                </button>
            </div>
        `;

        // Lógica para Cerrar Sesión
        document.getElementById('logoutBtn').onclick = () => {
            // Borramos los datos de sesión y el carrito
            localStorage.removeItem('gameVaultToken');
            localStorage.removeItem('gameVaultUser');
            localStorage.removeItem('gameVaultCart');

            // Redirigimos al inicio
            window.location.href = '/';
        };
    } else {
        // SI NO ESTÁ LOGUEADO: Mostramos el botón normal de "Acceder"
        container.innerHTML = `
            <a href="/login" class="flex items-center gap-2 px-5 py-2.5 bg-theme-surface border border-theme-border rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:border-violet-500 transition-all uppercase tracking-widest no-underline">
                Acceder
            </a>
        `;
    }
}

// ==========================================
// 🔑 3. LÓGICA DEL LOGIN
// ==========================================
function initLoginForm() {
    const form = document.getElementById('loginRealForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault(); // Evitamos que la página recargue al darle al botón
        clearErrors(form); // Limpiamos errores anteriores

        const email = document.getElementById('email').value;
        const password = document.getElementById('pass').value;
        const submitBtn = form.querySelector('button[type="submit"]');

        // Validación inicial
        if (!validateEmail(email)) {
            showError('email', "Formato de correo no válido");
            return;
        }

        // Estado de carga (Loading)
        const originalText = submitBtn.innerText;
        submitBtn.innerText = "SINCRO...";
        submitBtn.disabled = true;

        try {
            // Enviamos las credenciales a Strapi
            const res = await fetch(`${STRAPI_URL}/api/auth/local`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ identifier: email, password })
            });
            const data = await res.json();

            // Si Strapi nos devuelve un JWT (Token), el login fue exitoso
            if (data.jwt) {
                localStorage.setItem('gameVaultToken', data.jwt);
                localStorage.setItem('gameVaultUser', JSON.stringify(data.user));
                window.location.href = '/'; // Llevamos al usuario a la tienda
            } else {
                showError('authGeneral', "Credenciales incorrectas");
                submitBtn.innerText = originalText;
                submitBtn.disabled = false;
            }
        } catch (err) {
            console.error(err);
            showError('authGeneral', "Error de conexión con el servidor");
            submitBtn.innerText = originalText;
            submitBtn.disabled = false;
        }
    });
}

// ==========================================
// 📝 4. LÓGICA DEL REGISTRO
// ==========================================
function initRegisterForm() {
    const form = document.getElementById('registerRealForm'); // Solo existe en register.astro
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors(form);

        const username = document.getElementById('regUser').value;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPass').value;
        const submitBtn = form.querySelector('button[type="submit"]');

        console.log("🚀 Intentando crear cuenta para:", username);

        // Validaciones básicas antes de enviar a Strapi
        if (!username) {
            showError('regUser', "El usuario es obligatorio");
            return;
        }
        if (!validateEmail(email)) {
            showError('regEmail', form.dataset.errorEmail || "Formato de correo no válido");
            return;
        }
        if (password.length < 6) {
            showError('regPass', "Mínimo 6 caracteres");
            return;
        }

        const originalText = submitBtn.innerText;
        submitBtn.innerText = "REGISTRANDO...";
        submitBtn.disabled = true;

        try {
            // Solicitud de registro a la API de Strapi
            const res = await fetch(`${STRAPI_URL}/api/auth/local/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: username,
                    email: email,
                    password: password
                })
            });

            const data = await res.json();

            // Si devuelve JWT, la cuenta se creó y ya estamos logueados
            if (data.jwt) {
                console.log("✅ Cuenta creada con éxito en Strapi");
                localStorage.setItem('gameVaultToken', data.jwt);
                localStorage.setItem('gameVaultUser', JSON.stringify(data.user));
                window.location.href = '/';
            } else {
                // Si Strapi devuelve un error (ej. email duplicado)
                const errorMsg = data.error?.message || "Error al crear la cuenta";
                console.warn("🚫 Strapi rechazó el registro:", errorMsg);

                if (errorMsg.includes('taken')) {
                    showError('regEmail', "Ese usuario o email ya existe");
                } else {
                    showError('regEmail', errorMsg);
                }

                submitBtn.innerText = originalText;
                submitBtn.disabled = false;
            }
        } catch (err) {
            console.error("❌ Error de red:", err);
            showError('regEmail', "Fallo de conexión");
            submitBtn.innerText = originalText;
            submitBtn.disabled = false;
        }
    });
}

// ==========================================
// 🛡️ 5. GUARDIA DE NAVEGACIÓN (NavGuard)
// ==========================================
// Evita que usuarios sin cuenta accedan a zonas restringidas como la Comunidad
function initNavGuard() {
    // Buscamos cualquier enlace que apunte a la página de la comunidad
    const navLinks = document.querySelectorAll('a[href="/comunidad"], a[href="comunidad"]');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const token = localStorage.getItem('gameVaultToken');
            const isLogged = token && token !== "null" && token !== "undefined";

            // Si no está logueado, cortamos el clic y lo mandamos al login
            if (!isLogged) {
                e.preventDefault();
                alert("⚠️ Acceso denegado: Debes iniciar sesión en la Vault para entrar al Nexus de la Comunidad.");
                window.location.href = "/login";
            }
        });
    });
}

// ==========================================
// 🚀 6. INICIALIZACIÓN GENERAL
// ==========================================
// Cuando la página carga, arranca todas las funciones
document.addEventListener('DOMContentLoaded', () => {
    updateNavbarAuth();
    initLoginForm();
    initRegisterForm();
    initNavGuard();
});