const express = require('express');
const db = require('../database');
const router = express.Router();

router.get('/', (req, res) => {
    db.all(`SELECT * FROM avisos WHERE activo = 1 ORDER BY fecha_publicacion DESC`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Error' });
        res.json(rows);
    });
});

router.post('/', (req, res) => {
    if (!req.session.user || req.session.user.rol !== 'admin') return res.status(403).json({ error: 'No autorizado' });
    const { titulo, contenido, tipo } = req.body;
    if (!titulo || !contenido) return res.status(400).json({ error: 'Faltan datos' });
    db.run(`INSERT INTO avisos (titulo, contenido, tipo) VALUES (?, ?, ?)`, [titulo, contenido, tipo || 'info'], function (err) {
        if (err) return res.status(500).json({ error: 'Error al crear' });
        res.json({ success: true, id: this.lastID });
    });
});

router.delete('/:id', (req, res) => {
    if (!req.session.user || req.session.user.rol !== 'admin') return res.status(403).json({ error: 'No autorizado' });
    db.run(`UPDATE avisos SET activo = 0 WHERE id = ?`, [req.params.id], function (err) {
        if (err) return res.status(500).json({ error: 'Error al eliminar' });
        res.json({ success: true });
    });
});

module.exports = router;