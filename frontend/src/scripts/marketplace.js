// ==========================================
// 🛒 MARKETPLACE.JS
// Este script maneja toda la lógica de la tienda:
// carga de juegos, filtros, carrito y modales.
// ==========================================

const STRAPI_URL = "http://13.60.254.88:1337";

// --- VARIABLES GLOBALES DE ESTADO ---
// Aquí guardamos los datos mientras el usuario navega
let allGamesData = []; // Todos los juegos descargados de la base de datos
let cart = JSON.parse(localStorage.getItem('gameVaultCart')) || []; // Carrito guardado en memoria
let currentGameInModal = null; // El juego que se está viendo actualmente en el popup

// ==========================================
// 🌓 1. MODO CLARO / OSCURO
// ==========================================
function initThemeToggle() {
    const themeBtn = document.getElementById('themeToggleBtn');
    const sunIcon = document.getElementById('sunIcon');
    const moonIcon = document.getElementById('moonIcon');

    if (!themeBtn || !sunIcon || !moonIcon) return;

    // Comprobamos si el usuario ya había elegido el modo claro en una visita anterior
    const savedTheme = localStorage.getItem('gameVaultTheme');
    if (savedTheme === 'light') {
        document.body.classList.add('light-mode');
        sunIcon.classList.remove('hidden');
        moonIcon.classList.add('hidden');
    }

    // Al hacer clic, alternamos las clases y guardamos la preferencia
    themeBtn.addEventListener('click', () => {
        document.body.classList.toggle('light-mode');
        const isLight = document.body.classList.contains('light-mode');
        localStorage.setItem('gameVaultTheme', isLight ? 'light' : 'dark');

        // Cambiamos el icono visual
        if (isLight) {
            sunIcon.classList.remove('hidden');
            moonIcon.classList.add('hidden');
        } else {
            sunIcon.classList.add('hidden');
            moonIcon.classList.remove('hidden');
        }
    });
}

// ==========================================
// 📡 2. CONEXIÓN A BASE DE DATOS (STRAPI)
// ==========================================
async function fetchAndRenderGames() {
    console.log("🚀 Marketplace: Sincronizando con Strapi AWS...");
    const heroCard = document.getElementById('heroGameCard');

    try {
        // Pedimos TODOS los videojuegos a la API
        const response = await fetch(`${STRAPI_URL}/api/videjuegos?populate=*`);
        const json = await response.json();

        if (json.data && json.data.length > 0) {
            allGamesData = json.data; // Guardamos los datos en la variable global

            // Buscamos si hay algún juego marcado como "Juego del Día" para el banner principal
            const featuredGame = allGamesData.find(g => g.gameOfTheDay === true) || allGamesData[0];
            if (featuredGame && heroCard) {
                setupHeroClick(heroCard, featuredGame);
            }

            // Dibujamos todos los juegos en la pantalla
            renderGames(allGamesData);
        }
    } catch (e) {
        console.error("❌ Error en la carga:", e);
    }
}

// ==========================================
// 🎮 3. RENDERIZADO DE LA TIENDA (GRILLA)
// ==========================================
function renderGames(gamesList) {
    const grid = document.getElementById('gamesGrid');
    if (!grid) return;
    grid.innerHTML = ''; // Limpiamos la grilla antes de dibujar

    // Si los filtros no devuelven ningún juego
    if (gamesList.length === 0) {
        grid.innerHTML = `<div class="col-span-full text-center text-theme-textMuted py-10">No matches found.</div>`;
        return;
    }

    // Recorremos la lista de juegos y creamos una tarjeta para cada uno
    gamesList.forEach(g => {
        // Preparamos las imágenes (o ponemos una de relleno si fallan)
        const mainImg = g.image?.url ? `${STRAPI_URL}${g.image.url}` : "https://via.placeholder.com/800x450";
        const shots = g.screenshots?.map(s => `${STRAPI_URL}${s.url}`) || [];
        const platformList = g.platforms ? g.platforms.split(',').map(p => p.trim()) : [];

        // Empaquetamos los datos limpios
        const gameData = {
            id: g.id,
            titulo: g.title || "Untitled",
            genre: g.genre || "Adventure",
            descripcion: g.description || "",
            fullDescription: g.fullDescription || g.description || "",
            precio: g.price || "0.00",
            originalPrice: g.originalPrice || null,
            rating: g.rating || "5.0",
            imagen: mainImg,
            platforms: platformList,
            badges: g.badges || null,
            screenshots: JSON.stringify(shots),
            meta: JSON.stringify({ dev: g.developer || "N/A", date: g.releaseDate || "TBA", size: g.size || "N/A", players: g.players || "1 Player" }),
            requirements: JSON.stringify(g.requirements || {})
        };

        grid.appendChild(createCard(gameData));
    });
}

// Esta función genera el HTML interno de cada tarjeta de juego
function createCard(game) {
    const card = document.createElement('div');
    card.className = 'game-card group bg-[#12122a] rounded-2xl overflow-hidden cursor-pointer p-5 hover:border hover:border-violet-500 transition-all shadow-xl';

    // Configuración de la etiqueta (Badge) de colores
    const color = game.badges === 'Nuevo' ? 'bg-blue-600' : game.badges === 'Oferta' ? 'bg-amber-500' : 'bg-rose-600';
    const badgeHTML = game.badges ? `<div class="absolute top-3 left-3 z-10 ${color} text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-lg">${game.badges}</div>` : '';
    const platformBadges = game.platforms.map(p => `<span class="text-[9px] bg-black/60 text-white px-2 py-0.5 rounded border border-white/10 uppercase font-bold">${p}</span>`).join('');

    card.innerHTML = `
        <div class="relative h-44 -mx-5 -mt-5 mb-4 overflow-hidden bg-theme-base">
            ${badgeHTML}
            <img src="${game.imagen}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700">
            <div class="absolute bottom-2 left-2 flex gap-1 flex-wrap">${platformBadges}</div>
        </div>
        <div class="text-[10px] text-violet-400 font-bold mb-1 uppercase tracking-[2px]">${game.genre}</div>
        <h3 class="text-lg font-orbitron font-bold text-theme-text mb-2 leading-tight">${game.titulo}</h3>
        <div class="flex items-center justify-between mt-4">
            <div class="font-orbitron text-xl font-black text-[#06d6a0]">$${game.precio}</div>
            <div class="bg-slate-800/50 px-2 py-1 rounded text-amber-400 text-[10px] font-bold font-orbitron">★ ${game.rating}</div>
        </div>
    `;

    // Al hacer clic en la tarjeta, abrimos el modal con la info completa
    card.addEventListener('click', () => openProModal(game));
    return card;
}

// ==========================================
// 🔍 4. SISTEMA DE FILTROS Y BÚSQUEDA
// ==========================================
function initFilters() {
    const genreBtns = document.querySelectorAll('.filter-btn');
    const platformSelect = document.getElementById('platformFilter');
    const searchInput = document.querySelector('.search-expand');

    // Función auxiliar para quitar acentos y mayúsculas al buscar
    const cleanText = (text) => (text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    // El motor principal que filtra el array de juegos
    const applyFilters = () => {
        const activeBtn = document.querySelector('.filter-btn.active');
        const genreFilter = activeBtn ? cleanText(activeBtn.dataset.filter) : 'all';
        const platformFilter = platformSelect ? cleanText(platformSelect.value) : 'all';
        const searchTerm = searchInput ? cleanText(searchInput.value) : "";

        // Filtramos la lista global comprobando las 3 condiciones
        const filtered = allGamesData.filter(game => {
            const matchesGenre = genreFilter === 'all' || cleanText(game.genre).includes(genreFilter);
            const matchesPlatform = platformFilter === 'all' || cleanText(game.platforms).includes(platformFilter);
            const matchesSearch = cleanText(game.title).includes(searchTerm) || cleanText(game.genre).includes(searchTerm);
            return matchesGenre && matchesPlatform && matchesSearch;
        });
        renderGames(filtered); // Redibujamos solo los que pasan el filtro
    };

    // Eventos para los botones de Género
    genreBtns.forEach(btn => btn.addEventListener('click', () => {
        genreBtns.forEach(b => {
            b.classList.remove('active', 'bg-violet-600', 'text-white', 'border-transparent');
            b.classList.add('bg-theme-surface', 'border-theme-border', 'text-theme-textMuted');
        });
        btn.classList.add('active', 'bg-violet-600', 'text-white', 'border-transparent');
        btn.classList.remove('bg-theme-surface', 'border-theme-border', 'text-theme-textMuted');
        applyFilters();
    }));

    // Eventos para el selector y la barra de búsqueda
    if (platformSelect) platformSelect.addEventListener('change', applyFilters);
    if (searchInput) searchInput.addEventListener('input', applyFilters);
}

// ==========================================
// 🪟 5. MODAL (POPUP DEL JUEGO)
// ==========================================
function openProModal(game) {
    currentGameInModal = game; // Guardamos qué juego estamos viendo por si le da a "Comprar"
    const modal = document.getElementById('gameModal');
    if (!modal) return;

    // Parseamos los JSON de vuelta a objetos
    const labels = window.strapiLabels || {};
    const shots = typeof game.screenshots === 'string' ? JSON.parse(game.screenshots) : game.screenshots;
    const meta = typeof game.meta === 'string' ? JSON.parse(game.meta) : game.meta;
    const reqs = typeof game.requirements === 'string' ? JSON.parse(game.requirements) : game.requirements;

    // Rellenamos los textos básicos
    document.getElementById('modalTitle').innerText = game.titulo;
    document.getElementById('modalDescription').innerText = game.fullDescription;
    document.getElementById('modalImage').src = game.imagen;
    document.getElementById('modalPrice').innerText = `$${game.precio}`;

    // Lógica para mostrar/ocultar el precio original tachado (si hay oferta)
    const oldPriceEl = document.getElementById('modalOriginalPrice');
    if (game.originalPrice && oldPriceEl) {
        oldPriceEl.innerText = `$${game.originalPrice}`;
        oldPriceEl.classList.remove('hidden');
    } else if (oldPriceEl) oldPriceEl.classList.add('hidden');

    // Inyectamos Metadatos (Desarrollador, Fecha...)
    const modalMeta = document.getElementById('modalMeta');
    if (modalMeta) {
        modalMeta.innerHTML = `
            <div class="flex flex-col"><span class="text-slate-500 font-bold uppercase">${labels.dev || 'DEV'}</span><span class="text-white font-semibold">${meta.dev}</span></div>
            <div class="flex flex-col"><span class="text-slate-500 font-bold uppercase">${labels.date || 'DATE'}</span><span class="text-white font-semibold">${meta.date}</span></div>
            <div class="flex flex-col"><span class="text-slate-500 font-bold uppercase">Rating</span><span class="text-amber-400 font-semibold">★ ${game.rating}/5</span></div>
            <div class="flex flex-col"><span class="text-slate-500 font-bold uppercase">${labels.players || 'PLAYERS'}</span><span class="text-white font-semibold">${meta.players}</span></div>
            <div class="flex flex-col"><span class="text-slate-500 font-bold uppercase">${labels.size || 'SIZE'}</span><span class="text-white font-semibold">${meta.size}</span></div>
        `;
    }

    // Inyectamos Requisitos del Sistema
    const reqGrid = document.getElementById('modalRequirements');
    if (reqGrid) {
        reqGrid.innerHTML = `
            <div class="space-y-4">
                <h4 class="text-violet-400 text-[11px] font-bold uppercase tracking-[2px] mb-2">${labels.min || 'Minimum'}</h4>
                <div class="space-y-2 text-sm">
                    <div class="grid grid-cols-[80px_1fr]"><span class="text-slate-500 font-bold">${labels.os}:</span><span class="text-slate-300">${reqs.minimum?.os || 'N/A'}</span></div>
                    <div class="grid grid-cols-[80px_1fr]"><span class="text-slate-500 font-bold">${labels.cpu}:</span><span class="text-slate-300">${reqs.minimum?.processor || 'N/A'}</span></div>
                    <div class="grid grid-cols-[80px_1fr]"><span class="text-slate-500 font-bold">${labels.ram}:</span><span class="text-slate-300">${reqs.minimum?.memory || 'N/A'}</span></div>
                    <div class="grid grid-cols-[80px_1fr]"><span class="text-slate-500 font-bold">${labels.gpu}:</span><span class="text-slate-300">${reqs.minimum?.graphics || 'N/A'}</span></div>
                </div>
            </div>
            <div class="space-y-4">
                <h4 class="text-[#06d6a0] text-[11px] font-bold uppercase tracking-[2px] mb-2">${labels.rec || 'Recommended'}</h4>
                <div class="space-y-2 text-sm">
                    <div class="grid grid-cols-[80px_1fr]"><span class="text-slate-500 font-bold">${labels.os}:</span><span class="text-slate-300">${reqs.recommended?.os || 'N/A'}</span></div>
                    <div class="grid grid-cols-[80px_1fr]"><span class="text-slate-500 font-bold">${labels.cpu}:</span><span class="text-slate-300">${reqs.recommended?.processor || 'N/A'}</span></div>
                    <div class="grid grid-cols-[80px_1fr]"><span class="text-slate-500 font-bold">${labels.ram}:</span><span class="text-slate-300">${reqs.recommended?.memory || 'N/A'}</span></div>
                    <div class="grid grid-cols-[80px_1fr]"><span class="text-slate-500 font-bold">${labels.gpu}:</span><span class="text-slate-300">${reqs.recommended?.graphics || 'N/A'}</span></div>
                </div>
            </div>
        `;
    }

    // Inyectamos Capturas de Pantalla
    const screenGrid = document.getElementById('modalScreenshots');
    if (screenGrid) screenGrid.innerHTML = shots.map(src => `<div class="rounded-xl overflow-hidden aspect-video bg-slate-800"><img src="${src}" class="w-full h-full object-cover"></div>`).join('');

    // Mostramos el modal y bloqueamos el scroll del fondo
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
}

// ==========================================
// 🛒 6. SISTEMA DE CARRITO (CART)
// ==========================================
// Dibuja el carrito basado en el Array global
function updateCartUI() {
    const badge = document.getElementById('cartCount');
    const container = document.getElementById('cartItemsContainer');
    const totalEl = document.getElementById('cartTotalPrice');

    // 1. Burbuja roja con el número de items
    if (badge) {
        badge.innerText = cart.length;
        if (cart.length > 0) {
            badge.classList.remove('hidden');
            badge.classList.add('cart-pop'); // Animación
            setTimeout(() => badge.classList.remove('cart-pop'), 300);
        } else {
            badge.classList.add('hidden');
        }
    }

    // 2. Lista de productos dentro del cajón del carrito
    if (container) {
        container.innerHTML = '';
        let total = 0;

        cart.forEach((item, index) => {
            total += parseFloat(item.precio);
            container.innerHTML += `
                <div class="flex gap-4 bg-[#12122a] p-3 rounded-xl border border-slate-800 relative group mb-2">
                    <img src="${item.imagen}" class="w-16 h-16 object-cover rounded-lg">
                    <div class="flex-1">
                        <h4 class="font-bold text-white text-sm line-clamp-1">${item.titulo}</h4>
                        <div class="font-orbitron text-emerald-400 font-bold">$${item.precio}</div>
                    </div>
                    <button onclick="removeFromCart(${index})" class="absolute top-2 right-2 text-slate-500 hover:text-rose-500">✕</button>
                </div>`;
        });
        if (totalEl) totalEl.innerText = `$${total.toFixed(2)}`;
    }
}

// Añade el juego al carrito (Solo si está logueado)
function addToCart() {
    const token = localStorage.getItem('gameVaultToken');

    // 🛡️ EL GUARDIA: Si no hay token, bloqueamos la compra
    if (!token || token === "null" || token === "undefined") {
        alert("⚠️ Acceso denegado: Debes iniciar sesión en la Vault para añadir productos al carrito.");
        document.body.style.overflow = 'auto'; // Liberamos scroll
        window.location.href = "/login";
        return;
    }

    if (!currentGameInModal) return;

    cart.push(currentGameInModal);
    localStorage.setItem('gameVaultCart', JSON.stringify(cart)); // Guardar en memoria local
    updateCartUI(); // Redibujar

    // Feedback visual en el botón
    const btn = document.getElementById('addToCartBtn');
    if (btn) {
        const originalContent = btn.innerHTML;
        btn.innerHTML = `<span class="uppercase font-bold">✅ ¡Añadido!</span>`;
        btn.classList.add('bg-emerald-600');
        setTimeout(() => {
            btn.innerHTML = originalContent;
            btn.classList.remove('bg-emerald-600');
        }, 2000);
    }
}

// Elimina un producto específico del carrito
function removeFromCart(index) {
    cart.splice(index, 1);
    localStorage.setItem('gameVaultCart', JSON.stringify(cart));
    updateCartUI();
}

// Abre y cierra la barra lateral del carrito
function toggleCart(show) {
    const drawer = document.getElementById('cartDrawer');
    const overlay = document.getElementById('cartOverlay');
    if (!drawer || !overlay) return;

    if (show) {
        overlay.classList.remove('hidden');
        drawer.classList.remove('translate-x-full');
    } else {
        overlay.classList.add('hidden');
        drawer.classList.add('translate-x-full');
    }
}

// ==========================================
// 👑 7. CONFIGURACIÓN DEL HERO (Juego Destacado)
// ==========================================
// Prepara la tarjeta grande del inicio para que abra el Modal
function setupHeroClick(heroCard, g) {
    const mainImg = g.image?.url ? `${STRAPI_URL}${g.image.url}` : "https://via.placeholder.com/800x450";
    heroCard.onclick = () => openProModal({
        titulo: g.title, genre: g.genre, fullDescription: g.fullDescription || g.description,
        precio: g.price, originalPrice: g.originalPrice, rating: g.rating, imagen: mainImg,
        platforms: g.platforms.split(','), screenshots: JSON.stringify(g.screenshots?.map(s => `${STRAPI_URL}${s.url}`) || []),
        meta: JSON.stringify({ dev: g.developer, date: g.releaseDate, size: g.size, players: g.players }),
        requirements: JSON.stringify(g.requirements || {})
    });
}

// ==========================================
// 🚀 8. INICIALIZACIÓN GENERAL (Arranque)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    fetchAndRenderGames();
    initFilters();
    updateCartUI();

    // Asignación de botones del Carrito
    document.getElementById('navCartBtn')?.addEventListener('click', () => toggleCart(true));
    document.getElementById('closeCartBtn')?.addEventListener('click', () => toggleCart(false));
    document.getElementById('cartOverlay')?.addEventListener('click', () => toggleCart(false));
    document.getElementById('addToCartBtn')?.addEventListener('click', addToCart);

    // Asignación de cierre del Modal
    const modalElement = document.getElementById('gameModal');
    const closeBtn = document.getElementById('closeModal');

    // Botón X del modal
    if (closeBtn && modalElement) {
        closeBtn.onclick = () => {
            modalElement.classList.add('hidden');
            modalElement.classList.remove('flex');
            document.body.style.overflow = 'auto'; // LIBERA SCROLL
        };
    }

    // Clic fuera de la ventana del modal
    modalElement?.addEventListener('click', (e) => {
        if (e.target === modalElement) {
            modalElement.classList.add('hidden');
            modalElement.classList.remove('flex');
            document.body.style.overflow = 'auto'; // LIBERA SCROLL
        }
    });
});

// Exponemos la función a la ventana global para que el HTML (el botón X del carrito) pueda llamarla
window.removeFromCart = removeFromCart;