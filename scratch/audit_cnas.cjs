const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

(async () => {
    try {
        const db = await open({
            filename: 'erp-dz.db',
            driver: sqlite3.Database
        });

        console.log('--- AUDIT CNAS AGENT 901001 ---');
        const rows = await db.all(`
            SELECT gross_salary, cnas, employer_cnas, month 
            FROM payroll 
            WHERE employee_id = (SELECT id FROM employees WHERE matricule = '901001') 
            ORDER BY month ASC
            LIMIT 6
        `);
        
        rows.forEach(r => {
            const theoriquePatronal = (r.gross_salary * 0.26).toFixed(2);
            const delta = (r.employer_cnas - theoriquePatronal).toFixed(2);
            console.log(`Mois ${r.month}: Brut=${r.gross_salary}, CNAS Salarial=${r.cnas}, CNAS Patronal=${r.employer_cnas} (Théorique 26%=${theoriquePatronal}, Delta=${delta})`);
        });

    } catch (e) {
        console.error(e);
    }
})();
