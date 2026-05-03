const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

(async () => {
    try {
        const db = await open({
            filename: 'erp-dz.db',
            driver: sqlite3.Database
        });

        console.log('--- AUDIT DAS 2026 ---');
        
        // 1. Nombre de records payroll en 2026 / 901
        const pCount = await db.get("SELECT COUNT(*) as cnt FROM payroll WHERE year = 2026 AND folio = '901'");
        console.log('Records Payroll (2026/901):', pCount.cnt);

        // 2. Nombre de records payroll liés à un employé existant
        const linkedCount = await db.get("SELECT COUNT(*) as cnt FROM payroll p JOIN employees e ON p.employee_id = e.id WHERE p.year = 2026 AND p.folio = '901'");
        console.log('Records Payroll liés à un employé:', linkedCount.cnt);

        // 3. Test de la requête d'agrégation DAS
        const rows = await db.all(`
            SELECT 
                e.matricule, 
                e.last_name || ' ' || e.first_name as nomPrenom, 
                COALESCE(e.nif, '') as nif, 
                COALESCE(e.ss_number, e.ccp_number, '') as numSS,
                SUM(p.gross_salary) as salaireAnnuelBrut,
                SUM(p.cnas) as cotisationCNAS,
                SUM(p.irg) as irgRetenu
            FROM payroll p
            JOIN employees e ON p.employee_id = e.id
            WHERE p.year = 2026 AND p.folio = '901'
            GROUP BY e.id
        `);
        console.log('Nombre de lignes DAS agrégées:', rows.length);
        if (rows.length > 0) {
            console.log('Echantillon:', rows[0]);
        } else {
            console.log('ATTENTION: Aucune ligne agrégée retournée !');
        }

    } catch (e) {
        console.error('ERREUR DURANT L\'AUDIT:', e);
    }
})();
