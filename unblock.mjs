import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function run() {
  const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
  await db.run('UPDATE users SET failed_attempts = 0, locked_until = NULL');
  console.log("All users unblocked successfully.");
}

run();
