const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('erp-dz.db');

db.serialize(() => {
  db.run("DELETE FROM users WHERE employee_id IN (SELECT id FROM employees WHERE (first_name IS NULL OR first_name = '') AND (last_name IS NULL OR last_name = ''))", (err) => {
    if (err) console.error(err.message);
  });
  db.run("DELETE FROM employees WHERE (first_name IS NULL OR first_name = '') AND (last_name IS NULL OR last_name = '')", (err) => {
    if (err) console.error(err.message);
    db.get("SELECT COUNT(*) as count FROM employees", (err, row) => {
      console.log('Final Count:', row.count);
      db.close();
    });
  });
});
