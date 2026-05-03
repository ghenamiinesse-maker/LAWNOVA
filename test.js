const sqlite3 = require('sqlite3');
const db = new sqlite3.Database('erp-dz.db');

db.all("SELECT is_active FROM employees LIMIT 1", (err) => {
  if (err) console.log('employees:', err.message); else console.log('employees: ok');
});
db.all("SELECT is_active FROM users LIMIT 1", (err) => {
  if (err) console.log('users:', err.message); else console.log('users: ok');
});
db.all("SELECT is_active FROM indemnities LIMIT 1", (err) => {
  if (err) console.log('indemnities:', err.message); else console.log('indemnities: ok');
});
