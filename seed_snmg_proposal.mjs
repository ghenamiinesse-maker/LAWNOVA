import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });

const impact = JSON.stringify({
  SNMG_MENSUEL: 25000,
  note: "Revalorisation du SNMG de 20 000 DA à 25 000 DA. Applicable à tous les employés dont le salaire net est inférieur au nouveau plancher."
});

// Check if this SNMG proposal already exists
const existing = await db.get("SELECT id FROM legal_texts WHERE ref_decret = 'Décret exécutif n° 26-05'");
if (existing) {
  // Reset it to be in ANALYZED stage for the demo
  await db.run(
    "UPDATE legal_texts SET approval_stage = 'ANALYZED', rh_comment = NULL, comptable_comment = NULL, admin_comment = NULL, rh_approved_at = NULL, comptable_approved_at = NULL, admin_approved_at = NULL WHERE id = ?",
    existing.id
  );
  console.log('Reset existing SNMG proposal to ANALYZED stage, id:', existing.id);
} else {
  const result = await db.run(
    `INSERT INTO legal_texts 
      (title_fr, ref_decret, publication_date, effective_date, impact_fields, category, module_id, approval_stage, is_important) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      "Décret n° 26-05 — Revalorisation du SNMG à 25 000 DA",
      "Décret exécutif n° 26-05",
      "2026-01-15",
      "2026-05-01",
      impact,
      "Salaires",
      "Salaires",
      "ANALYZED",
      1
    ]
  );
  console.log('Inserted SNMG proposal with id:', result.lastID, '— approval_stage: ANALYZED');
}

await db.close();
console.log('Done. The SNMG law will now appear in the validation queue.');
