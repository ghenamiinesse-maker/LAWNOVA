import Database from 'better-sqlite3';

const db = new Database('erp-dz.db');

console.log('--- REPAIR NAMES ---');
try {
  // If first_name is NULL, copy first_name_ar (or last_name_ar)
  db.prepare("UPDATE employees SET first_name = COALESCE(first_name_ar, 'Agent'), last_name = COALESCE(last_name_ar, 'Nom') WHERE first_name IS NULL OR last_name IS NULL").run();
  
  const count = db.prepare('SELECT count(*) as c FROM employees WHERE first_name IS NULL').get().c;
  console.log(`Remaining NULL names: ${count}`);
} catch (err) {
  console.error(err);
} finally {
  db.close();
}
