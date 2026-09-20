import { Response } from 'express';
import { getDb } from '../config/database.js';

/**
 * Contrôleur Espace Personnel (Mon Espace)
 * Gère les données spécifiques à l'utilisateur connecté (Salarié).
 */
export const MeController = {
  /**
   * GET /api/me/employee
   * Récupère la fiche agent liée à l'utilisateur connecté.
   */
  async getEmployee(req: any, res: Response) {
    const db = getDb();
    try {
      // Pour les salariés, req.user.id est l'ID de l'employé (voir AuthController.login)
      // Pour les admins, on peut avoir un lien user <-> employee (optionnel ici)
      const emp = await db.get('SELECT * FROM employees WHERE id = ?', req.user.id);
      if (!emp) return res.status(404).json({ error: 'Fiche agent non trouvée.' });
      res.json(emp);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * GET /api/me/absences
   */
  async getAbsences(req: any, res: Response) {
    const db = getDb();
    try {
      const rows = await db.all('SELECT * FROM absences WHERE employee_id = ? ORDER BY start_date DESC', req.user.id);
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * POST /api/me/absences
   */
  async postAbsence(req: any, res: Response) {
    const db = getDb();
    const { type, start_date, end_date, days_count, reason, document_url } = req.body;
    try {
      await db.run(
        `INSERT INTO absences (employee_id, type, start_date, end_date, days_count, reason, document_url, statut)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'en_attente')`,
        [req.user.id, type, start_date, end_date, days_count, reason, document_url]
      );
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * GET /api/me/payroll
   */
  async getPayrolls(req: any, res: Response) {
    const db = getDb();
    try {
      const rows = await db.all('SELECT * FROM payroll WHERE employee_id = ? ORDER BY year DESC, month DESC', req.user.id);
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * GET /api/me/documents
   */
  async getDocuments(req: any, res: Response) {
    const db = getDb();
    try {
      const rows = await db.all('SELECT * FROM documents WHERE employee_id = ? ORDER BY date_added DESC', req.user.id).catch(() => []);
      res.json(rows);
    } catch (error: any) {
      res.json([]);
    }
  },

  /**
   * GET /api/me/requests
   */
  async getRequests(req: any, res: Response) {
    const db = getDb();
    try {
      const rows = await db.all('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC', req.user.id);
      const mapped = rows.map((r: any) => ({
        id: r.id,
        type: r.type,
        subject: r.title,
        message: r.message,
        status: r.status === 'unread' ? 'En attente' : 'Traité',
        rh_response: r.status !== 'unread' ? 'Votre demande a été traitée par les RH.' : null,
        created_at: r.created_at
      }));
      res.json(mapped);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * POST /api/me/requests
   */
  async postRequest(req: any, res: Response) {
    const db = getDb();
    const { subject, message, type } = req.body;
    try {
      await db.run(
        'INSERT INTO notifications (user_id, title, message, type, status) VALUES (?, ?, ?, ?, "unread")',
        [req.user.id, subject, message, type]
      );
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
};
