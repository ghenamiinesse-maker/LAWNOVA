import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function migrate() {
  const dbPath = 'c:/Users/PC/OneDrive/Desktop/Nouveau dossier/ERP-DZ/erp-dz.db';
  const db = await open({ filename: dbPath, driver: sqlite3.Database });
  try {
    await db.exec("ALTER TABLE employees ADD COLUMN indemnities_config TEXT DEFAULT '{}'");
    console.log('Migration OK: Column added.');
  } catch (e) {
    if (e.message.includes('duplicate column name')) {
      console.log('Migration SKIP: Column already exists.');
    } else {
      console.error('Migration ERROR:', e);
    }
  }
  db.close();
}
migrate();
