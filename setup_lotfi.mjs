import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcryptjs';

const dbPath = 'erp-dz.db';

async function setupLotfi() {
  const db = await open({ filename: dbPath, driver: sqlite3.Database });
  
  // 1. Create Employee if missing
  const emp = await db.get("SELECT id FROM employees WHERE last_name = 'BOUGRINE' AND first_name = 'LOTFI'");
  let empId;
  if (!emp) {
    const res = await db.run("INSERT INTO employees (first_name, last_name, matricule, grade, post, email_pro) VALUES ('LOTFI', 'BOUGRINE', 'M9999', 'AGENT', 'CONDUCTEUR', 'lotfi@lawnova.dz')");
    empId = res.lastID;
    console.log('Employé BOUGRINE LOTFI créé.');
  } else {
    empId = emp.id;
  }

  // 2. Create User if missing
  const user = await db.get("SELECT id FROM users WHERE last_name = 'BOUGRINE' AND first_name = 'LOTFI'");
  if (!user) {
    const hash = bcrypt.hashSync('BOUGRINE@2026', 10);
    await db.run("INSERT INTO users (username, password, full_name, role, department, email, is_active, first_name, last_name) VALUES (?,?,?,?,?,?,?,?,?)",
      'lotfi@lawnova.dz', hash, 'BOUGRINE LOTFI', 'Salarié', 'TECHNIQUE', 'lotfi@lawnova.dz', 1, 'LOTFI', 'BOUGRINE');
    console.log('Utilisateur BOUGRINE LOTFI créé avec MDP BOUGRINE@2026.');
  } else {
    const hash = bcrypt.hashSync('BOUGRINE@2026', 10);
    await db.run("UPDATE users SET password = ? WHERE id = ?", hash, user.id);
    console.log('Mot de passe de BOUGRINE LOTFI mis à jour.');
  }

  await db.close();
}

setupLotfi().catch(console.error);
