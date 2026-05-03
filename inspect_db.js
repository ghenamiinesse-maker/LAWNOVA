import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

(async () => {
  const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
  
  console.log('--- TABLES ---');
  const tables = await db.all("SELECT name FROM sqlite_master WHERE type='table'");
  console.log(tables.map(t => t.name).join(', '));

  console.log('\n--- EMPLOYEES SCHEMA ---');
  const eCols = await db.all("PRAGMA table_info(employees)");
  console.log(eCols.map(c => `${c.name} (${c.type})`).join(', '));

  console.log('\n--- PAYROLL SCHEMA ---');
  const pCols = await db.all("PRAGMA table_info(payroll)");
  console.log(pCols.map(c => `${c.name} (${c.type})`).join(', '));

  console.log('\n--- INDEMNITIES_CONFIG SCHEMA ---');
  try {
    const iCols = await db.all("PRAGMA table_info(indemnities_config)");
    console.log(iCols.map(c => `${c.name} (${c.type})`).join(', '));
  } catch (e) { console.log('indemnities_config table not found'); }
})();
