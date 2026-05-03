const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('c:/Users/PC/OneDrive/Desktop/Nouveau dossier/ERP-DZ/erp-dz.db');

db.all("SELECT * FROM users WHERE full_name LIKE '%GHENAMI%'", (err, users) => {
    if (err) throw err;
    console.log('USERS:', JSON.stringify(users, null, 2));
    db.all("SELECT id, first_name, last_name, email_pro, email_perso, matricule FROM employees WHERE last_name LIKE '%GHENAMI%' OR first_name LIKE '%GHENAMI%'", (err, emps) => {
        if (err) throw err;
        console.log('EMPLOYEES:', JSON.stringify(emps, null, 2));
        db.close();
    });
});
