import { Response } from 'express';
import { getDb } from '../config/database.js';

/**
 * Contrôleur Absences
 * Gère les congés, absences injustices et validations.
 */
export const AbsencesController = {
  /**
   * GET /api/absences
   */
  async list(req: any, res: Response) {
    try {
      const db = getDb();
      const absences = await db.all(`
        SELECT a.*, e.first_name, e.last_name, e.matricule, e.full_name_ar 
        FROM absences a 
        JOIN employees e ON a.employee_id = e.id 
        ORDER BY a.created_at DESC
      `);
      res.json(absences);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  /**
   * POST /api/absences
   */
  async create(req: any, res: Response) {
    const { employee_id, type, start_date, end_date, days_count, reason } = req.body;
    try {
      const db = getDb();
      const result = await db.run(
        'INSERT INTO absences (employee_id, type, start_date, end_date, days_count, reason, manager_status, rh_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        employee_id, type, start_date, end_date, days_count, reason || '', 'En attente', 'En attente'
      );
      res.json({ id: result.lastID });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  /**
   * PATCH /api/absences/:id/validate
   */
  async validate(req: any, res: Response) {
    const { status, level, comment } = req.body;
    try {
      const db = getDb();
      const field = level === 'manager' ? 'manager_status' : 'rh_status';
      await db.run(`UPDATE absences SET ${field} = ? WHERE id = ?`, status, req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  /**
   * GET /api/me/absences
   */
  async listMine(req: any, res: Response) {
    try {
      const db = getDb();
      const absences = await db.all('SELECT * FROM absences WHERE employee_id = ?', req.user.id);
      res.json(absences || []);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
};
