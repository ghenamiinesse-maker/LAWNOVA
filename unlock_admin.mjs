import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcryptjs';

(async () => {
  const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
  const hash = bcrypt.hashSync('Admin@2026', 10);
  await db.run('UPDATE users SET failed_attempts = 0, locked_until = NULL, password = ? WHERE username = ?', hash, 'admin@lawnova.dz');
  console.log('Admin unlocked and password reset strictly to Admin@2026.');
})();
