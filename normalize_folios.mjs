import Database from 'better-sqlite3';
import { join } from 'path';

const db = new Database('erp-dz.db');

console.log('--- FOLIO NORMALIZATION ---');
try {
  // Update 912 codes
  db.prepare("UPDATE employees SET folio = '912TC' WHERE folio IN ('912-TC', '912 TC', '912')").run();
  db.prepare("UPDATE employees SET folio = '912TP' WHERE folio IN ('912-TP', '912 TP')").run();
  
  const counts = db.prepare('SELECT folio, count(*) as c FROM employees GROUP BY folio').all();
  console.log('Employee distribution across Folios:', counts);
} catch (err) {
  console.error(err);
} finally {
  db.close();
}
