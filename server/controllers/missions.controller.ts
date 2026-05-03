import { Response } from 'express';
import { getDb } from '../config/database.js';

/**
 * Calcule les frais de mission selon les normes algériennes officielles.
 * Note: Logique extraite de server.ts — pas de modification.
 */
function calculerFraisMission(zone: string, categorieStr: string | number, nbJours: number, nbNuits: number) {
  const cat = parseInt(String(categorieStr)) || 1;
  let repasJour = 0;
  let hebergNuit = 0;

  if (zone === 'SUD') {
    repasJour = cat >= 15 ? 1600 : 1000;
    hebergNuit = cat >= 15 ? 6400 : 4000;
  } else {
    if (cat >= 15) { repasJour = 1600; hebergNuit = 6400; }
    else if (cat >= 11) { repasJour = 800; hebergNuit = 3200; }
    else { repasJour = 600; hebergNuit = 2400; }
  }

  const totalRepas = repasJour * nbJours;
  const totalHeberg = hebergNuit * nbNuits;
  return { repasJour, hebergNuit, totalRepas, totalHeberg, totalGeneral: totalRepas + totalHeberg };
}

/**
 * Contrôleur Ordres de Mission
 */
export const MissionsController = {
  async list(req: any, res: Response) {
    try {
      const db = getDb();
      const rows = await db.all(`
        SELECT om.*, e.first_name, e.last_name, e.matricule, e.grade, e.category, e.service,
               u.full_name as created_by_name
        FROM ordres_mission om
        LEFT JOIN employees e ON om.employee_id = e.id
        LEFT JOIN users u ON om.created_by = u.id
        ORDER BY om.created_at DESC
      `);
      res.json(rows || []);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  async create(req: any, res: Response) {
    const m = req.body;
    const db = getDb();
    try {
      const year = new Date().getFullYear();
      const last = await db.get(`SELECT COUNT(*) as cnt FROM ordres_mission WHERE numero LIKE 'OM-${year}-%'`);
      const seq = String((last?.cnt || 0) + 1).padStart(4, '0');
      const numero = `OM-${year}-${seq}`;

      const emp = await db.get('SELECT category FROM employees WHERE id=?', m.employee_id);
      const category = emp?.category || m.category || 1;
      const nbJours = m.nb_jours || 1;
      const nbNuits = m.nb_nuits !== undefined ? m.nb_nuits : Math.max(0, nbJours - 1);
      const frais = calculerFraisMission(m.zone || 'NORD', category, nbJours, nbNuits);

      const result = await db.run(`
        INSERT INTO ordres_mission (
          numero, employee_id, objet, destination, zone, date_depart, date_retour,
          nb_jours, nb_nuits, indemnite_repas_jour, indemnite_hebergement_nuit,
          total_repas, total_hebergement, total_general, statut, created_by
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        numero, m.employee_id, m.objet, m.destination, m.zone || 'NORD',
        m.date_depart, m.date_retour, nbJours, nbNuits,
        frais.repasJour, frais.hebergNuit, frais.totalRepas, frais.totalHeberg, frais.totalGeneral,
        m.statut || 'brouillon', req.user.id
      );

      res.json({ id: result.lastID, numero, ...frais });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  async getById(req: any, res: Response) {
    try {
      const db = getDb();
      const row = await db.get(`
        SELECT om.*, e.first_name, e.last_name, e.matricule, e.grade, e.category, e.service, e.position
        FROM ordres_mission om
        LEFT JOIN employees e ON om.employee_id = e.id
        WHERE om.id=?`, req.params.id
      );
      if (!row) return res.status(404).json({ error: 'Mission non trouvée' });
      res.json(row);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  async updateStatut(req: any, res: Response) {
    const { statut, rejection_reason } = req.body;
    const db = getDb();
    try {
      const validStatuts = ['brouillon', 'en_attente', 'valide', 'rejete', 'rembourse'];
      if (!validStatuts.includes(statut)) return res.status(400).json({ error: 'Statut invalide' });

      if (statut === 'valide') {
        await db.run(
          'UPDATE ordres_mission SET statut=?, validated_by=?, updated_at=CURRENT_TIMESTAMP WHERE id=?',
          statut, req.user.id, req.params.id
        );
        const mission = await db.get('SELECT * FROM ordres_mission WHERE id=?', req.params.id);
        if (mission) {
          await db.run(
            `INSERT INTO journal_tresorerie (date, operation, categorie, montant, reference_id, reference_type, created_by)
             VALUES (date('now'), ?, 'Frais de mission', ?, ?, 'ordre_mission', ?)`,
            `Mission ${mission.numero} — ${mission.destination}`,
            -Math.abs(mission.total_general), mission.id, req.user.id
          );
        }
      } else if (statut === 'rejete') {
        await db.run(
          'UPDATE ordres_mission SET statut=?, rejected_by=?, rejection_reason=?, updated_at=CURRENT_TIMESTAMP WHERE id=?',
          statut, req.user.id, rejection_reason || null, req.params.id
        );
      } else {
        await db.run('UPDATE ordres_mission SET statut=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', statut, req.params.id);
      }

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  async calculFrais(req: any, res: Response) {
    const { zone, category, nb_jours, nb_nuits } = req.body;
    const frais = calculerFraisMission(zone || 'NORD', category || 1, nb_jours || 1, nb_nuits || 0);
    res.json(frais);
  },
};
