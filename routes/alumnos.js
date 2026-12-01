const express = require('express');
const db = require('../database');
const router = express.Router();

// Listar alumnos y su expediente (solo admin)
router.get('/', (req, res) => {
    if (!req.session.user || req.session.user.rol !== 'admin') return res.status(403).json({ error: 'No autorizado' });

    db.all(`
        SELECT u.id, u.nombre, u.email, u.matricula, u.carrera, e.tipo_tramite, e.empresa, e.estatus 
        FROM usuarios u
        LEFT JOIN expedientes e ON u.id = e.alumno_id
        WHERE u.rol = 'alumno' 
        ORDER BY u.nombre
    `, [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Error al obtener alumnos' });
        res.json(rows);
    });
});

module.exports = router;