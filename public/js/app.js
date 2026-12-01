// ===== ESTADO GLOBAL =====
let enlacesActuales = [];
let categoriaActual = '';
let textoBusqueda = '';

// ===== INICIALIZACIÓN =====
document.addEventListener('DOMContentLoaded', () => {
    cargarAvisos();
    cargarCategorias();
    cargarEnlaces();

    // Eventos
    document.getElementById('buscador').addEventListener('input', (e) => {
        textoBusqueda = e.target.value;
        cargarEnlaces();
    });
});

// ===== CARGAR AVISOS =====
async function cargarAvisos() {
    try {
        const res = await fetch('/api/avisos');
        const avisos = await res.json();
        const container = document.getElementById('avisos-container');

        if (avisos.length === 0) {
            container.innerHTML = '<div class="empty">No hay avisos publicados</div>';
            return;
        }

        container.innerHTML = avisos.map(aviso => `
            <div class="aviso-card ${aviso.tipo}">
                <span class="aviso-tipo ${aviso.tipo}">${aviso.tipo}</span>
                <h4>${aviso.titulo}</h4>
                <p>${aviso.contenido}</p>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error al cargar avisos:', error);
        document.getElementById('avisos-container').innerHTML = 
            '<div class="empty">Error al cargar avisos</div>';
    }
}

// ===== CARGAR CATEGORÍAS =====
async function cargarCategorias() {
    try {
        const res = await fetch('/api/enlaces/categorias');
        const categorias = await res.json();
        const container = document.getElementById('filtros');

        const botones = categorias.map(cat => 
            `<button class="filtro" data-categoria="${cat.id}">${cat.icono} ${cat.nombre}</button>`
        ).join('');

        container.innerHTML = `
            <button class="filtro active" data-categoria="">Todos</button>
            ${botones}
        `;

        // Agregar eventos a los filtros
        container.querySelectorAll('.filtro').forEach(btn => {
            btn.addEventListener('click', () => {
                container.querySelectorAll('.filtro').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                categoriaActual = btn.dataset.categoria;
                cargarEnlaces();
            });
        });
    } catch (error) {
        console.error('Error al cargar categorías:', error);
    }
}

// ===== CARGAR ENLACES =====
async function cargarEnlaces() {
    const container = document.getElementById('enlaces-container');
    container.innerHTML = '<div class="loading">Cargando enlaces...</div>';

    try {
        const params = new URLSearchParams();
        if (categoriaActual) params.append('categoria', categoriaActual);
        if (textoBusqueda) params.append('buscar', textoBusqueda);

        const res = await fetch(`/api/enlaces?${params.toString()}`);
        const enlaces = await res.json();
        enlacesActuales = enlaces;

        if (enlaces.length === 0) {
            container.innerHTML = '<div class="empty">No se encontraron enlaces</div>';
            return;
        }

        container.innerHTML = enlaces.map(enlace => `
            <div class="enlace-card ${enlace.destacado ? 'destacado' : ''}">
                ${enlace.destacado ? '<span class="enlace-badge">⭐ Destacado</span>' : ''}
                <span class="enlace-categoria">${enlace.categoria_icono || '📁'} ${enlace.categoria_nombre || 'Sin categoría'}</span>
                <h4>${enlace.titulo}</h4>
                <p>${enlace.descripcion || 'Sin descripción'}</p>
                <a href="${enlace.url}" target="_blank" rel="noopener noreferrer" class="enlace-btn">
                    Abrir enlace →
                </a>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error al cargar enlaces:', error);
        container.innerHTML = '<div class="