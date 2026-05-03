import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcryptjs';

const dbPath = 'erp-dz.db';

async function main() {
  const db = await open({ filename: dbPath, driver: sqlite3.Database });
  
  // 1. Check Lotfi
  console.log('\n--- Recherche Lotfi ---');
  const lotfiEmp = await db.get("SELECT * FROM employees WHERE first_name LIKE '%Lotfi%'");
  if (lotfiEmp) {
    console.log(`Employé trouvé : ${lotfiEmp.first_name} ${lotfiEmp.last_name} (ID: ${lotfiEmp.id})`);
    
    const lotfiUser = await db.get("SELECT * FROM users WHERE username LIKE '%lotfi%'");
    if (!lotfiUser) {
      console.log('Aucun utilisateur trouvé pour Lotfi. CRÉATION EN COURS...');
      const hash = await bcrypt.hash('admin123', 10);
      await db.run(
        "INSERT INTO users (username, password, full_name, role, department, email) VALUES (?, ?, ?, ?, ?, ?)",
        'lotfi@lawnova.dz', hash, `${lotfiEmp.first_name} ${lotfiEmp.last_name}`, 'Salarié', lotfiEmp.department || 'RH', 'lotfi@lawnova.dz'
      );
      console.log('Utilisateur Lotfi créé : lotfi@lawnova.dz / admin123');
    } else {
      console.log(`Utilisateur Lotfi existant : ${lotfiUser.username}`);
    }
  } else {
    console.log('Lotfi non trouvé dans les employés.');
  }

  // 2. Refresh Treasurer Password
  console.log('\n--- Refresh Trésorier ---');
  const tUser = await db.get("SELECT * FROM users WHERE role = 'Trésorier' OR username = 'tresorier@lawnova.dz'");
  if (tUser) {
    console.log(`Trésorier trouvé : ${tUser.username} (Role: ${tUser.role})`);
    const hash = await bcrypt.hash('admin123', 10);
    await db.run("UPDATE users SET password = ?, is_active = 1 WHERE id = ?", hash, tUser.id);
    console.log('Mot de passe Trésorier réinitialisé : admin123');
  } else {
    console.log('Trésorier non trouvé. CRÉATION EN COURS...');
    const hash = await bcrypt.hash('admin123', 10);
    await db.run(
      "INSERT INTO users (username, password, full_name, role, department, email) VALUES (?, ?, ?, ?, ?, ?)",
      'tresorier@lawnova.dz', hash, 'Agent Trésorerie', 'Trésorier', 'Finances', 'tresorier@lawnova.dz'
    );
    console.log('Trésorier créé : tresorier@lawnova.dz / admin123');
  }

  await db.close();
}

main().catch(console.error);
