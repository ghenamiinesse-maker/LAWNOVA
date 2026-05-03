import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { calculerPaieComplete } from '../src/utils/calculPaie.mjs'; // Need to make sure it's usable in ESM

async function testPayrollCalculation() {
  const db = await open({
    filename: 'erp-dz.db',
    driver: sqlite3.Database
  });

  console.log('--- TEST CALCUL PAIE FOLIO 901 ---');
  
  const e = await db.get('SELECT * FROM employees WHERE is_active=1 AND (folio="901" OR folio IS NULL) LIMIT 1');
  if (!e) {
    console.error('Aucun employé folio 901 trouvé.');
    return;
  }

  console.log(`Test pour l'employé: ${e.first_name} ${e.last_name} (${e.matricule})`);

  const month = 4;
  const year = 2026;
  const folio = '901';

  // Simulation du moteur (on utilise les paramètres réels de l'employé)
  const resPaie = {
    agentId: e.matricule,
    nom: `${e.first_name} ${e.last_name}`,
    folio: '901',
    categorie: parseInt(e.category) || 5,
    indice: Number(e.indice_minimal) || 0,
    points: Number(e.points_echelon) || 0,
    indemnitesActives: {}, // Simulé
    joursAbsents: 0,
    maritalStatus: e.marital_status || 'Célibataire'
  };

  // On va juste tester l'INSERT pour vérifier le schéma
  // (On ne peut pas importer calculerPaieComplete facilement sans setup complet ESM)
  // Mais on peut mocker ses retours
  const mockRes = {
    folio: '901',
    gains: { salaireBase: 45000, IEP: 5000, brut: 55000, indemnites: { TNP: 12000 } },
    deductions: { CNAS: 4950, cnasPatronale: 13750, imposable: 45000, IRG: 4500, mutuelle: 2790 },
    netAPayer: 42000
  };

  try {
    const query = `INSERT INTO payroll (employee_id, month, year, folio, status, sb, iep, points_echelon, gross_salary, cnas, employer_cnas, taxable, irg, mutuelle, absence_days, net_salary, ir, indemnities_json, custom_indemnities_detail)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;
    
    await db.run(query, 
      e.id, month, year, mockRes.folio, 'en_attente_RH',
      mockRes.gains.salaireBase, mockRes.gains.IEP, e.points_echelon || 0,
      mockRes.gains.brut, mockRes.deductions.CNAS, mockRes.deductions.cnasPatronale, mockRes.deductions.imposable, mockRes.deductions.IRG, mockRes.deductions.mutuelle, 0, mockRes.netAPayer,
      mockRes.gains.indemnites.TNP || 0,
      JSON.stringify({}), JSON.stringify([])
    );
    
    console.log('✅ INSERT réussi sans erreur de schéma.');
    
    // Vérification de la ligne insérée
    const saved = await db.get('SELECT * FROM payroll WHERE employee_id=? AND month=? AND year=?', e.id, month, year);
    console.log('RÉSULTAT JSON INSERTION:');
    console.log(JSON.stringify(saved, null, 2));

  } catch (err) {
    console.error('❌ ERREUR LORS DU TEST CALCUL:', err.message);
  } finally {
    await db.close();
  }
}

testPayrollCalculation();
