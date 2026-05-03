import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function getColumns() {
  const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
  const tables = ['employees', 'payroll', 'ordres_mission', 'absences'];
  
  for (const t of tables) {
    try {
      const info = await db.all(`PRAGMA table_info(${t})`);
      if (info.length > 0) {
        console.log(`\n--- TABLE: ${t} ---`);
        console.log(info.map(c => c.name).join(', '));
      } else {
        console.log(`\n--- TABLE: ${t} (Empty or Not Found) ---`);
      }
    } catch (e) {
      console.log(`Error checking table ${t}: ${e.message}`);
    }
  }
  await db.close();
}

getColumns();
