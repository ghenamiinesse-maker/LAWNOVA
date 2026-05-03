import { Response } from 'express';
import { getDb } from '../config/database.js';

/**
 * Contrôleur Paramètres
 * Gère la configuration de l'entreprise et les réglages système.
 */
export const SettingsController = {
  /**
   * GET /api/settings/company
   */
  async getCompany(req: any, res: Response) {
    try {
      const db = getDb();
      const row = await db.get('SELECT * FROM company_settings WHERE id = 1');
      res.json(row || { wilaya: 'NAAMA', organisme_nom: '', ordonnateur_adresse: '', rib_emetteur: '' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  /**
   * POST /api/settings/company
   */
  async updateCompany(req: any, res: Response) {
    const { wilaya, organisme_nom, ordonnateur_adresse, rib_emetteur } = req.body;
    try {
      const db = getDb();
      await db.run(
        `INSERT INTO company_settings (id, wilaya, organisme_nom, ordonnateur_adresse, rib_emetteur)
         VALUES (1, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           wilaya=excluded.wilaya,
           organisme_nom=excluded.organisme_nom,
           ordonnateur_adresse=excluded.ordonnateur_adresse,
           rib_emetteur=excluded.rib_emetteur`,
        wilaya, organisme_nom, ordonnateur_adresse, rib_emetteur
      );
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
};
