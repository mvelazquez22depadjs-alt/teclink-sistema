const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');
const fs = require('fs');

const dbDir = path.join(__dirname, 'database');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
const dbPath = path.join(dbDir, 'teclink.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    // Tablas base
    db.run(`CREATE TABLE IF NOT EXISTS usuarios (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT, email TEXT UNIQUE, password TEXT, rol TEXT, matricula TEXT, carrera TEXT)`);
    db.run(`CREATE TABLE IF NOT EXISTS categorias (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT, icono TEXT, orden INTEGER)`);
    db.run(`CREATE TABLE IF NOT EXISTS enlaces (id INTEGER PRIMARY KEY AUTOINCREMENT, titulo TEXT, url TEXT, descripcion TEXT, categoria_id INTEGER, destacado INTEGER)`);
    db.run(`CREATE TABLE IF NOT EXISTS avisos (id INTEGER PRIMARY KEY AUTOINCREMENT, titulo TEXT, contenido TEXT, tipo TEXT, fecha_publicacion DATETIME DEFAULT CURRENT_TIMESTAMP, activo INTEGER DEFAULT 1)`);

    // Tabla de Expedientes
    db.run(`CREATE TABLE IF NOT EXISTS expedientes (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        alumno_id INTEGER, 
        tipo_tramite TEXT, 
        empresa TEXT, 
        asesor_interno TEXT,
        asesor_externo TEXT,
        estatus TEXT DEFAULT 'Registrado',
        observaciones TEXT,
        fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(alumno_id) REFERENCES usuarios(id)
    )`);

    // Tabla de Documentos
    db.run(`CREATE TABLE IF NOT EXISTS documentos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        expediente_id INTEGER,
        nombre_archivo TEXT,
        ruta_archivo TEXT,
        fecha_subida DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(expediente_id) REFERENCES expedientes(id)
    )`);

    // Bitácora de Auditoría
    db.run(`CREATE TABLE IF NOT EXISTS bitacora (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER,
        accion TEXT,
        fecha DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Crear Admin por defecto
    db.get(`SELECT id FROM usuarios WHERE email = ?`, ['admin@itq.edu.mx'], (err, row) => {
        if (!row) {
            const hash = bcrypt.hashSync('ITQ_Admin_2026*', 10);
            db.run(`INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)`, ['Admin Vinculación', 'admin@itq.edu.mx', hash, 'admin']);
        }
    });

    // Categorías y Enlaces iniciales
    db.get(`SELECT COUNT(*) as c FROM categorias`, (err, row) => {
        if (row && row.c === 0) {
            const cats = [
                ['Servicio Social', '🤝', 1],
                ['Residencias Profesionales', '🎓', 2],
                ['Documentos y Formatos', '📄', 3],
                ['Plataformas Institucionales', '🌐', 4]
            ];
            cats.forEach(c => db.run(`INSERT INTO categorias (nombre, icono, orden) VALUES (?, ?, ?)`, c));

            const enlaces = [
                ['Reglamento de Servicio Social', 'https://queretaro.tecnm.mx/', 'Reglamento oficial vigente', 1, 1],
                ['Solicitud de Servicio Social', 'https://queretaro.tecnm.mx/', 'Formato oficial', 1, 0],
                ['Reglamento de Residencias', 'https://queretaro.tecnm.mx/', 'Lineamientos de residencias', 2, 1],
                ['Formato de Anteproyecto', 'https://queretaro.tecnm.mx/', 'Documento requerido', 2, 0],
                ['SII - Sistema Integral', 'https://sii.itq.edu.mx/', 'Consulta de calificaciones', 4, 0],
                ['Correo Institucional', 'https://outlook.office.com/', 'Correo @queretaro.tecnm.mx', 4, 0]
            ];
            enlaces.forEach(e => db.run(`INSERT INTO enlaces (titulo, url, descripcion, categoria_id, destacado) VALUES (?, ?, ?, ?, ?)`, e));
        }
    });

    // Avisos iniciales
    db.get(`SELECT COUNT(*) as c FROM avisos`, (err, row) => {
        if (row && row.c === 0) {
            const avisos = [
                ['Convocatoria Servicio Social 2026', 'Fecha límite: 15 de Diciembre.', 'urgente'],
                ['Entrega de Reportes', 'Sube tu reporte antes del día 25.', 'info']
            ];
            avisos.forEach(a => db.run(`INSERT INTO avisos (titulo, contenido, tipo) VALUES (?, ?, ?)`, a));
        }
    });
});

module.exports = db;