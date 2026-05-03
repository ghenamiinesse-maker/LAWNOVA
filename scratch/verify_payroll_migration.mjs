import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function verifyMigration() {
  const db = await open({
    filename: 'erp-dz.db',
    driver: sqlite3.Database
  });

  console.log('--- VÉRIFICATION MIGRATION PAYROLL ---');
  
  // 1. Assurer que la colonne existe (normalement déjà fait par server.ts au startup)
  try {
    await db.run('ALTER TABLE payroll ADD COLUMN employer_cnas REAL DEFAULT 0');
    console.log('Colonne employer_cnas ajoutée.');
  } catch(e) {}

  // 2. Exécuter l'UPDATE
  try {
    const res = await db.run('UPDATE payroll SET employer_cnas = cnas_patronal WHERE (employer_cnas = 0 OR employer_cnas IS NULL) AND cnas_patronal > 0');
    console.log(`Mise à jour effectuée.`);
  } catch(e) {
    console.error('Erreur lors de l\'UPDATE:', e.message);
  }

  // 3. Compter les lignes
  const count = await db.get('SELECT COUNT(*) as lines FROM payroll WHERE employer_cnas > 0');
  console.log(`RÉSULTAT: ${count.lines} lignes migrées.`);
  
  await db.close();
}

verifyMigration();
