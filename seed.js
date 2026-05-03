import sqlite3Pkg from 'sqlite3';
const sqlite3 = sqlite3Pkg.verbose();
import { open } from 'sqlite';

async function seed() {
  const db = await open({
    filename: './erp-dz.db',
    driver: sqlite3.Database
  });

  console.log('Clearing old data...');
  await db.run('DELETE FROM employees');
  await db.run('DELETE FROM payroll');

  console.log('Seeding employees...');
  const employees = [
    { matricule: '901001', first_name: 'Djamel', last_name: 'Ziani', service: 'Administration', grade: 'Administrateur Principal', category: '16', echelon: '11', folio: '901', indice_minimal: 913, points_echelon: 502, years_of_service: 15, family_status: 'Marié', children_count: 2, has_single_salary_allowance: 1, ccp_iban: '0012345678 90' },
    { matricule: '901002', first_name: 'Amine', last_name: 'Gouiri', service: 'RH', grade: 'Secrétaire de Direction', category: '10', echelon: '05', folio: '901', indice_minimal: 453, points_echelon: 120, years_of_service: 8, family_status: 'Célibataire', children_count: 0, has_single_salary_allowance: 0, ccp_iban: '0078945612 33' },
    { matricule: '902001', first_name: 'Karim', last_name: 'Bensaadi', service: 'Technique', grade: 'Agent de Bureau', category: '7', echelon: '03', folio: '902', years_of_service: 22, family_status: 'Marié', children_count: 4, has_single_salary_allowance: 1, ccp_iban: '0044556677 88' },
    { matricule: '902002', first_name: 'Sofiane', last_name: 'Feghouli', service: 'Moyens Généraux', grade: 'Chauffeur', category: '8', echelon: '02', folio: '902', years_of_service: 5, family_status: 'Marié', children_count: 1, has_single_salary_allowance: 1, ccp_iban: '0099887766 55' },
    { matricule: 'ILU001', first_name: 'Ali', last_name: 'Benflis', service: 'Conseil', grade: 'Élu', folio: 'ILU', elu_post: 'President APC', family_status: 'Marié', children_count: 3, ccp_iban: '0011223344 00' }
  ];

  for (const e of employees) {
    await db.run(
      `INSERT INTO employees (
        matricule, first_name, last_name, service, grade, category, echelon, folio, 
        indice_minimal, points_echelon, years_of_service, family_status, children_count, 
        has_single_salary_allowance, iban_ccp
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      e.matricule, e.first_name, e.last_name, e.service, e.grade, e.category, e.echelon, e.folio,
      e.indice_minimal || 0, e.points_echelon || 0, e.years_of_service || 0, 
      e.family_status, e.children_count || 0, e.has_single_salary_allowance || 0, e.ccp_iban
    );
  }

  console.log('Seed successful! 5 employees added.');
  await db.close();
}

seed().catch(err => {
  console.error('Seed failed:', err);
});
