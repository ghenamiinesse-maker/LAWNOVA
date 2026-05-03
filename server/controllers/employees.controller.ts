import { Response } from 'express';
import { getDb } from '../config/database.js';
import { CryptoService } from '../services/CryptoService.js';
import { AuditService } from '../services/AuditService.js';

// Champs sensibles à chiffrer avant insertion
const SENSITIVE_FIELDS = ['rib', 'ccp_number', 'bank_account'] as const;

/**
 * Chiffre les champs bancaires d'un objet employé.
 */
function encryptSensitiveFields(data: any): any {
  const encrypted = { ...data };
  for (const field of SENSITIVE_FIELDS) {
    if (encrypted[field] && !CryptoService.isEncrypted(encrypted[field])) {
      encrypted[field] = CryptoService.encrypt(encrypted[field]);
    }
  }
  return encrypted;
}

/**
 * Déchiffre les champs bancaires d'un objet employé.
 */
function decryptSensitiveFields(data: any): any {
  const decrypted = { ...data };
  for (const field of SENSITIVE_FIELDS) {
    if (decrypted[field] && CryptoService.isEncrypted(decrypted[field])) {
      try {
        decrypted[field] = CryptoService.decrypt(decrypted[field]);
      } catch {
        decrypted[field] = null; // Donnée corrompue
      }
    }
  }
  return decrypted;
}

/**
 * Contrôleur Employés (RH)
 * Gère le CRUD des agents avec pagination et chiffrement des données bancaires.
 */
export const EmployeesController = {
  /**
   * GET /api/employees?page=&limit=&search=
   * Réponse paginée : { data: [], pagination: {} }
   */
  async list(req: any, res: Response) {
    const db = getDb();
    const { page, limit, offset } = req.pagination;
    const search = (req.query.search as string) || '';
    const like = `%${search}%`;

    try {
      const [rows, countRow] = await Promise.all([
        db.all(
          `SELECT * FROM employees
           WHERE is_active = 1
             AND (last_name LIKE ? OR matricule LIKE ? OR first_name LIKE ?)
           ORDER BY last_name ASC
           LIMIT ? OFFSET ?`,
          like, like, like, limit, offset
        ),
        db.get(
          `SELECT COUNT(*) as count FROM employees
           WHERE is_active = 1
             AND (last_name LIKE ? OR matricule LIKE ? OR first_name LIKE ?)`,
          like, like, like
        )
      ]);

      const total = countRow?.count || 0;
      const decryptedRows = rows.map(decryptSensitiveFields);

      res.json({
        data: decryptedRows,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * GET /api/employees/all — Retourne tous les agents sans pagination
   * (Compatibilité avec les exports, calculs de masse, etc.)
   */
  async listAll(req: any, res: Response) {
    try {
      const db = getDb();
      const rows = await db.all('SELECT * FROM employees WHERE is_active = 1 ORDER BY last_name ASC');
      res.json(rows.map(decryptSensitiveFields));
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * GET /api/employees/:id
   */
  async getById(req: any, res: Response) {
    try {
      const db = getDb();
      const row = await db.get('SELECT * FROM employees WHERE id = ?', req.params.id);
      if (!row) return res.status(404).json({ error: 'Agent non trouvé' });
      await AuditService.logDataAccess(req.user.id, 'employee', req.params.id);
      res.json(decryptSensitiveFields(row));
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * POST /api/employees/full
   */
  async create(req: any, res: Response) {
    const e = encryptSensitiveFields(req.body);
    const db = getDb();

    try {
      const result = await db.run(
        `INSERT INTO employees (
          matricule, first_name, last_name, first_name_ar, last_name_ar, full_name_ar,
          birth_date, birth_place, gender, address, phone, email_perso,
          recruitment_date, service, sector, grade, category, category_subdivision,
          echelon, base_salary, ccp_number, payment_method, is_active,
          marital_status, family_status, children_count, dependent_children_count,
          bank_name, bank_account, bank_agency_code, folio, post,
          job_type, indice_minimal, points_echelon, years_of_service,
          contract_type, contract_start, contract_end,
          indemnities_config, ref_salary, is_part_time, hours_worked, hours_total,
          elu_post, mutuelle, social_services, has_single_salary_allowance
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          e.matricule, e.first_name, e.last_name, e.first_name_ar, e.last_name_ar, e.full_name_ar,
          e.birth_date, e.birth_place, e.gender, e.address, e.phone, e.email || e.email_perso,
          e.recruitment_date, e.service, e.sector, e.grade, e.category, e.category_subdivision || 1,
          e.echelon, e.base_salary || 0, e.ccp_number || e.rib, e.payment_method || 'CCP', 1,
          e.marital_status || 'Célibataire', e.family_status || 'Célibataire', e.children_count || 0, e.dependent_children_count || 0,
          e.bank_name, e.bank_account, e.bank_agency_code, e.folio || '901', e.post,
          e.job_type || 'Poste normal', e.indice_minimal || 0, e.points_echelon || 0, e.years_of_service || 0,
          e.contract_type || 'Titulaire', e.contract_start, e.contract_end,
          e.indemnities_config || '{}', e.ref_salary || e.base_salary || 0, e.is_part_time || 0, e.hours_worked || 173.33, e.hours_total || 173.33,
          e.elu_post, e.mutuelle || 0, e.social_services || 0, e.has_single_salary_allowance || 0
        ]
      );
      await AuditService.log(req.user.id, 'EMPLOYEE_CREATE', `matricule=${e.matricule}`);
      res.json({ id: result.lastID });
    } catch (error: any) {
      console.error('Erreur SQL (Insert Employee):', error.message);
      res.status(500).json({ error: `Erreur SQL : ${error.message}` });
    }
  },

  /**
   * PUT /api/employees/:id/full
   */
  async update(req: any, res: Response) {
    const e = encryptSensitiveFields(req.body);
    const db = getDb();

    try {
      await db.run(
        `UPDATE employees SET
          matricule=?, first_name=?, last_name=?, first_name_ar=?, last_name_ar=?, full_name_ar=?,
          birth_date=?, birth_place=?, gender=?, address=?, phone=?, email_perso=?,
          recruitment_date=?, service=?, sector=?, grade=?, category=?, category_subdivision=?,
          echelon=?, base_salary=?, ccp_number=?, payment_method=?, is_active=?,
          marital_status=?, family_status=?, children_count=?, dependent_children_count=?,
          bank_name=?, bank_account=?, bank_agency_code=?, folio=?, post=?,
          job_type=?, indice_minimal=?, points_echelon=?, years_of_service=?,
          contract_type=?, contract_start=?, contract_end=?,
          indemnities_config=?, ref_salary=?, is_part_time=?, hours_worked=?, hours_total=?,
          elu_post=?, mutuelle=?, social_services=?, has_single_salary_allowance=?
        WHERE id=?`,
        [
          e.matricule, e.first_name, e.last_name, e.first_name_ar, e.last_name_ar, e.full_name_ar,
          e.birth_date, e.birth_place, e.gender, e.address, e.phone, e.email || e.email_perso,
          e.recruitment_date, e.service, e.sector, e.grade, e.category, e.category_subdivision || 1,
          e.echelon, e.base_salary || 0, e.ccp_number || e.rib, e.payment_method || 'CCP', e.is_active !== undefined ? e.is_active : 1,
          e.marital_status || 'Célibataire', e.family_status || 'Célibataire', e.children_count || 0, e.dependent_children_count || 0,
          e.bank_name, e.bank_account, e.bank_agency_code, e.folio || '901', e.post,
          e.job_type || 'Poste normal', e.indice_minimal || 0, e.points_echelon || 0, e.years_of_service || 0,
          e.contract_type || 'Titulaire', e.contract_start, e.contract_end,
          e.indemnities_config || '{}', e.ref_salary || e.base_salary || 0, e.is_part_time || 0, e.hours_worked || 173.33, e.hours_total || 173.33,
          e.elu_post, e.mutuelle || 0, e.social_services || 0, e.has_single_salary_allowance || 0,
          req.params.id
        ]
      );
      await AuditService.log(req.user.id, 'EMPLOYEE_UPDATE', `id=${req.params.id}`);
      res.json({ success: true });
    } catch (error: any) {
      console.error('Erreur SQL (Update Employee):', error.message);
      res.status(500).json({ error: `Erreur SQL : ${error.message}` });
    }
  },

  /**
   * GET /api/employees/:id/absences-injustifiees
   */
  async getUnjustifiedAbsences(req: any, res: Response) {
    const { id } = req.params;
    const db = getDb();
    try {
      const row = await db.get(
        "SELECT SUM(days_count) as total FROM absences WHERE employee_id = ? AND type = 'Absence injustifiée'",
        id
      );
      res.json({ total: row?.total || 0 });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },
};
