import { Response } from 'express';
import { getDb } from '../config/database.js';

/**
 * Contrôleur Notifications
 */
export const NotificationsController = {
  /**
   * GET /api/notifications
   */
  async list(req: any, res: Response) {
    try {
      const db = getDb();
      const list = await db.all('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50');
      res.json(list);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * POST /api/notifications
   */
  async create(req: any, res: Response) {
    const { user_id, type, title, message } = req.body;
    try {
      const db = getDb();
      await db.run(
        'INSERT INTO notifications (user_id, type, title, message) VALUES (?, ?, ?, ?)',
        [user_id || req.user.id, type, title, message]
      );
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * PATCH /api/notifications/:id/read
   */
  async markAsRead(req: any, res: Response) {
    try {
      const db = getDb();
      await db.run('UPDATE notifications SET status = "read" WHERE id = ?', [req.params.id]);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
};
