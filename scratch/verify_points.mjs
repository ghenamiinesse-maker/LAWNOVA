import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
// retrait de l'import problématique pour exécution directe


(async () => {
    const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
    
    console.log('--- POINT 5 : TEXTES LÉGAUX ---');
    const countRes = await db.get("SELECT COUNT(*) as count FROM legal_texts");
    console.log(`Nombre de textes : ${countRes.count}`);
    const texts = await db.all("SELECT id, text_number, title_fr, statut FROM legal_texts LIMIT 5");
    console.log(JSON.stringify(texts, null, 2));

    console.log('\n--- POINT 1 : TEST CALCUL PAIE (Agent Cat 12, Indice 537, Echelon 6 [235 pts]) ---');
    // Simulation pour un agent permanent (901)
    // SB = 537 * 45 = 24165
    // IEP = 235 * 45 = 10575
    // Brut Base = 34740
    // + Indemnité TNP (30%) = 10422
    // Brut Total = 45162
    // CNAS (9%) = 4064.58
    // Imposable = (45162 - 0) * 0.91 = 41097.42
    // IRG (LF 2022) sur 41097.42...
    
    // Note: CalculerPaieComplete est en TS, on va juste vérifier les formules dans le code
    // Mais on peut vérifier la présence de données dans 'payroll' pour confirmer que ça a tourné
    const lastPayroll = await db.get("SELECT * FROM payroll ORDER BY id DESC LIMIT 1");
    if (lastPayroll) {
        console.log(`Dernier calcul trouvé : Agent ID ${lastPayroll.employee_id}, Brut: ${lastPayroll.gross_salary}, Net: ${lastPayroll.net_salary}, CNAS: ${lastPayroll.cnas}, IRG: ${lastPayroll.irg}`);
    } else {
        console.log("Aucune donnée dans la table payroll.");
    }

    console.log('\n--- POINT 6 : TEST IMPACT ABSENCE ---');
    // On cherche un agent avec des absences
    const absRes = await db.get("SELECT employee_id, SUM(days_count) as total FROM absences GROUP BY employee_id HAVING total > 0 LIMIT 1");
    if (absRes) {
        console.log(`Agent ${absRes.employee_id} a ${absRes.total} jours d'absence.`);
        const pAbs = await db.get("SELECT * FROM payroll WHERE employee_id = ? AND absence_days > 0", [absRes.employee_id]);
        if (pAbs) {
            console.log(`L'absence a été prise en compte dans la paie : ${pAbs.absence_days} jours.`);
        } else {
            console.log("Absence trouvée en base mais pas encore répercutée dans une ligne payroll.");
        }
    } else {
        console.log("Aucune absence trouvée dans la table absences.");
    }

    await db.close();
})();
