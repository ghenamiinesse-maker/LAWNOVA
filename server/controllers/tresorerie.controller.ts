import { Response } from 'express';
import { getDb } from '../config/database.js';
import { PdfService } from '../services/PdfService.js';
import { AuditService } from '../services/AuditService.js';

/**
 * Contrôleur Trésorerie
 * Gère les rapports de paie, avis de virement et journal de trésorerie.
 */
export const TresorerieController = {
  async getReports(req: any, res: Response) {
    const { mois, annee } = req.query;
    try {
      const db = getDb();
      const rows = await db.all('SELECT * FROM rapports_paie WHERE mois=? AND annee=?', mois, annee);
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  async recalculate(req: any, res: Response) {
    const { mois, annee } = req.body;
    if (!mois || !annee) return res.status(400).json({ error: 'Mois et année requis' });
    const db = getDb();

    try {
      await db.run("DELETE FROM rapports_paie WHERE mois=? AND annee=? AND statut='en_attente'", mois, annee);

      const [ccpData, banqueData, cnasData, irgData] = await Promise.all([
        db.get(`SELECT COALESCE(SUM(p.net_salary),0) as total, COUNT(*) as agents FROM payroll p JOIN employees e ON p.employee_id=e.id WHERE p.month=? AND p.year=? AND e.payment_method='CCP' AND e.is_active=1`, mois, annee),
        db.get(`SELECT COALESCE(SUM(p.net_salary),0) as total, COUNT(*) as agents FROM payroll p JOIN employees e ON p.employee_id=e.id WHERE p.month=? AND p.year=? AND e.payment_method='BANQUE' AND e.is_active=1`, mois, annee),
        db.get(`SELECT COALESCE(SUM(p.cnas),0) as total, COUNT(DISTINCT p.employee_id) as agents FROM payroll p JOIN employees e ON p.employee_id=e.id WHERE p.month=? AND p.year=? AND e.is_active=1`, mois, annee),
        db.get(`SELECT COALESCE(SUM(p.irg),0) as total, COUNT(DISTINCT p.employee_id) as agents FROM payroll p JOIN employees e ON p.employee_id=e.id WHERE p.month=? AND p.year=? AND e.is_active=1`, mois, annee),
      ]);

      const reports = [
        { type: 'CCP',    total: ccpData?.total   || 0, agents: ccpData?.agents   || 0 },
        { type: 'BANQUE', total: banqueData?.total || 0, agents: banqueData?.agents || 0 },
        { type: 'CNAS',   total: cnasData?.total  || 0, agents: cnasData?.agents  || 0 },
        { type: 'IRG',    total: irgData?.total   || 0, agents: irgData?.agents   || 0 },
      ];

      for (const r of reports) {
        await db.run(
          `INSERT INTO rapports_paie (mois, annee, type_rapport, montant_total, nombre_agents, statut, genere_par, date_generation)
           VALUES (?,?,?,?,?,'en_attente',?,CURRENT_TIMESTAMP)
           ON CONFLICT(mois, annee, type_rapport) DO UPDATE SET
             montant_total=excluded.montant_total, nombre_agents=excluded.nombre_agents,
             statut=CASE WHEN statut='en_attente' THEN 'en_attente' ELSE statut END,
             genere_par=excluded.genere_par, date_generation=excluded.date_generation`,
          mois, annee, r.type, r.total, r.agents, req.user.id
        );
      }

      const inserted = await db.all('SELECT * FROM rapports_paie WHERE mois=? AND annee=?', mois, annee);
      res.json({ success: true, rapports: inserted });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  async verifyAndSend(req: any, res: Response) {
    const { rapport_id, rib_debiteur, observations } = req.body;
    if (!rapport_id) return res.status(400).json({ error: 'rapport_id requis' });
    const db = getDb();

    try {
      await db.run(
        "UPDATE rapports_paie SET statut='verifie', verifie_par=?, date_verification=CURRENT_TIMESTAMP, observations=? WHERE id=?",
        req.user.id, observations || null, rapport_id
      );

      const rapport = await db.get('SELECT * FROM rapports_paie WHERE id=?', rapport_id);
      if (!rapport) return res.status(404).json({ error: 'Rapport non trouvé' });

      const benef = await db.get(
        'SELECT * FROM beneficiaires_fixes WHERE type=?',
        ['CCP', 'BANQUE'].includes(rapport.type_rapport) ? rapport.type_rapport : 'CCP'
      );

      const settings = await db.get('SELECT * FROM company_settings WHERE id=1');

      const pdfInfo = await PdfService.generateAvisVirement({
        mois: rapport.mois,
        annee: rapport.annee,
        type: rapport.type_rapport,
        rib_debiteur: rib_debiteur || settings?.rib_emetteur || '008 0001234567890 01',
        montant_chiffres: rapport.montant_total || 0,
        nombre_agents: rapport.nombre_agents,
        cf: benef?.cf || '',
        beneficiaire_nom: benef?.nom_ar || rapport.type_rapport,
        beneficiaire_adresse: benef?.adresse || 'ALGÉRIE',
        rib_beneficiaire: benef?.rib || '',
        wilaya: settings?.wilaya || 'NAAMA',
        ordonnateur_nom: settings?.organisme_nom,
      });

      const result = await db.run(
        `INSERT INTO avis_virement (
           rapport_id, mois, annee, rib_debiteur, beneficiaire_type,
           beneficiaire_cf, beneficiaire_nom, beneficiaire_adresse, beneficiaire_rib,
           montant_chiffres, montant_lettres, statut, genere_par, pdf_path
         ) VALUES (?,?,?,?,?,?,?,?,?,?,?,'envoye',?,?)`,
        rapport.id, rapport.mois, rapport.annee, rib_debiteur, rapport.type_rapport,
        benef?.cf, benef?.nom_ar || rapport.type_rapport, benef?.adresse || 'ALGÉRIE', benef?.rib,
        pdfInfo.montant_chiffres || rapport.montant_total, pdfInfo.montant_lettres,
        req.user.id, pdfInfo.pdf_path
      );

      await db.run('UPDATE rapports_paie SET statut="vire" WHERE id=?', rapport.id);
      await db.run('UPDATE avis_virement SET date_envoi=CURRENT_TIMESTAMP WHERE id=?', result.lastID);

      await db.run(
        `INSERT INTO journal_tresorerie (date, operation, type, categorie, montant, reference_id, reference_type, created_by)
         VALUES (date('now'), ?, 'DEPENSE', 'Salaires et Cotisations', ?, ?, 'avis_virement', ?)`,
        `Virement ${rapport.type_rapport} - ${rapport.mois}/${rapport.annee}`,
        -Math.abs(rapport.montant_total), result.lastID, req.user.id
      );

      await AuditService.log(req.user.id, 'VIREMENT_SEND', `rapport_id=${rapport_id} type=${rapport.type_rapport}`);
      res.json({ success: true, avis_id: result.lastID, pdf_path: pdfInfo.pdf_path });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  async getJournal(req: any, res: Response) {
    try {
      const db = getDb();
      const rows = await db.all('SELECT * FROM journal_tresorerie ORDER BY date DESC, id DESC LIMIT 100');
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  async getAvis(req: any, res: Response) {
    try {
      const db = getDb();
      const rows = await db.all('SELECT * FROM avis_virement ORDER BY date_generation DESC');
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },
};
