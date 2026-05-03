const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

(async () => {
    try {
        const db = await open({
            filename: 'erp-dz.db',
            driver: sqlite3.Database
        });

        const year = 2026;
        const folio = 901;

        const rows = await db.all(`
            SELECT 
                e.matricule, 
                e.last_name || ' ' || e.first_name as nomPrenom, 
                COALESCE(e.nif, '') as nif, 
                COALESCE(e.ss_number, e.ccp_number, '') as numSS,
                SUM(p.gross_salary) as salaireAnnuelBrut,
                SUM(p.cnas) as cnasSalariale,
                SUM(p.employer_cnas) as cnasPatronale,
                SUM(p.irg) as irgRetenu
            FROM payroll p
            JOIN employees e ON p.employee_id = e.id
            WHERE CAST(p.year AS INTEGER) = ? AND CAST(p.folio AS INTEGER) = ?
            GROUP BY e.id
        `, year, folio);

        console.log(JSON.stringify(rows.slice(0, 5), null, 2));
    } catch (e) {
        console.error(e);
    }
})();
