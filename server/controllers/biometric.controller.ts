import { Response } from 'express';
import { getDb } from '../config/database.js';

/**
 * Contrôleur Biométrie & Pointage
 */
export const BiometricController = {
  /**
   * POST /api/pointages-manuels
   */
  async recordManual(req: any, res: Response) {
    const items = Array.isArray(req.body) ? req.body : [];
    try {
      const db = getDb();
      const rhUser = await db.get('SELECT full_name FROM users WHERE id = ?', req.user.id);
      const rhName = rhUser?.full_name || `User#${req.user.id}`;

      let savedCount = 0;
      for (const d of items) {
        const status = d.status === 'Absent' ? 'ABSENT' : 'PRESENT';
        await db.run(`
          INSERT INTO pointages (employee_id, date, status, type, absence_type, has_justif, observation, validated_by, validated_by_name)
          VALUES (?, ?, ?, 'MANUEL', ?, ?, ?, ?, ?)
          ON CONFLICT(employee_id, date) DO UPDATE SET
            status = excluded.status,
            absence_type = excluded.absence_type,
            has_justif = excluded.has_justif,
            observation = excluded.observation,
            validated_by = excluded.validated_by,
            validated_by_name = excluded.validated_by_name
        `,
          d.employee_id, d.date, status,
          d.absence_type || d.type || null,
          d.has_justif ? 1 : 0,
          d.observation || null,
          req.user.id,
          rhName
        );
        savedCount++;
      }
      res.json({ success: true, saved: savedCount });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  /**
   * GET /api/pointages-manuels
   */
  async getByDate(req: any, res: Response) {
    const { date } = req.query;
    try {
      const db = getDb();
      const rows = await db.all(`
        SELECT p.*, e.first_name, e.last_name, e.matricule, e.service
        FROM pointages p
        JOIN employees e ON p.employee_id = e.id
        WHERE p.date = ?
        ORDER BY e.last_name ASC
      `, date);
      res.json(rows || []);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
};
