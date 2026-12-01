const express = require('express');
const db = require('../database');
const router = express.Router();

router.get('/', (req, res) => {
    db.all(`SELECT e.*, c.nombre as categoria_nombre, c.icono as categoria_icono FROM enlaces e LEFT JOIN categorias c ON e.categoria_id = c.id ORDER BY c.orden, e.titulo`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Error al obtener enlaces' });
        res.json(rows);
    });
});

router.get('/categorias', (req, res) => {
    db.all(`SELECT * FROM categorias ORDER BY orden`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Error' });
        res.json(rows);
    });
});

module.exports = router;