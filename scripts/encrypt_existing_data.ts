import { getDb } from '../server/config/database.js';
import { CryptoService } from '../server/services/CryptoService.js';
import { initDatabase } from '../server/config/database.js';

/**
 * Script de migration one-shot pour chiffrer les données existantes.
 * Lit les RIB/CCP/Comptes en clair et les remplace par leurs versions chiffrées.
 */
async function migrate() {
  console.log('📦 Démarrage de la migration de chiffrement des données...');
  
  await initDatabase();
  const db = getDb();
  
  const employees = await db.all('SELECT id, ccp_number, bank_account FROM employees');
  let updatedCount = 0;

  for (const emp of employees) {
    let needsUpdate = false;
    const updateFields: any = {};

    if (emp.ccp_number && !CryptoService.isEncrypted(emp.ccp_number)) {
      updateFields.ccp_number = CryptoService.encrypt(emp.ccp_number);
      needsUpdate = true;
    }
    if (emp.bank_account && !CryptoService.isEncrypted(emp.bank_account)) {
      updateFields.bank_account = CryptoService.encrypt(emp.bank_account);
      needsUpdate = true;
    }

    if (needsUpdate) {
      const keys = Object.keys(updateFields);
      const sql = `UPDATE employees SET ${keys.map(k => `${k}=?`).join(', ')} WHERE id=?`;
      const params = [...keys.map(k => updateFields[k]), emp.id];
      await db.run(sql, ...params);
      updatedCount++;
    }
  }

  console.log(`✅ Migration terminée. ${updatedCount} agents mis à jour avec succès.`);
  process.exit(0);
}

migrate().catch(err => {
  console.error('❌ Erreur pendant la migration:', err);
  process.exit(1);
});
