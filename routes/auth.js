const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../database');
const router = express.Router();

router.post('/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email y contraseña obligatorios' });

    db.get(`SELECT * FROM usuarios WHERE email = ?`, [email], (err, user) => {
        if (err) return res.status(500).json({ error: 'Error en el servidor' });
        if (!user) return res.status(401).json({ error: 'El correo no existe' });

        const valida = bcrypt.compareSync(password, user.password);
        if (!valida) return res.status(401).json({ error: 'Contraseña incorrecta' });

        req.session.user = { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol };

        req.session.save((saveErr) => {
            if (saveErr) return res.status(500).json({ error: 'Error de sesión' });

            // Redirección según el rol
            let redirectUrl = '/alumno';
            if (user.rol === 'admin' || user.rol === 'vinculacion') redirectUrl = '/admin';

            return res.json({ success: true, user: req.session.user, redirect: redirectUrl });
        });
    });
});

router.post('/registro', (req, res) => {
    const { nombre, email, password, matricula, carrera } = req.body;
    if (!nombre || !email || !password) return res.status(400).json({ error: 'Faltan datos obligatorios' });

    const hash = bcrypt.hashSync(password, 10);
    db.run(`INSERT INTO usuarios (nombre, email, password, rol, matricula, carrera) VALUES (?, ?, ?, 'alumno', ?, ?)`,
        [nombre, email, hash, matricula, carrera],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE')) return res.status(409).json({ error: 'El correo ya está registrado' });
                return res.status(500).json({ error: 'Error al registrar' });
            }
            res.json({ success: true, mensaje: 'Registrado correctamente' });
        }
    );
});

router.post('/logout', (req, res) => {
    req.session.destroy(() => { res.clearCookie('connect.sid'); res.json({ success: true }); });
});

router.get('/me', (req, res) => {
    if (req.session.user) res.json({ user: req.session.user });
    else res.status(401).json({ error: 'No autenticado' });
});

module.exports = router;