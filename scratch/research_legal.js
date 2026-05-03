import Database from 'better-sqlite3';

const db = new Database('erp-dz.db');

try {
  console.log("--- TABLE INFO ---");
  const tableInfo = db.prepare("PRAGMA table_info(legal_texts)").all();
  console.log(JSON.stringify(tableInfo, null, 2));

  console.log("\n--- EXISTING TEXTS ---");
  const existingTexts = db.prepare("SELECT ref_decret, objet, statut FROM legal_texts ORDER BY created_at DESC").all();
  console.log(JSON.stringify(existingTexts, null, 2));
} catch (e) {
  console.error(e);
} finally {
  db.close();
}
