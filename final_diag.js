import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function main() {
  const db = await open({
    filename: 'erp-dz.db',
    driver: sqlite3.Database
  });
  
  const columns = await db.all("PRAGMA table_info(payroll)");
  console.log("PAYROLL_COLUMNS:" + columns.map(c => c.name).join(','));
  
  const sample = await db.get("SELECT * FROM payroll LIMIT 1");
  console.log("PAYROLL_SAMPLE:" + JSON.stringify(sample));

  const empCols = await db.all("PRAGMA table_info(employees)");
  console.log("EMPLOYEE_COLUMNS:" + empCols.map(c => c.name).join(','));

  await db.close();
}

main().catch(console.error);
