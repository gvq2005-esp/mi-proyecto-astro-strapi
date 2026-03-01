// ==========================================
// 💬 CHAT.JS (Comunidad)
// Este script maneja la lógica de la sala de chat:
// protege la ruta, carga el historial desde Strapi,
// y envía nuevos mensajes en tiempo real.
// ==========================================

const STRAPI_URL = "http://13.60.254.88:1337";

// ==========================================
// 🛡️ 1. GUARDIA DE SEGURIDAD (Arranque)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // Leemos los credenciales guardados en el navegador
    const token = localStorage.getItem('gameVaultToken');
    const userDataStr = localStorage.getItem('gameVaultUser');

    // Si falta alguno de los dos, el usuario no está logueado
    if (!token || !userDataStr) {
        // Lo expulsamos inmediatamente a la pantalla de login
        window.location.href = '/login';
        return;
    }

    // Si está autorizado, extraemos sus datos (ej. username)
    const user = JSON.parse(userDataStr);

    // Arrancamos el motor del chat pasándole la "llave" y su identidad
    initChat(user, token);
});

// ==========================================
// ⚙️ 2. MOTOR PRINCIPAL DEL CHAT
// ==========================================
async function initChat(user, token) {
    // Referencias a los elementos del HTML
    const chatForm = document.getElementById('chatForm');
    const messageInput = document.getElementById('chatInput');
    const messagesArea = document.getElementById('chatMessagesArea');
    const userAvatar = document.getElementById('chatUserAvatar');
    const submitBtn = chatForm.querySelector('button[type="submit"]');

    // Personalizamos la burbuja de avatar con la inicial del usuario
    if (userAvatar && user.username) {
        userAvatar.innerText = user.username.charAt(0).toUpperCase();
    }

    // ------------------------------------------
    // 📥 A. DESCARGAR EL HISTORIAL DE MENSAJES
    // ------------------------------------------
    try {
        // Pedimos a Strapi los últimos 50 mensajes, ordenados del más viejo al más nuevo
        // Usamos el Token en la cabecera (Authorization) para demostrar que somos usuarios legales
        const res = await fetch(`${STRAPI_URL}/api/chat-messages?sort=createdAt:asc&pagination[limit]=50`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const json = await res.json();

        // Si la respuesta contiene datos, los pintamos en la pantalla
        if (json.data) {
            json.data.forEach(msg => {
                // Compatibilidad: Extraemos los datos (Strapi v4 usa .attributes, v5 va directo)
                const data = msg.attributes || msg;

                // Inyectamos el mensaje en el HTML
                renderMessage(data.user, data.text, data.createdAt);
            });
            // Hacemos scroll automático hasta el último mensaje
            messagesArea.scrollTop = messagesArea.scrollHeight;
        }
    } catch (error) {
        console.error("❌ Error al cargar historial:", error);
    }

    // ------------------------------------------
    // 📤 B. ENVIAR UN NUEVO MENSAJE
    // ------------------------------------------
    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault(); // Evita que la página recargue al darle al enter

        // Limpiamos los espacios en blanco alrededor del texto
        const textoMsg = messageInput.value.trim();
        if (!textoMsg) return; // Si está vacío, no hacemos nada

        // Feedback visual: Cambiamos el botón mientras se envía
        const originalBtnText = submitBtn.innerText;
        submitBtn.innerText = "...";
        submitBtn.disabled = true;

        try {
            // Hacemos la petición POST a Strapi para guardar el mensaje en la base de datos
            const res = await fetch(`${STRAPI_URL}/api/chat-messages`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    data: {
                        text: textoMsg,
                        user: user.username // Enviamos el nombre de usuario de localStorage
                    }
                })
            });

            const json = await res.json();

            // Si Strapi confirma que lo ha guardado correctamente...
            if (json.data) {
                // Lo pintamos instantáneamente en nuestra pantalla (sin tener que recargar todo)
                renderMessage(user.username, textoMsg, new Date().toISOString());

                // Limpiamos la barra de texto y bajamos el scroll
                messageInput.value = '';
                messagesArea.scrollTop = messagesArea.scrollHeight;
            } else {
                console.error("Error de Strapi al guardar:", json.error);
                alert("Error al enviar el mensaje.");
            }
        } catch (error) {
            console.error("❌ Error de red:", error);
        } finally {
            // Pase lo que pase, restauramos el botón a su estado normal
            submitBtn.innerText = originalBtnText;
            submitBtn.disabled = false;
            messageInput.focus(); // Devolvemos el cursor a la barra de texto
        }
    });

    // ==========================================
    // 🎨 3. RENDERIZADO VISUAL DEL MENSAJE
    // ==========================================
    // Esta función crea el HTML de un "globo" de chat y lo añade a la pantalla
    function renderMessage(autor, texto, fechaString) {
        // Formateamos la fecha rara del servidor para que se vea bonita (ej: "14:30")
        const fecha = new Date(fechaString);
        const hora = fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        // Evaluamos si el mensaje lo escribí yo o un tercero para cambiar los estilos
        const esMio = autor === user.username;

        // Estilos condicionales usando Tailwind CSS
        const alineacion = esMio ? 'items-end' : 'items-start'; // Mis mensajes a la derecha, el resto a la izquierda
        const colorBurbuja = esMio ? 'bg-violet-600 text-white' : 'bg-slate-800 border border-slate-700 text-slate-200';
        const bordeCurvo = esMio ? 'rounded-2xl rounded-tr-sm' : 'rounded-2xl rounded-tl-sm'; // "Pico" del globo de diálogo

        // Construimos el bloque HTML
        const msgHTML = `
            <div class="flex flex-col ${alineacion} animate-fade-in w-full">
                <div class="flex items-baseline gap-2 mb-1 px-1">
                    <span class="text-xs text-emerald-400 font-bold tracking-wider">${autor || 'Anónimo'}</span>
                    <span class="text-[9px] text-slate-500 font-bold">${hora}</span>
                </div>
                <div class="${colorBurbuja} text-sm px-4 py-2 ${bordeCurvo} max-w-[85%] md:max-w-[70%] shadow-lg break-words">
                    ${texto}
                </div>
            </div>
        `;

        // Añadimos el bloque al final de la zona de mensajes
        messagesArea.innerHTML += msgHTML;
    }
}