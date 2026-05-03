import { Response } from 'express';
import { getDb } from '../config/database.js';
import { runPayrollCalculation } from '../services/PayrollEngineService.js';
import { AuditService } from '../services/AuditService.js';

const r = (n: number) => Math.round(n * 100) / 100;

/**
 * Contrôleur Paie
 * Orchestre les calculs via PayrollEngineService (qui protège le Code Sanctuaire).
 */
export const PayrollController = {
  /**
   * GET /api/payroll/reports?month=&year=&folio=
   */
  async getReports(req: any, res: Response) {
    try {
      const db = getDb();
      const { month, year, folio } = req.query;
      const rows = await db.all(
        `SELECT p.*, e.first_name, e.last_name, e.matricule, e.grade, e.category, e.echelon,
                COALESCE(e.bank_account, e.ccp_number, '') AS rib
         FROM payroll p
         JOIN employees e ON p.employee_id = e.id
         WHERE p.month=? AND p.year=? AND p.folio=?`,
        month, year, folio
      );
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * POST /api/payroll/calculate
   * Lance le calcul de masse via le moteur sanctuaire.
   */
  async calculate(req: any, res: Response) {
    const { month, year, folio } = req.body;
    const db = getDb();

    try {
      // Création de la table si elle n'existe pas encore
      await db.exec(`CREATE TABLE IF NOT EXISTS payroll (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        employee_id INTEGER, month INTEGER, year INTEGER,
        folio TEXT DEFAULT '901', status TEXT DEFAULT 'en_attente_RH',
        sb REAL DEFAULT 0, iep REAL DEFAULT 0, points_echelon INTEGER DEFAULT 0,
        gross_salary REAL DEFAULT 0, cnas REAL DEFAULT 0, taxable REAL DEFAULT 0,
        irg REAL DEFAULT 0, mutuelle REAL DEFAULT 0, absence_days INTEGER DEFAULT 0,
        net_salary REAL DEFAULT 0, employer_cnas REAL DEFAULT 0, ir REAL DEFAULT 0,
        custom_indemnities_detail TEXT, indemnities_json TEXT DEFAULT '{}',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      // Colonnes de migration si manquantes
      try { await db.run('ALTER TABLE payroll ADD COLUMN employer_cnas REAL DEFAULT 0'); } catch {}
      try { await db.run('ALTER TABLE payroll ADD COLUMN points_echelon INTEGER DEFAULT 0'); } catch {}
      try { await db.run('ALTER TABLE payroll ADD COLUMN custom_indemnities_detail TEXT'); } catch {}

      // Supprimer la paie existante non validée pour cette période
      await db.run('DELETE FROM payroll WHERE month=? AND year=? AND folio=?', month, year, folio);

      const employees = await db.all('SELECT * FROM employees WHERE is_active=1');
      let processed = 0;

      for (const e of employees) {
        const cat = parseInt(e.category) || 5;
        const indice = Number(e.indice_minimal) || 0;
        const points = Number(e.points_echelon) || 0;

        // Indemnités personnalisées
        const customIndems = await db.all(
          'SELECT name, value FROM indemnities WHERE employee_id=? AND is_active=1', e.id
        );
        const customList = customIndems.map((ci: any) => ({ name: ci.name, amount: Number(ci.value) || 0 }));

        // Indemnités activées depuis la config employé
        let indemConfig: Record<string, any> = {};
        try { indemConfig = JSON.parse(e.indemnities_config || '{}'); } catch {}

        const VARIABLE_CODES = ['IDR', 'FDK', 'TJT', 'TDF', 'TMR'];
        const actives: any = {};
        Object.keys(indemConfig).forEach(k => {
          if (indemConfig[k]?.active) {
            actives[k] = VARIABLE_CODES.includes(k) ? (Number(indemConfig[k].value) || 0) : true;
          }
        });
        customIndems.forEach((ci: any) => { actives[ci.name] = Number(ci.value) || 0; });

        // Absences du mois
        const absByAgent = await db.all(
          `SELECT COALESCE(SUM(days_count),0) as total FROM absences
           WHERE employee_id=? AND strftime('%m',start_date)=? AND strftime('%Y',start_date)=?`,
          e.id, String(month).padStart(2, '0'), String(year)
        );
        const absenceDays = Math.min(30, Number(absByAgent[0]?.total) || 0);

        // ── Appel au Code Sanctuaire via le Service Façade ───────────────
        const result = runPayrollCalculation({
          agentId: e.matricule,
          nom: `${e.first_name} ${e.last_name}`,
          folio: (folio || e.folio || '901') as any,
          categorie: cat,
          indice,
          points,
          indemnitesActives: actives,
          joursAbsents: absenceDays,
          maritalStatus: e.marital_status || e.family_status || 'Célibataire'
        });

        await db.run(
          `INSERT INTO payroll (
             employee_id, month, year, folio, status, sb, iep, points_echelon,
             gross_salary, cnas, employer_cnas, taxable, irg, mutuelle,
             absence_days, net_salary, ir, indemnities_json, custom_indemnities_detail
           ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          e.id, month, year, result.folio, 'en_attente_RH',
          result.gains.salaireBase, result.gains.IEP, points,
          result.gains.brut,
          result.deductions.CNAS, result.deductions.cnasPatronale || 0,
          result.deductions.imposable, result.deductions.IRG, result.deductions.mutuelle,
          absenceDays, result.netAPayer,
          result.gains.indemnites?.TNP || 0,
          JSON.stringify(result.gains.indemnites),
          JSON.stringify(customList)
        );
        processed++;
      }

      await AuditService.logPayroll(req.user.id, 'CALCULATE', folio, month, year);
      res.json({ success: true, processed });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * PATCH /api/payroll/status
   */
  async updateStatus(req: any, res: Response) {
    const { month, year, folio, status } = req.body;
    const db = getDb();

    try {
      await db.run(
        'UPDATE payroll SET status=? WHERE month=? AND year=? AND folio=?',
        status, month, year, folio
      );

      // Synchronisation comptable automatique à la validation
      if (status === 'validé_comptable') {
        const stats = await db.get(
          'SELECT SUM(net_salary) as net, SUM(cnas) as cnas, SUM(employer_cnas) as patronal, SUM(irg) as irg FROM payroll WHERE month=? AND year=? AND folio=?',
          month, year, folio
        );

        if (stats?.net > 0) {
          const totalCharge = (stats.net || 0) + (stats.cnas || 0) + (stats.patronal || 0) + (stats.irg || 0);
          const label = `Paie validée - Période ${month}/${year} (Folio ${folio})`;
          const already = await db.get(
            'SELECT id FROM synced_documents WHERE type="PAYROLL" AND month=? AND year=? AND label=?',
            month, year, label
          );
          if (!already) {
            await db.run(
              `INSERT INTO journal_tresorerie (operation, type, categorie, montant, created_by, reference_type)
               VALUES (?, 'DEPENSE', 'Charges de personnel', ?, ?, 'PAYROLL')`,
              label, -totalCharge, req.user.id
            );
            await db.run(
              `INSERT INTO synced_documents (type, month, year, label, amount, source_link) VALUES ('PAYROLL', ?, ?, ?, ?, ?)`,
              month, year, label, totalCharge, '/comptable-paie'
            );
          }
        }
      }

      await AuditService.logPayroll(req.user.id, 'VALIDATE', folio, month, year);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },
};
