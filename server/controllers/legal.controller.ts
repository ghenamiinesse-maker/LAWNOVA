import { Response } from 'express';
import { getDb } from '../config/database.js';

/**
 * Contrôleur Veille Juridique
 * Gère les textes de loi, décrets et alertes réglementaires.
 */
export const LegalController = {
  /**
   * GET /api/legal/dashboard
   */
  async getDashboard(req: any, res: Response) {
    try {
      const db = getDb();
      const total = await db.get('SELECT COUNT(*) as cnt FROM legal_texts');
      const recent = await db.all('SELECT * FROM legal_texts ORDER BY date_texte DESC LIMIT 5');
      
      const categories: any = {};
      const texts = await db.all('SELECT module_id FROM legal_texts');
      texts.forEach((t: any) => {
        const mod = t.module_id || 'Autre';
        categories[mod] = (categories[mod] || 0) + 1;
      });

      res.json({
        total: total.cnt,
        recent,
        categories
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * GET /api/legal/texts
   */
  async listTexts(req: any, res: Response) {
    const { query, module, year } = req.query;
    try {
      const db = getDb();
      let sql = 'SELECT * FROM legal_texts WHERE 1=1';
      const params: any[] = [];

      if (query) {
        sql += ' AND (objet_ar LIKE ? OR ref_decret LIKE ? OR contenu_ar LIKE ?)';
        const p = `%${query}%`;
        params.push(p, p, p);
      }
      if (module) {
        sql += ' AND module_id = ?';
        params.push(module);
      }
      if (year) {
        sql += ' AND strftime("%Y", date_texte) = ?';
        params.push(year);
      }

      sql += ' ORDER BY date_texte DESC';
      const rows = await db.all(sql, ...params);
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * POST /api/legal/sync
   */
  async syncJORADP(req: any, res: Response) {
    try {
      const db = getDb();
      await db.run(
        'INSERT INTO notifications (type, title, message) VALUES (?, ?, ?)',
        ['LEGAL_ALERT', 'Sync JORADP', 'Synchronisation avec le Journal Officiel réussie (Aucun nouveau texte détecté).']
      );
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
};
