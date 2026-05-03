import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcryptjs';

const dbPath = 'erp-dz.db';

async function updatePasswords() {
  const db = await open({ filename: dbPath, driver: sqlite3.Database });
  const users = await db.all("SELECT id, role, last_name, username FROM users");

  for (const u of users) {
     let newPass;
     if (u.role === 'Salarié') {
        // Nom du salarié @ 2026
        const nomTrimmed = u.last_name ? u.last_name.trim().split(' ')[0] : 'Salarie';
        newPass = `${nomTrimmed}@2026`;
     } else {
        // Nom du profil @ 2026
        const roleTrimmed = u.role ? u.role.trim() : 'Admin';
        newPass = `${roleTrimmed}@2026`;
     }

     const hash = bcrypt.hashSync(newPass, 10);
     await db.run("UPDATE users SET password = ? WHERE id = ?", hash, u.id);
     console.log(`User ${u.username || u.last_name}: Password updated to ${newPass} (hashed)`);
  }

  await db.close();
  console.log('Tous les mots de passe ont été réinitialisés selon la nouvelle règle.');
}

updatePasswords().catch(console.error);
