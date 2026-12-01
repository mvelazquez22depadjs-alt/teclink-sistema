const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Crear carpeta database si no existe
const dbDir = path.join(__dirname, 'database');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuración de Sesión
app.use(session({
    store: new SQLiteStore({ db: 'sessions.db', dir: dbDir }),
    secret: 'teclink-secret-2026',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 2, httpOnly: true, sameSite: 'lax' }
}));

// Rutas de la API (Backend)
app.use('/api/auth', require('./routes/auth'));
app.use('/api/enlaces', require('./routes/enlaces'));
app.use('/api/avisos', require('./routes/avisos'));
app.use('/api/alumnos', require('./routes/alumnos'));
app.use('/api/expedientes', require('./routes/expedientes'));

// Middleware para proteger rutas
function requireAuth(req, res, next) {
    if (!req.session.user) return res.redirect('/login.html');
    next();
}

// Rutas protegidas (HTML)
app.get('/admin', requireAuth, (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/admin.html', requireAuth, (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/alumno', requireAuth, (req, res) => res.sendFile(path.join(__dirname, 'public', 'alumno.html')));
app.get('/alumno.html', requireAuth, (req, res) => res.sendFile(path.join(__dirname, 'public', 'alumno.html')));

// Archivos estáticos (CSS, JS del front)
app.use(express.static(path.join(__dirname, 'public')));

// Rutas públicas
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, 'public', 'login.html')));

// Manejo de errores
app.use((err, req, res, next) => {
    console.error('❌ Error:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
});

// ENCENDER EL SERVIDOR
app.listen(PORT, () => {
    console.log(`\n🚀 Servidor listo en http://localhost:${PORT}`);
    console.log(`👉 Login: http://localhost:${PORT}/login.html\n`);
});