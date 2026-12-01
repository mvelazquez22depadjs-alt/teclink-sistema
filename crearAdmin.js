const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const db = new sqlite3.Database('./database/teclink.db');

const hash = bcrypt.hashSync('ITQ_Admin_2026*', 10);

db.run(`DELETE FROM usuarios WHERE email = 'admin@itq.edu.mx'`, () => {
    db.run(`INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)`,
        ['Admin Vinculación', 'admin@itq.edu.mx', hash, 'admin'],
        function (err) {
            if (err) console.error('❌ Error:', err.message);
            else console.log('✅ ADMIN CREADO: admin@itq.edu.mx / ITQ_Admin_2026*');
            db.close();
        });
});