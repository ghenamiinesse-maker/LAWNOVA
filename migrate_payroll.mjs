import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function run() {
  const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
  const cols = [
    { name: 'sb', type: 'REAL DEFAULT 0' },
    { name: 'iep', type: 'REAL DEFAULT 0' },
    { name: 'points_echelon', type: 'INTEGER DEFAULT 0' },
    { name: 'taxable', type: 'REAL DEFAULT 0' },
    { name: 'mutuelle', type: 'REAL DEFAULT 0' },
    { name: 'absence_days', type: 'INTEGER DEFAULT 0' },
    { name: 'ir', type: 'REAL DEFAULT 0' },
    { name: 'indemnities_json', type: 'TEXT DEFAULT "{}"' }
  ];

  for (const c of cols) {
    try {
      await db.exec(`ALTER TABLE payroll ADD COLUMN ${c.name} ${c.type}`);
      console.log(`Added column ${c.name}`);
    } catch (e) {
      if (!e.message.includes('duplicate column')) {
        console.error(`Error adding ${c.name}:`, e.message);
      } else {
        console.log(`Column ${c.name} already exists.`);
      }
    }
  }
  
  // Create table if it entirely didn't exist just in case (server.ts does it but let's be sure)
  console.log("Migration complete.");
  await db.close();
}

run();
