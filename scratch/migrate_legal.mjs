import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function migrate() {
  const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
  
  const columns = await db.all('PRAGMA table_info(legal_texts)');
  const columnNames = columns.map(c => c.name);

  const toAdd = [
    { name: 'module_id', type: 'TEXT' },
    { name: 'statut', type: 'TEXT DEFAULT "Sari"' },
    { name: 'impact_fields', type: 'TEXT' }
  ];

  for (const col of toAdd) {
    if (!columnNames.includes(col.name)) {
      console.log(`Adding column ${col.name}...`);
      await db.run(`ALTER TABLE legal_texts ADD COLUMN ${col.name} ${col.type}`);
    }
  }

  console.log('Migration completed.');
  await db.close();
}

migrate();
