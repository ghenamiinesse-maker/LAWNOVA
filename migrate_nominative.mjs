import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

const dbPath = 'erp-dz.db';

async function migrate() {
  const db = await open({ filename: dbPath, driver: sqlite3.Database });
  
  // 1. Add columns to users if missing
  try {
     await db.run("ALTER TABLE users ADD COLUMN first_name TEXT");
     await db.run("ALTER TABLE users ADD COLUMN last_name TEXT");
     console.log('Colonnes first_name/last_name ajoutées à users.');
  } catch(e) { console.log('Colonnes déjà présentes ou erreur mineure.'); }

  // 2. Update existing users first/last name
  const users = await db.all("SELECT id, full_name, username FROM users");
  for (const u of users) {
     if (u.full_name) {
        const parts = u.full_name.split(' ');
        const first = parts[0] || 'Admin';
        const last = parts.slice(1).join(' ') || 'Principal';
        await db.run("UPDATE users SET first_name = ?, last_name = ? WHERE id = ?", first, last, u.id);
     }
  }
  console.log('Données nominatives mises à jour pour les utilisateurs.');

  // 3. Create virements table
  await db.run(`CREATE TABLE IF NOT EXISTS virements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL, -- CCP, BANQUE, CNAS, IRG, MISSION
    amount REAL NOT NULL,
    beneficiary TEXT NOT NULL,
    bank_account TEXT,
    status TEXT DEFAULT 'EN ATTENTE', -- EN ATTENTE, VALIDÉ, PAYÉ
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    validated_at DATETIME,
    reference TEXT
  )`);
  console.log('Table virements créée.');

  // 4. Delete Lotfi
  await db.run("DELETE FROM users WHERE username LIKE '%lotfi%' OR full_name LIKE '%Lotfi%'");
  console.log('Profil Lotfi supprimé.');

  await db.close();
}

migrate().catch(console.error);
