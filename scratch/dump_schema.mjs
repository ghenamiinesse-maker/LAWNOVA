import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function dumpSchema() {
  const db = await open({
    filename: 'erp-dz.db',
    driver: sqlite3.Database
  });

  const tables = await db.all("SELECT name FROM sqlite_master WHERE type='table'");
  console.log("All Tables:", tables.map(t => t.name).join(', '));

  const targetTables = ['avis_virement', 'payroll', 'employees', 'journal_tresorerie', 'company_settings', 'settings'];
  
  for (const table of targetTables) {
    const exists = tables.find(t => t.name === table);
    if (!exists) {
      console.log(`--- Table: ${table} (DOES NOT EXIST) ---`);
      continue;
    }
    console.log(`--- Table: ${table} ---`);
    try {
      const info = await db.all(`PRAGMA table_info(${table})`);
      console.log(JSON.stringify(info, null, 2));
    } catch (e) {
      console.log(`Error reading table ${table}: ${e.message}`);
    }
  }
}

dumpSchema();
