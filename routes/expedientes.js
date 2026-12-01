const express = require('express');
const db = require('../database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

const uploadsDir = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') cb(null, true);
        else cb(new Error('Solo se permiten archivos PDF'));
    }
});

// --- RUTAS ALUMNO ---

router.get('/mio', (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'No autenticado' });
    db.get(`SELECT * FROM expedientes WHERE alumno_id = ? ORDER BY id DESC LIMIT 1`, [req.session.user.id], (err, row) => {
        if (err) return res.status(500).json({ error: 'Error DB' });
        if (!row) return res.json(null);

        db.all(`SELECT * FROM documentos WHERE expediente_id = ?`, [row.id], (err2, docs) => {
            row.documentos = docs || [];
            res.json(row);
        });
    });
});

router.post('/', (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'No autenticado' });
    const { tipo_tramite, empresa, asesor_interno, asesor_externo } = req.body;
    db.run(`INSERT INTO expedientes (alumno_id, tipo_tramite, empresa, asesor_interno, asesor_externo) VALUES (?, ?, ?, ?, ?)`,
        [req.session.user.id, tipo_tramite, empresa, asesor_interno, asesor_externo],
        function (err) {
            if (err) return res.status(500).json({ error: 'Error al crear' });
            res.json({ success: true, id: this.lastID });
        }
    );
});

router.post('/subir-documento', upload.single('documento'), (req, res) => {
    if (!req.session.user || !req.file) return res.status(400).json({ error: 'Error al subir' });
    db.get(`SELECT id FROM expedientes WHERE alumno_id = ? ORDER BY id DESC LIMIT 1`, [req.session.user.id], (err, exp) => {
        if (err || !exp) return res.status(400).json({ error: 'No hay expediente' });
        const ruta = '/uploads/' + req.file.filename;
        db.run(`INSERT INTO documentos (expediente_id, nombre_archivo, ruta_archivo) VALUES (?, ?, ?)`,
            [exp.id, req.file.originalname, ruta],
            function (err2) {
                if (err2) return res.status(500).json({ error: 'Error DB' });
                res.json({ success: true });
            }
        );
    });
});

// NUEVA: Eliminar documento (para que el alumno corrija)
router.delete('/documento/:id', (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'No autenticado' });

    db.get(`SELECT d.*, e.alumno_id FROM documentos d JOIN expedientes e ON d.expediente_id = e.id WHERE d.id = ?`, [req.params.id], (err, doc) => {
        if (err || !doc) return res.status(404).json({ error: 'Documento no encontrado' });
        if (doc.alumno_id !== req.session.user.id) return res.status(403).json({ error: 'No autorizado' });

        const filePath = path.join(__dirname, '../public', doc.ruta_archivo);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

        db.run(`DELETE FROM documentos WHERE id = ?`, [req.params.id], (err2) => {
            if (err2) return res.status(500).json({ error: 'Error al borrar en DB' });
            res.json({ success: true });
        });
    });
});

// --- RUTAS ADMIN ---

router.get('/admin/todos', (req, res) => {
    if (!req.session.user || req.session.user.rol !== 'admin') return res.status(403).json({ error: 'No autorizado' });
    db.all(`
        SELECT e.*, u.nombre as alumno_nombre, u.matricula 
        FROM expedientes e
        JOIN usuarios u ON e.alumno_id = u.id
        ORDER BY e.fecha_creacion DESC
    `, [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Error' });
        if (rows.length === 0) return res.json([]);

        let count = 0;
        rows.forEach(exp => {
            db.all(`SELECT * FROM documentos WHERE expediente_id = ?`, [exp.id], (err2, docs) => {
                exp.documentos = docs || [];
                count++;
                if (count === rows.length) res.json(rows);
            });
        });
    });
});

// ACTUALIZADO: Guardar estatus y observaciones
router.put('/admin/:id/estatus', (req, res) => {
    if (!req.session.user || req.session.user.rol !== 'admin') return res.status(403).json({ error: 'No autorizado' });

    const { estatus, observaciones } = req.body;

    db.run(`UPDATE expedientes SET estatus = ?, observaciones = ? WHERE id = ?`,
        [estatus, observaciones, req.params.id],
        function (err) {
            if (err) return res.status(500).json({ error: 'Error al actualizar' });

            // Registrar en bitácora
            db.run(`INSERT INTO bitacora (usuario_id, accion) VALUES (?, ?)`,
                [req.session.user.id, `Admin cambió estatus del expediente #${req.params.id} a: ${estatus}`]);

            res.json({ success: true });
        }
    );
});

module.exports = router;