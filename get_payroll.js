import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import fs from 'fs';

async function main() {
  const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
  const schema = await db.all('PRAGMA table_info(payroll)');
  const cols = schema.map((c: any) => c.name).join(', ');
  const sample = await db.get('SELECT * FROM payroll LIMIT 1');
  let out = 'PAYROLL_COLS: ' + cols + '\n';
  out += 'SAMPLE: ' + JSON.stringify(sample, null, 2);
  fs.writeFileSync('payroll_schema.txt', out);
  console.log('Done. See payroll_schema.txt');
}
main().catch(e => fs.writeFileSync('payroll_schema.txt', 'ERROR: ' + e.message));
