import Database from 'better-sqlite3';
const db = new Database('erp-dz.db');

// Sync role names in DB to match the new nomenclature
const updates = [
  { from: 'RH',         to: 'Responsable RH'  },
  { from: 'Manager',    to: 'Chef de service'  },
  { from: 'Comptable',  to: 'Service Comptable'},
  { from: 'Trésorier',  to: 'Trésorerie'       },
];

for (const { from, to } of updates) {
  const result = db.prepare(`UPDATE users SET role = ? WHERE role = ?`).run(to, from);
  console.log(`[${from}] → [${to}] : ${result.changes} compte(s) mis à jour`);
}

// Verify result
const all = db.prepare("SELECT username, role FROM users WHERE role != 'Salarié'").all();
console.log('\n✅ Résultat final :');
all.forEach(u => console.log(`  ${u.username.padEnd(30)} ${u.role}`));
