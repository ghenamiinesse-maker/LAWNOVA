import sqlite3 from 'better-sqlite3';
import fs from 'fs';
const db = sqlite3('erp-dz.db');
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
const columns = db.prepare("PRAGMA table_info('employees')").all();
fs.writeFileSync('schema_out.txt', JSON.stringify({tables: tables.map(t=>t.name), employees: columns}, null, 2));
