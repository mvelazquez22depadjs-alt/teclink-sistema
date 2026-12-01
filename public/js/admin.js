// ===== ESTADO GLOBAL =====
let usuarioActual = null;
let enlacesData = [];
let categoriasData = [];

// ===== INICIALIZACIÓN =====
document.addEventListener('DOMContentLoaded', async () => {
    await verificarSesion();
    await cargarCategorias();
    await cargarEnlaces();
    await cargarAvisos();
    configurarEventos();
});

// ===== VERIFICAR SESIÓN =====
async function verificarSesion() {
    try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) throw new Error('No autenticado');
        const data = await res.json();
        usuarioActual = data.user;
        document.getElementById('user-name').textContent = usuarioActual.nombre;
        document.getElementById('user-email').textContent = usuarioActual.email;
    } catch (error) {
        window.location.href = '/login';
    }
}

// ===== CONFIGURAR EVENTOS =====
function configurarEventos() {
    // Navegación por pestañas
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
            
            e.target.classList.add('active');
            const tabId = e.target.dataset.tab;
            document.getElementById(`tab-${tabId}`).classList.add('active');
            
            const titles = { enlaces: 'Gestión de Enlaces', avisos: 'Gestión de Avisos', categorias: 'Gestión de Categorías' };
            document.getElementById('tab-title').textContent = titles[tabId];
        });
    });

    // Cerrar sesión
    document.getElementById('btn-logout').addEventListener('click', async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/login';
    });

    // Cerrar modales
    document.querySelectorAll('.modal-close, .btn-secondary').forEach(btn => {
        if (btn.dataset.modal) {
            btn.addEventListener('click', () => {
                document.getElementById(btn.dataset.modal).classList.remove('active');
            });
        }
    });

    // Abrir modales
    document.getElementById('btn-nuevo-enlace').addEventListener('click', () => abrirModalEnlace());
    document.getElementById('btn-nuevo-aviso').addEventListener('click', () => abrirModalAviso());
    document.getElementById('btn-nueva-categoria').addEventListener('click', () => abrirModalCategoria());

    // Enviar formularios
    document.getElementById('form-enlace').addEventListener('submit', guardarEnlace);
    document.getElementById('form-aviso').addEventListener('submit', guardarAviso);
    document.getElementById('form-categoria').addEventListener('submit', guardarCategoria);

    // Buscador local de enlaces
    document.getElementById('search-enlaces').addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtrados = enlacesData.filter(en => 
            en.titulo.toLowerCase().includes(term) || 
            (en.descripcion && en.descripcion.toLowerCase().includes(term))
        );
        renderizarEnlaces(filtrados);
    });
}

// ===== CARGAR DATOS =====
async function cargarCategorias() {
    try {
        const res = await fetch('/api/enlaces/categorias');
        categoriasData = await res.json();
        
        // Llenar select del modal de enlaces
        const select = document.getElementById('enlace-categoria');
        select.innerHTML = '<option value="">Sin categoría</option>' + 
            categoriasData.map(cat => `<option value="${cat.id}">${cat.icono} ${cat.nombre}</option>`).join('');
            
        renderizarCategorias();
    } catch (error) {
        console.error('Error cargando categorías:', error);
    }
}

async function cargarEnlaces() {
    try {
        const res = await fetch('/api/enlaces');
        enlacesData = await res.json();
        renderizarEnlaces(enlacesData);
    } catch (error) {
        console.error('Error cargando enlaces:', error);
        document.getElementById('enlaces-list').innerHTML = '<div class="empty">Error al cargar</div>';
    }
}

async function cargarAvisos() {
    try {
        const res = await fetch('/api/avisos');
        const avisos = await res.json();
        const container = document.getElementById('avisos-list');
        
        if (avisos.length === 0) {
            container.innerHTML = '<div class="empty">No hay avisos registrados</div>';
            return;
        }
        
        container.innerHTML = avisos.map(av => `
            <div class="item-card">
                <div class="item-info">
                    <h4>${av.titulo} <span class="item-badge" style="background:${av.tipo === 'urgente' ? '#C62828' : '#1A2B5F'}">${av.tipo}</span></h4>
                    <p>${av.contenido}</p>
                </div>
                <div class="item-actions">
                    <button class="btn-delete" onclick="eliminarAviso(${av.id})">🗑️ Eliminar</button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error cargando avisos:', error);
    }
}

// ===== RENDERIZAR =====
function renderizarEnlaces(lista) {
    const container = document.getElementById('enlaces-list');
    if (lista.length === 0) {
        container.innerHTML = '<div class="empty">No hay enlaces registrados</div>';
        return;
    }
    
    container.innerHTML = lista.map(en => `
        <div class="item-card">
            <div class="item-info">
                <h4>${en.titulo} ${en.destacado ? '<span class="item-badge">⭐ Destacado</span>' : ''}</h4>
                <p><a href="${en.url}" target="_blank" style="color:#2E4A8B;">${en.url}</a></p>
                <small>${en.categoria_nombre || 'Sin categoría'}</small>
            </div>
            <div class="item-actions">
                <button class="btn-edit" onclick="editarEnlace(${en.id})">✏️ Editar</button>
                <button class="btn-delete" onclick="eliminarEnlace(${en.id})">🗑️ Eliminar</button>
            </div>
        </div>
    `).join('');
}

function renderizarCategorias() {
    const container = document.getElementById('categorias-list');
    if (categoriasData.length === 0) {
        container.innerHTML = '<div class="empty">No hay categorías</div>';
        return;
    }
    
    container.innerHTML = categoriasData.map(cat => `
        <div class="item-card">
            <div class="item-info">
                <h4>${cat.icono} ${cat.nombre}</h4>
                <small>Orden: ${cat.orden}</small>
            </div>
            <div class="item-actions">
                <button class="btn-delete" onclick="eliminarCategoria(${cat.id})">🗑️ Eliminar</button>
            </div>
        </div>
    `).join('');
}

// ===== MODALES =====
function abrirModalEnlace(enlace = null) {
    document.getElementById('modal-enlace-title').textContent = enlace ? 'Editar Enlace' : 'Nuevo Enlace';
    document.getElementById('enlace-id').value = enlace ? enlace.id : '';
    document.getElementById('enlace-titulo').value = enlace ? enlace.titulo : '';
    document.getElementById('enlace-url').value = enlace ? enlace.url : '';
    document.getElementById('enlace-descripcion').value = enlace ? enlace.descripcion : '';
    document.getElementById('enlace-categoria').value = enlace ? enlace.categoria_id : '';
    document.getElementById('enlace-destacado').checked = enlace ? enlace.destacado === 1 : false;
    
    document.getElementById('modal-enlace').classList.add('active');
}

function abrirModalAviso() {
    document.getElementById('form-aviso').reset();
    document.getElementById('modal-aviso').classList.add('active');
}

function abrirModalCategoria() {
    document.getElementById('form-categoria').reset();
    document.getElementById('modal-categoria').classList.add('active');
}

// ===== CRUD ENLACES =====
async function guardarEnlace(e) {
    e.preventDefault();
    const id = document.getElementById('enlace-id').value;
    const data = {
        titulo: document.getElementById('enlace-titulo').value,
        url: document.getElementById('enlace-url').value,
        descripcion: document.getElementById('enlace-descripcion').value,
        categoria_id: document.getElementById('enlace-categoria').value || null,
        destacado: document.getElementById('enlace-destacado').checked
    };

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/enlaces/${id}` : '/api/enlaces';

    try {
        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        if (res.ok) {
            document.getElementById('modal-enlace').classList.remove('active');
            cargarEnlaces();
        } else {
            alert('Error al guardar el enlace');
        }
    } catch (error) {
        alert('Error de conexión');
    }
}

async function editarEnlace(id) {
    const enlace = enlacesData.find(en => en.id === id);
    if (enlace) abrirModalEnlace(enlace);
}

async function eliminarEnlace(id) {
    if (!confirm('¿Estás seguro de eliminar este enlace?')) return;
    try {
        const res = await fetch(`/api/enlaces/${id}`, { method: 'DELETE' });
        if (res.ok) cargarEnlaces();
    } catch (error) {
        alert('Error al eliminar');
    }
}

// ===== CRUD AVISOS =====
async function guardarAviso(e) {
    e.preventDefault();
    const data = {
        titulo: document.getElementById('aviso-titulo').value,
        contenido: document.getElementById('aviso-contenido').value,
        tipo: document.getElementById('aviso-tipo').value
    };

    try {
        const res = await fetch('/api/avisos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (res.ok) {
            document.getElementById('modal-aviso').classList.remove('active');
            cargarAvisos();
        }
    } catch (error) {
        alert('Error al guardar aviso');
    }
}

async function eliminarAviso(id) {
    if (!confirm('¿Eliminar este aviso?')) return;
    try {
        const res = await fetch(`/api/avisos/${id}`, { method: 'DELETE' });
        if (res.ok) cargarAvisos();
    } catch (error) {
        alert('Error al eliminar');
    }
}

// ===== CRUD CATEGORÍAS =====
async function guardarCategoria(e) {
    e.preventDefault();
    const data = {
        nombre: document.getElementById('categoria-nombre').value,
        icono: document.getElementById('categoria-icono').value,
        orden: parseInt(document.getElementById('categoria-orden').value) || 0
    };

    try {
        const res = await fetch('/api/enlaces/categorias', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (res.ok) {
            document.getElementById('modal-categoria').classList.remove('active');
            cargarCategorias();
        }
    } catch (error) {
        alert('Error al guardar categoría');
    }
}

async function eliminarCategoria(id) {
    if (!confirm('¿Eliminar esta categoría? Los enlaces asociados quedarán sin categoría.')) return;
    try {
        const res = await fetch(`/api/enlaces/categorias/${id}`, { method: 'DELETE' });
        if (res.ok) {
            cargarCategorias();
            cargarEnlaces();
        }
    } catch (error) {
        alert('Error al eliminar');
    }
}