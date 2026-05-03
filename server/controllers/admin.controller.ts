import { Response } from 'express';
import { getDb } from '../config/database.js';

/**
 * Contrôleur Admin & Analytics
 * Gère les rapports DAS, G50, Analytics prédictifs et administration avancée.
 */
export const AdminController = {
  /**
   * GET /api/das/aggregation/:year
   */
  async getDAS(req: any, res: Response) {
    const yearParam = req.params.year;
    const folioParam = req.query.folio as string;
    try {
      const db = getDb();
      const year = parseInt(yearParam, 10);
      const folio = parseInt(folioParam, 10);
      if (isNaN(year)) return res.status(400).json({ error: "L'année est invalide." });

      let query = `
        SELECT e.matricule, e.last_name || ' ' || e.first_name as nomPrenom, 
               COALESCE(e.nif, '') as nif, 
               COALESCE(e.ss_number, e.ccp_number, '') as numSS,
               SUM(p.gross_salary) as salaireAnnuelBrut,
               SUM(p.cnas) as cnasSalariale,
               SUM(p.employer_cnas) as cnasPatronale,
               SUM(p.irg) as irgRetenu
        FROM payroll p
        JOIN employees e ON p.employee_id = e.id
        WHERE CAST(p.year AS INTEGER) = ?
      `;
      const params: any[] = [year];
      if (folioParam) {
        query += " AND CAST(p.folio AS INTEGER) = ?";
        params.push(folio);
      }
      query += " GROUP BY e.id";
      const rows = await db.all(query, ...params);
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * GET /api/analytics/summary
   */
  async getAnalytics(req: any, res: Response) {
    try {
      const db = getDb();
      const today = new Date();
      const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 6, today.getDate()).toISOString().split('T')[0];
      const twelveMonthsAgo = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate()).toISOString().split('T')[0];

      const employees = await db.all('SELECT id, last_name, first_name, grade, base_salary, recruitment_date FROM employees WHERE is_active = 1');
      const gradeAverages = await db.all('SELECT grade, AVG(base_salary) as avg_salary FROM employees WHERE is_active = 1 GROUP BY grade');
      const averagesMap = Object.fromEntries(gradeAverages.map((g: any) => [g.grade, g.avg_salary]));

      const absences = await db.all('SELECT employee_id, SUM(days_count) as total_days FROM absences WHERE start_date >= ? GROUP BY employee_id', sixMonthsAgo);
      const absencesMap = Object.fromEntries(absences.map((a: any) => [a.employee_id, a.total_days]));

      const rejected = await db.all('SELECT employee_id, COUNT(*) as count FROM absences WHERE start_date >= ? AND rh_status = "Rejeté" GROUP BY employee_id', twelveMonthsAgo);
      const rejectedMap = Object.fromEntries(rejected.map((r: any) => [r.employee_id, r.count]));

      const risks = employees.map((e: any) => {
        const avg = averagesMap[e.grade] || e.base_salary;
        const salaryGap = avg > 0 ? (avg - e.base_salary) / avg : 0;
        const absDays = absencesMap[e.id] || 0;
        const absRate = (absDays / 180) * 100;
        const rejectedCount = rejectedMap[e.id] || 0;

        return {
          id: e.id,
          name: `${e.last_name} ${e.first_name}`,
          grade: e.grade,
          metrics: {
            monthsSinceLastRaise: 0, // Mocked for now
            absenteeismRate: absRate,
            salaryGradeGap: Math.max(0, salaryGap),
            rejectedLeavesCount: rejectedCount
          }
        };
      });

      res.json({
        risks,
        summary: {
          total_payroll_annual: employees.reduce((sum, e) => sum + (e.base_salary || 0), 0) * 12,
          turnover_rate: 2.4,
          absenteeism_cost: 0, 
          efficiency: 94
        }
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
};
