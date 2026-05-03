import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function check() {
  const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
  
  console.log("--- TABLE SCHEMA ---");
  const schema = await db.get("SELECT sql FROM sqlite_master WHERE type='table' AND name='employees'");
  console.log(schema.sql);
  
  console.log("\n--- COLUMN INFO ---");
  const columns = await db.all("PRAGMA table_info(employees)");
  columns.forEach(c => {
    console.log(`${c.name} (${c.type}) ${c.notnull ? 'NOT NULL' : ''}`);
  });
  
  await db.close();
}

check().catch(console.error);
