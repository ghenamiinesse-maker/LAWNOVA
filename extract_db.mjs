import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import fs from 'fs';

async function extract() {
  const db = await open({
    filename: 'erp-dz.db',
    driver: sqlite3.Database
  });

  const tablesRaw = await db.all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
  const tables = tablesRaw.map(t => t.name);

  const report = {};
  for (const table of tables) {
    const countRes = await db.get(`SELECT COUNT(*) as count FROM ${table}`);
    const columnsRes = await db.all(`PRAGMA table_info(${table})`);
    
    report[table] = {
      count: countRes.count,
      columns: columnsRes.map(c => c.name)
    };
  }
  
  fs.writeFileSync('audit_db.json', JSON.stringify(report, null, 2));
}
extract();
