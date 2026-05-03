import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcryptjs';

const dbPath = 'erp-dz.db';

async function updateTres() {
  const db = await open({ filename: dbPath, driver: sqlite3.Database });
  const hash = bcrypt.hashSync('Tresorier@2026', 10);
  await db.run("UPDATE users SET password = ?, failed_attempts = 0, locked_until = NULL WHERE username = 'tresorier@lawnova.dz'", hash);
  console.log("Password for tresorier forced to Tresorier@2026 without accents and account unlocked.");
}

updateTres().catch(console.error);
