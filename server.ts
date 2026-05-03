import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import PDFDocument from 'pdfkit';
import { calculerIRG } from './src/utils/calculIRG';
import { calculerPaieComplete } from './src/utils/calculPaie';
import { UAParser } from 'ua-parser-js';

dotenv.config();
const __dirname = path.resolve();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const SECRET_KEY = process.env.JWT_SECRET || 'lawnova-secret-key-2026';

// Helper function for Auth
const authenticate = (req: any, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Accès non autorisé' });

  jwt.verify(token, SECRET_KEY, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: 'Session expirée' });
    req.user = user;
    next();
  });
};

const requireRole = (...roles: string[]) => {
  return (req: any, res: Response, next: NextFunction) => {
    const rawRole = req.user.role || '';
    const r = rawRole.replace(/Service |Responsable |Chef de |Directeur | /g, '');
    const normalizedAllowed = roles.map(role => role.replace(/Service |Responsable |Chef de |Directeur | /g, ''));
    
    const isAdmin = r === 'Admin' || r === 'Administrateur';
    if (!normalizedAllowed.includes(r) && !isAdmin) {
      console.log(`Access Denied: Role "${req.user.role}" (normalized: "${r}") attempted access to route requiring [${roles.join(', ')}]`);
      return res.status(403).json({ error: 'Droits insuffisants' });
    }
    next();
  };
};

const limiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 100,
  message: { error: 'Trop de requêtes, réessayez plus tard.' }
});
app.use('/api', limiter);

let db: any;

// Helper for schema migrations
async function addColIfMissing(table: string, col: string, type: string) {
  try {
    const cols = await db.all(`PRAGMA table_info(${table})`);
    if (cols && !cols.find((c: any) => c.name === col)) {
      await db.run(`ALTER TABLE ${table} ADD COLUMN ${col} ${type}`);
      console.log(`✅ ADDED COLUMN ${col} to ${table}`);
    }
  } catch (e) {
    if (e.message && e.message.includes("no such table")) return;
    console.error(`Erreur ADD COLUMN ${table}.${col}:`, e);
  }
}

(async () => {
  try {
    db = await open({
    filename: 'erp-dz.db',
    driver: sqlite3.Database
  });

  console.log('✅ Base de données SQLite connectée');

  // Initialization of Tables
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE, password TEXT, role TEXT, full_name TEXT,
      is_active INTEGER DEFAULT 1, failed_attempts INTEGER DEFAULT 0,
      locked_until DATETIME, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS company_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1), -- Single row
      wilaya TEXT, organisme_nom TEXT, ordonnateur_adresse TEXT, rib_emetteur TEXT
    );

    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      matricule TEXT UNIQUE,
      first_name TEXT,
      last_name TEXT,
      first_name_ar TEXT,
      last_name_ar TEXT,
      birth_date DATE,
      birth_place TEXT,
      gender TEXT,
      address TEXT,
      phone TEXT,
      email TEXT,
      recruitment_date DATE,
      position TEXT,
      service TEXT,
      category TEXT,
      section TEXT,
      grade TEXT,
      echelon INTEGER DEFAULT 0,
      base_salary REAL DEFAULT 0,
      iep_rate REAL DEFAULT 0,
      has_family_allowance INTEGER DEFAULT 0,
      children_count INTEGER DEFAULT 0,
      rib TEXT,
      payment_method TEXT DEFAULT 'CCP',
      is_active INTEGER DEFAULT 1,
      photo_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS rapports_paie (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mois INTEGER NOT NULL,
      annee INTEGER NOT NULL,
      type_rapport TEXT NOT NULL CHECK(type_rapport IN ('CCP','BANQUE','CNAS','IRG')),
      montant_total REAL NOT NULL,
      nombre_agents INTEGER,
      statut TEXT DEFAULT 'en_attente' CHECK(statut IN ('en_attente','verifie','rejete','vire')),
      genere_par INTEGER,
      verifie_par INTEGER,
      date_generation DATETIME DEFAULT CURRENT_TIMESTAMP,
      date_verification DATETIME,
      observations TEXT,
      UNIQUE(mois, annee, type_rapport),
      FOREIGN KEY(genere_par) REFERENCES users(id),
      FOREIGN KEY(verifie_par) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS avis_virement (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rapport_id INTEGER,
      mois INTEGER,
      annee INTEGER,
      beneficiaire_type TEXT,
      beneficiaire_cf TEXT,
      beneficiaire_nom TEXT,
      beneficiaire_adresse TEXT,
      beneficiaire_rib TEXT,
      rib_debiteur TEXT,
      montant_chiffres REAL,
      montant_lettres TEXT,
      libelle_operation TEXT,
      statut TEXT DEFAULT 'brouillon',
      pdf_path TEXT,
      genere_par INTEGER,
      date_generation DATETIME DEFAULT CURRENT_TIMESTAMP,
      date_envoi DATETIME,
      FOREIGN KEY(rapport_id) REFERENCES rapports_paie(id),
      FOREIGN KEY(genere_par) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
       id INTEGER PRIMARY KEY AUTOINCREMENT,
       user_id INTEGER,
       action TEXT,
       target TEXT,
       timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
       FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS absences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER,
      type TEXT,
      start_date DATE,
      end_date DATE,
      days_count REAL,
      statut TEXT DEFAULT 'en_attente',
      manager_status TEXT DEFAULT 'En attente',
      rh_status TEXT DEFAULT 'En attente',
      reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(employee_id) REFERENCES employees(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      type TEXT,
      title TEXT,
      message TEXT,
      status TEXT DEFAULT 'unread',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS biometric_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER,
      timestamp DATETIME,
      type TEXT,
      FOREIGN KEY(employee_id) REFERENCES employees(id)
    );

    CREATE TABLE IF NOT EXISTS beneficiaires_fixes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT UNIQUE,
      nom_ar TEXT,
      adresse TEXT,
      cf TEXT,
      rib TEXT
    );

    CREATE TABLE IF NOT EXISTS legal_texts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title_fr TEXT,
      title_ar TEXT,
      text_number TEXT UNIQUE,
      text_type TEXT,
      category TEXT,
      ministry TEXT,
      publication_date DATE,
      effective_date DATE,
      joradp_number TEXT,
      joradp_page TEXT,
      source_url TEXT,
      summary_fr TEXT,
      summary_ar TEXT,
      impact TEXT,
      full_text TEXT,
      abrogates TEXT,
      is_important INTEGER DEFAULT 0,
      is_auto_update INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      date_texte DATE,
      objet_ar TEXT,
      contenu_ar TEXT,
      impact_fields TEXT,
      module_id TEXT,
      statut TEXT DEFAULT 'Sari',
      ref_decret TEXT,
      approval_stage TEXT DEFAULT NULL,   -- NULL = already integrated; 'ANALYZED' = new AI proposal pending validation
      rh_comment TEXT,
      comptable_comment TEXT,
      admin_comment TEXT,
      rh_user_id INTEGER,
      comptable_user_id INTEGER,
      admin_user_id INTEGER,
      rh_approved_at DATETIME,
      comptable_approved_at DATETIME,
      admin_approved_at DATETIME,
      simulated_net_before REAL,
      simulated_net_after REAL
    );

    CREATE TABLE IF NOT EXISTS system_parameters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE,
      value TEXT,
      description TEXT,
      category TEXT,
      origin_legal_text_id INTEGER,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(origin_legal_text_id) REFERENCES legal_texts(id)
    );

    CREATE TABLE IF NOT EXISTS system_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      role TEXT,
      action TEXT,
      details TEXT,
      previous_value TEXT,
      new_value TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS journal_tresorerie (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date DATE DEFAULT (date('now')),
      operation TEXT,
      type TEXT DEFAULT 'DEPENSE',
      categorie TEXT,
      montant REAL,
      reference_id INTEGER,
      reference_type TEXT,
      created_by INTEGER,
      status TEXT DEFAULT 'CONFIRMÉ',
      FOREIGN KEY(created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS synced_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT,
      month INTEGER,
      year INTEGER,
      label TEXT,
      amount REAL,
      source_link TEXT,
      status TEXT DEFAULT 'SYNCHRONISÉ',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS grades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      folio TEXT,
      name TEXT,
      legal_text_id INTEGER,
      FOREIGN KEY(legal_text_id) REFERENCES legal_texts(id)
    );

    CREATE TABLE IF NOT EXISTS connection_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      nom_complet TEXT,
      role TEXT,
      email TEXT,
      ip_address TEXT,
      location TEXT,
      device_type TEXT,
      browser_name TEXT,
      browser_version TEXT,
      os_name TEXT,
      os_version TEXT,
      statut TEXT DEFAULT 'Réussie',
      login_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      logout_at DATETIME,
      heartbeat_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      failed_attempts INTEGER DEFAULT 0,
      auth_method TEXT DEFAULT 'Email+MDP',
      modules_visited TEXT DEFAULT '[]',
      entreprise_id INTEGER DEFAULT 1,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);

  console.log('✅ Tables initialisées');
  
  // Ensure the unique index for rapports_paie exists (for recalculate ON CONFLICT)
  try {
    await db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_rapports_paie_period ON rapports_paie(mois, annee, type_rapport)');
  } catch (e) {
    console.warn('⚠️ Note: Index unique rapports_paie déjà existant');
  }

  // Seed default beneficiaries if empty
  const count = await db.get('SELECT COUNT(*) as count FROM beneficiaires_fixes');
  if (count.count === 0) {
    await db.run("INSERT INTO beneficiaires_fixes (type, nom_ar, adresse, cf, rib) VALUES ('CCP', 'بريد الجزائر', 'الجزائر العاصمة', '00012345', '007 9999900001 92')");
    await db.run("INSERT INTO beneficiaires_fixes (type, nom_ar, adresse, cf, rib) VALUES ('BANQUE', 'بنك الجزائر الخارجي', 'الجزائر', '00067890', '001 2222200001 11')");
  }

  // Seed System Parameters if empty (Base values)
  const paramCount = await db.get('SELECT COUNT(*) as count FROM system_parameters');
  if (paramCount.count === 0) {
    const defaultParams = [
      { key: 'VALEUR_POINT_INDICIAIRE', value: '45', description: 'Valeur du point indiciaire pour calcul de base', category: 'Salaires' },
      { key: 'SNMG_MENSUEL', value: '20000', description: 'Salaire National Minimum Garanti', category: 'Salaires' },
      { key: 'TAUX_CNAS', value: '0.09', description: 'Taux CNAS Part Ouvrière (9%)', category: 'Retenues' },
      { key: 'TAUX_CNAS_PATRONALE', value: '0.26', description: 'Taux CNAS Part Patronale (26%)', category: 'Charges' }
    ];
    for (const p of defaultParams) {
      await db.run(
        'INSERT INTO system_parameters (key, value, description, category) VALUES (?, ?, ?, ?)',
        [p.key, p.value, p.description, p.category]
      );
    }
    console.log('✅ Paramètres système initialisés');
  }

  // Seed Legal Texts if empty
  const legalCount = await db.get('SELECT COUNT(*) as count FROM legal_texts');
  if (legalCount.count <= 2) {
    const texts = [
      {
        text_number: '79-24',
        ref_decret: 'JO-11-2024',
        publication_date: '2024-02-08',
        title_fr: 'Décret exécutif n° 79-24 - Frais de Mission',
        title_ar: 'المرسوم التنفيذي رقم 79-24 - مصاريف المهمات',
        summary_fr: 'Indemnités de mission (Repas, Hébergement)',
        summary_ar: 'التعويض عن مصاريف المهمات',
        source_url: 'https://www.joradp.dz/FTP/jo-arabe/2024/A2024011.pdf',
        impact_fields: JSON.stringify({
          rates: {
            'C1_10': { meal: 1200, hotel: 2400, per_diem: 1200, hotel_wilaya: 1200, hotel_hors_wilaya: 2400, transport_km: 15 },
            'C11_PLUS': { meal: 1600, hotel: 3200, per_diem: 1600, hotel_wilaya: 1600, hotel_hors_wilaya: 3200, transport_km: 20 },
            'SUP': { meal: 3200, hotel: 6400, per_diem: 3200, hotel_wilaya: 3200, hotel_hors_wilaya: 6400, transport_km: 25 }
          }
        }),
        category: 'Missions',
        module_id: 'Missions',
        is_important: 1,
        statut: 'Sari'
      },
      {
        text_number: 'INST-01-2026',
        publication_date: '2026-01-05',
        title_fr: 'Instruction n°01 du 05 janvier 2026',
        title_ar: 'تعليمة رقم 01 المؤرخة في 05 جانفي 2026',
        summary_fr: 'Modalités de liquidation des frais de mission 2026',
        summary_ar: 'كيفيات تصفية مصاريف المهمات',
        impact_fields: JSON.stringify({ integrated: false }),
        category: 'Missions',
        module_id: 'Missions',
        is_important: 1,
        statut: 'Sari'
      },
      {
        text_number: '23-149',
        publication_date: '2023-04-15',
        title_fr: 'Décret exécutif n° 23-149 - Nouvelle grille indiciaire',
        title_ar: 'المرسوم التنفيذي رقم 23-149 - الشبكة الاستدلالية الجديدة',
        impact_fields: JSON.stringify({ point_value: 45 }),
        category: 'Salaires',
        module_id: 'Salaires',
        is_important: 1,
        statut: 'Sari'
      },
      {
        text_number: '22-138',
        publication_date: '2022-03-31',
        title_fr: 'Décret exécutif n° 22-138 - Point indiciaire',
        title_ar: 'المرسوم التنفيذي رقم 22-138 - النقطة الاستدلالية',
        category: 'Salaires',
        module_id: 'Salaires',
        is_important: 1,
        statut: 'Sari'
      },
      {
        text_number: 'INST-IEP-2024',
        publication_date: '2024-01-01',
        title_fr: 'Instruction IEP Contractuels (1.4%)',
        title_ar: 'تعليمة الخبرة المهنية للمتعاقدين 1.4%',
        impact_fields: JSON.stringify({ rate: 0.014 }),
        category: 'Salaires',
        module_id: 'Salaires',
        is_important: 1,
        statut: 'Sari'
      }
    ];

    for (const t of texts) {
      await db.run(
        `INSERT OR REPLACE INTO legal_texts (text_number, ref_decret, publication_date, title_fr, title_ar, summary_fr, summary_ar, source_url, impact_fields, category, module_id, is_important, statut)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [t.text_number, t.ref_decret || null, t.publication_date, t.title_fr, t.title_ar, t.summary_fr || '', t.summary_ar || '', t.source_url || '', t.impact_fields || '{}', t.category, t.module_id, t.is_important, t.statut]
      );
    }

    // Seed Grades if empty
    const gradesCount = await db.get('SELECT COUNT(*) as count FROM grades');
    if (gradesCount.count === 0) {
      const g0804 = await db.get("SELECT id FROM legal_texts WHERE ref_decret LIKE '%08-04%'");
      const defaultGrades = [
        { folio: '901', name: 'Administrateur Territorial Principal' },
        { folio: '901', name: 'Administrateur Territorial' },
        { folio: '901', name: 'Ingénieur d\'État en Administration Territoriale' },
        { folio: '902', name: 'Ouvrier Professionnel Niveau 1' },
        { folio: '912TC', name: 'Agent de Service Niveau 1' }
      ];
      for (const g of defaultGrades) {
        await db.run("INSERT INTO grades (folio, name, legal_text_id) VALUES (?, ?, ?)", [g.folio, g.name, g0804?.id || null]);
      }
    }

    // Insert notification for some texts
    await db.run(
      'INSERT INTO notifications (type, title, message) VALUES (?, ?, ?)',
      ['LEGAL_ALERT', 'Veille Juridique', 'Système mis à jour avec les barèmes IRG 2022 et CNAS 2015.']
    );
  }

  // Ensure is_active exists everywhere it might be used
  await addColIfMissing('employees', 'is_active', 'INTEGER DEFAULT 1');
  await addColIfMissing('employees', 'nif', 'TEXT');
  await addColIfMissing('employees', 'ss_number', 'TEXT');
  await addColIfMissing('journal_tresorerie', 'reference_id', 'TEXT');
  await addColIfMissing('journal_tresorerie', 'reference_type', 'TEXT');
  await addColIfMissing('users', 'is_active', 'INTEGER DEFAULT 1');
  
  try {
    await db.run('CREATE UNIQUE INDEX IF NOT EXISTS idx_jt_ref ON journal_tresorerie(reference_id, reference_type)');
  } catch(e) {}
  
  try {
    await db.exec(`CREATE TABLE IF NOT EXISTS indemnities (id INTEGER PRIMARY KEY AUTOINCREMENT, employee_id INTEGER, name TEXT, code TEXT, type TEXT, value REAL, is_active INTEGER DEFAULT 1)`);
    await addColIfMissing('indemnities', 'is_active', 'INTEGER DEFAULT 1');
  } catch (e) {}

  // ── MIGRATIONS TRESORERIE ────────────────────────────────────────────────
  await addColIfMissing('journal_tresorerie', 'type', 'TEXT DEFAULT "DEPENSE"');
  await addColIfMissing('journal_tresorerie', 'reference_id', 'INTEGER');
  await addColIfMissing('journal_tresorerie', 'reference_type', 'TEXT');
  await addColIfMissing('payroll', 'employer_cnas', 'REAL DEFAULT 0');
  await addColIfMissing('payroll', 'custom_indemnities_detail', 'TEXT');
  
  try {
    await db.run('UPDATE payroll SET employer_cnas = cnas_patronal WHERE (employer_cnas = 0 OR employer_cnas IS NULL) AND cnas_patronal > 0');
  } catch (e) {}

  await addColIfMissing('synced_documents', 'source_link', 'TEXT');

  // ── Nouveaux champs pour agents ──────────────────────────────────────────
  await addColIfMissing('employees', 'marital_status', "TEXT DEFAULT 'Célibataire'");
  await addColIfMissing('employees', 'bank_name', 'TEXT');
  await addColIfMissing('employees', 'bank_account', 'TEXT');
  await addColIfMissing('employees', 'bank_agency_code', 'TEXT');
  await addColIfMissing('employees', 'folio', "TEXT DEFAULT '901'");
  await addColIfMissing('employees', 'post', 'TEXT');
  await addColIfMissing('employees', 'sector', 'TEXT');
  await addColIfMissing('employees', 'job_type', "TEXT DEFAULT 'Poste normal'");
  await addColIfMissing('employees', 'indice_minimal', 'INTEGER DEFAULT 0');
  await addColIfMissing('employees', 'points_echelon', 'INTEGER DEFAULT 0');
  await addColIfMissing('employees', 'family_status', "TEXT DEFAULT 'Célibataire'");
  await addColIfMissing('employees', 'dependent_children_count', 'INTEGER DEFAULT 0');
  await addColIfMissing('employees', 'full_name_ar', 'TEXT');
  await addColIfMissing('employees', 'birth_place', 'TEXT');
  await addColIfMissing('employees', 'nationality', "TEXT DEFAULT 'Algérienne'");
  await addColIfMissing('employees', 'indemnities_config', "TEXT DEFAULT '{}'");
  await addColIfMissing('employees', 'ref_salary', 'REAL DEFAULT 0');
  await addColIfMissing('employees', 'years_of_service', 'INTEGER DEFAULT 0');
  await addColIfMissing('employees', 'contract_type', "TEXT DEFAULT 'Titulaire'");
  await addColIfMissing('employees', 'contract_start', 'DATE');
  await addColIfMissing('employees', 'contract_end', 'DATE');

  // ── Table pointage dédié ─────────────────────────────────────────────────
  await db.exec(`
    CREATE TABLE IF NOT EXISTS pointages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      date DATE NOT NULL,
      status TEXT NOT NULL DEFAULT 'PRESENT',
      type TEXT DEFAULT 'MANUEL',
      absence_type TEXT,
      has_justif INTEGER DEFAULT 0,
      observation TEXT,
      validated_by INTEGER,
      validated_by_name TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(employee_id) REFERENCES employees(id),
      FOREIGN KEY(validated_by) REFERENCES users(id),
      UNIQUE(employee_id, date)
    );
  `);

  // ── Table ordres de mission complète ────────────────────────────────────
  await db.exec(`
    CREATE TABLE IF NOT EXISTS ordres_mission (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      numero TEXT UNIQUE,
      employee_id INTEGER,
      objet TEXT,
      destination TEXT,
      zone TEXT DEFAULT 'NORD',
      date_depart DATE,
      date_retour DATE,
      nb_jours INTEGER DEFAULT 1,
      nb_nuits INTEGER DEFAULT 0,
      indemnite_repas_jour REAL DEFAULT 0,
      indemnite_hebergement_nuit REAL DEFAULT 0,
      total_repas REAL DEFAULT 0,
      total_hebergement REAL DEFAULT 0,
      total_general REAL DEFAULT 0,
      statut TEXT DEFAULT 'brouillon',
      created_by INTEGER,
      validated_by INTEGER,
      rejected_by INTEGER,
      rejection_reason TEXT,
      liquidation_json TEXT,
      ordonnateur_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(employee_id) REFERENCES employees(id),
      FOREIGN KEY(created_by) REFERENCES users(id),
      FOREIGN KEY(validated_by) REFERENCES users(id),
      FOREIGN KEY(ordonnateur_id) REFERENCES users(id)
    );
  `);

  console.log('✅ Tables initialisées');

  // ── MIGRATIONS ORDRES DE MISSION (SCHEMA UPDATE) ─────────────────────────
  await addColIfMissing('ordres_mission', 'zone', 'TEXT DEFAULT "NORD"');
  await addColIfMissing('ordres_mission', 'nb_nuits', 'INTEGER DEFAULT 0');
  await addColIfMissing('ordres_mission', 'indemnite_repas_jour', 'REAL DEFAULT 0');
  await addColIfMissing('ordres_mission', 'indemnite_hebergement_nuit', 'REAL DEFAULT 0');
  await addColIfMissing('ordres_mission', 'total_repas', 'REAL DEFAULT 0');
  await addColIfMissing('ordres_mission', 'total_hebergement', 'REAL DEFAULT 0');
  await addColIfMissing('ordres_mission', 'total_general', 'REAL DEFAULT 0');
  await addColIfMissing('ordres_mission', 'numero', 'TEXT UNIQUE');
  
  // ── MIGRATIONS LEGAL TEXTS ─────────────────────────
  await addColIfMissing('legal_texts', 'date_texte', 'DATE');
  await addColIfMissing('legal_texts', 'objet_ar', 'TEXT');
  await addColIfMissing('legal_texts', 'contenu_ar', 'TEXT');
  await addColIfMissing('legal_texts', 'impact_fields', 'TEXT');
  await addColIfMissing('legal_texts', 'ref_decret', 'TEXT');
  await addColIfMissing('legal_texts', 'approval_stage', "TEXT DEFAULT 'ANALYZED'");
  await addColIfMissing('legal_texts', 'rh_comment', 'TEXT');
  await addColIfMissing('legal_texts', 'comptable_comment', 'TEXT');
  await addColIfMissing('legal_texts', 'admin_comment', 'TEXT');
  await addColIfMissing('legal_texts', 'rh_user_id', 'INTEGER');
  await addColIfMissing('legal_texts', 'comptable_user_id', 'INTEGER');
  await addColIfMissing('legal_texts', 'admin_user_id', 'INTEGER');
  await addColIfMissing('legal_texts', 'rh_approved_at', 'DATETIME');
  await addColIfMissing('legal_texts', 'comptable_approved_at', 'DATETIME');
  await addColIfMissing('legal_texts', 'admin_approved_at', 'DATETIME');
  await addColIfMissing('legal_texts', 'simulated_net_before', 'REAL');
  await addColIfMissing('legal_texts', 'simulated_net_after', 'REAL');

  await addColIfMissing('ordres_mission', 'liquidation_json', 'TEXT');
  await addColIfMissing('ordres_mission', 'ordonnateur_id', 'INTEGER');
} catch (error) {
  console.error('❌ Erreur initialisation DB:', error);
}
})();

// --- API NOTIFICATIONS ---
app.get('/api/notifications', authenticate, async (req: any, res: Response) => {
  try {
    const list = await db.all('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50');
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/notifications', authenticate, async (req: any, res: Response) => {
  const { user_id, type, title, message } = req.body;
  try {
    await db.run(
      'INSERT INTO notifications (user_id, type, title, message) VALUES (?, ?, ?, ?)',
      [user_id || req.user.id, type, title, message]
    );
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/notifications/:id/read', authenticate, async (req: any, res: Response) => {
  try {
    await db.run('UPDATE notifications SET status = "read" WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// API logic below...

// Logic starts...

// Start basic Auth routes
// Helper: Audit Log for Connections
async function logConnection(req: any, userId: number | null, details: any, status: string = 'Réussie') {
  try {
    const userAgent = req.headers['user-agent'] || '';
    const parser = new UAParser(userAgent);
    const ua = parser.getResult();
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
    
    await db.run(
      `INSERT INTO connection_logs (
        user_id, nom_complet, role, email, ip_address, location, 
        device_type, browser_name, browser_version, os_name, os_version, statut
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId, 
        details.full_name || 'Inconnu', 
        details.role || 'Inconnu', 
        details.email || '', 
        String(ip), 
        'Alger, Algérie',
        ua.device.type || 'Desktop',
        ua.browser.name || 'Inconnu',
        ua.browser.version || '',
        ua.os.name || 'Inconnu',
        ua.os.version || '',
        status
      ]
    ).catch(err => console.error('DB Logging Error:', err));
  } catch (e) {
    console.error('Audit Engine Error:', e);
  }
}

app.post('/api/auth/login', async (req: any, res: Response) => {
  const { username, password, nom, prenom } = req.body;
  try {
    // 1. Authentification Salarié
    if (nom && prenom) {
      // Mock Fallback for testing
      if (nom.toUpperCase() === 'SALARIÉ' && password === 'NOM@2026') {
         const testEmp = await db.get('SELECT * FROM employees LIMIT 1');
         const empId = testEmp ? testEmp.id : 9999;
         const userObj = { id: empId, username: 'salarie.test', role: 'Salarié', full_name: testEmp ? `${testEmp.last_name} ${testEmp.first_name}` : 'Salarié Test', email: testEmp?.email || '' };
         const token = jwt.sign({ id: empId, username: userObj.username, role: 'Salarié' }, SECRET_KEY, { expiresIn: '12h' });
         logConnection(req, empId, userObj, 'Réussie'); // Fire and forget to avoid blocking
         return res.json({ token, user: userObj });
      }

      const emp = await db.get('SELECT * FROM employees WHERE last_name COLLATE NOCASE = ? OR last_name = ? LIMIT 1', nom, nom);
      if (emp && password === `${nom.toUpperCase()}@2026`) {
         const userObj = { id: emp.id, username: `${prenom}.${nom}`, role: 'Salarié', full_name: `${emp.last_name} ${emp.first_name}`, email: emp.email };
         const token = jwt.sign({ id: emp.id, username: userObj.username, role: 'Salarié' }, SECRET_KEY, { expiresIn: '12h' });
         logConnection(req, emp.id, userObj, 'Réussie');
         return res.json({ token, user: userObj });
      }
      
      logConnection(req, null, { full_name: `${nom} ${prenom}`, role: 'Salarié' }, 'Échouée');
      return res.status(401).json({ error: 'Identifiants incorrects pour le profil Salarié' });
    }

    // 2. Authentification Admin / Gestionnaire
    const user = await db.get('SELECT * FROM users WHERE username = ? AND is_active = 1', username);
    if (!user) {
      if (username) logConnection(req, null, { full_name: username, role: 'Inconnu' }, 'Échouée');
      return res.status(401).json({ error: 'Identifiants incorrects' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      await db.run('UPDATE users SET failed_attempts = failed_attempts + 1 WHERE id = ?', [user.id]);
      logConnection(req, user.id, { full_name: user.full_name, role: user.role, email: user.email }, 'Échouée');
      return res.status(401).json({ error: 'Identifiants incorrects' });
    }

    await db.run('UPDATE users SET failed_attempts = 0 WHERE id = ?', [user.id]);
    const userRes = { id: user.id, username: user.username, role: user.role, full_name: user.full_name, email: user.email };
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, SECRET_KEY, { expiresIn: '12h' });
    
    logConnection(req, user.id, userRes, 'Réussie');
    res.json({ token, user: userRes });
  } catch (error: any) {
    console.error('Login Route Error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/logout', authenticate, async (req: any, res: Response) => {
  try {
    // We update the most recent active session for this user
    await db.run(
      `UPDATE connection_logs 
       SET logout_at = CURRENT_TIMESTAMP, statut = 'Déconnexion manuelle' 
       WHERE id = (
         SELECT id FROM connection_logs 
         WHERE user_id = ? AND logout_at IS NULL 
         ORDER BY login_at DESC LIMIT 1
       )`,
      [req.user.id]
    );
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/heartbeat', authenticate, async (req: any, res: Response) => {
  try {
    await db.run(
      `UPDATE connection_logs 
       SET heartbeat_at = CURRENT_TIMESTAMP 
       WHERE id = (
         SELECT id FROM connection_logs 
         WHERE user_id = ? AND logout_at IS NULL 
         ORDER BY login_at DESC LIMIT 1
       )`,
      [req.user.id]
    );
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ─── AUDIT & SECURITY ROUTES ────────────────────────────────────────────────
app.get('/api/audit/session-logs', authenticate, requireRole('Admin', 'Auditeur', 'Inspecteur'), async (req: any, res: Response) => {
  const { date, role, statut, search } = req.query;
  try {
    let query = `SELECT * FROM connection_logs WHERE 1=1`;
    let params: any[] = [];

    if (date) { query += ` AND date(login_at) = ?`; params.push(date); }
    if (role) { query += ` AND role = ?`; params.push(role); }
    if (statut) { query += ` AND statut = ?`; params.push(statut); }
    if (search) { 
      query += ` AND (nom_complet LIKE ? OR ip_address LIKE ? OR email LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY login_at DESC LIMIT 200`;
    const logs = await db.all(query, params);
    res.json(logs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/audit/stats', authenticate, requireRole('Admin', 'Auditeur', 'Inspecteur'), async (req: any, res: Response) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const activeSessions = await db.get(`SELECT COUNT(*) as count FROM connection_logs WHERE logout_at IS NULL AND datetime(heartbeat_at, '+30 minutes') > CURRENT_TIMESTAMP`);
    const totalDay = await db.get(`SELECT COUNT(*) as count FROM connection_logs WHERE date(login_at) = ?`, [today]);
    const failedDay = await db.get(`SELECT COUNT(*) as count FROM connection_logs WHERE date(login_at) = ? AND statut = 'Échouée'`, [today]);
    
    // Peak hour
    const peak = await db.get(`
      SELECT strftime('%H', login_at) as hour, COUNT(*) as count 
      FROM connection_logs 
      WHERE date(login_at) = ? 
      GROUP BY hour ORDER BY count DESC LIMIT 1`, [today]);

    res.json({
      active: activeSessions?.count || 0,
      totalToday: totalDay?.count || 0,
      failedToday: failedDay?.count || 0,
      peakHour: peak ? `${peak.hour}:00` : 'N/A'
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/audit/export', authenticate, requireRole('Admin', 'Auditeur'), async (req: any, res: Response) => {
  try {
    const logs = await db.all('SELECT * FROM connection_logs ORDER BY login_at DESC LIMIT 1000');
    
    // CSV Generation with IP Masking
    let csv = 'Utilisateur,Role,Email,Date Connexion,IP (Masquée),Localisation,Appareil,Navigateur,Statut\n';
    
    logs.forEach((l: any) => {
      const maskedIp = l.ip_address ? l.ip_address.split('.').slice(0, 2).concat(['x', 'x']).join('.') : 'N/A';
      csv += `"${l.nom_complet}","${l.role}","${l.email}","${l.login_at}","${maskedIp}","${l.location}","${l.device_type}","${l.browser_name}","${l.statut}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=audit_sessions_lawnova.csv');
    res.status(200).send(csv);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/auth/me', authenticate, async (req: any, res: Response) => {
  try {
    const user = await db.get('SELECT id, username, role, full_name FROM users WHERE id = ?', req.user.id);
    res.json(user);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


// ─── SALARIE / ME ROUTES ──────────────────────────────────────────────────
app.get('/api/me/employee', authenticate, async (req: any, res: Response) => {
  try {
    const employee = await db.get('SELECT * FROM employees WHERE id = ?', req.user.id);
    if (!employee) return res.status(404).json({ error: 'Employé non trouvé' });
    res.json(employee);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

app.get('/api/me/absences', authenticate, async (req: any, res: Response) => {
  try {
    const absences = await db.all('SELECT * FROM absences WHERE employee_id = ?', req.user.id);
    res.json(absences || []);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

app.get('/api/me/payroll', authenticate, async (req: any, res: Response) => {
  try {
    const payrolls = await db.all('SELECT * FROM payroll WHERE employee_id = ?', req.user.id);
    res.json(payrolls || []);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

// ─── EMPLOYEES ─────────────────────────────────────────────────────────────
app.get('/api/employees', authenticate, async (req: any, res: Response) => {
  try {
    const page   = parseInt(req.query.page  as string) || 1;
    const limit  = parseInt(req.query.limit as string) || 10;
    const search = (req.query.search as string) || '';
    const offset = (page - 1) * limit;
    const like   = `%${search}%`;

    const [rows, countRow] = await Promise.all([
      db.all(
        `SELECT * FROM employees
         WHERE is_active = 1
           AND (last_name LIKE ? OR first_name LIKE ? OR matricule LIKE ?)
         ORDER BY last_name ASC
         LIMIT ? OFFSET ?`,
        like, like, like, limit, offset
      ),
      db.get(
        `SELECT COUNT(*) as count FROM employees
         WHERE is_active = 1
           AND (last_name LIKE ? OR first_name LIKE ? OR matricule LIKE ?)`,
        like, like, like
      )
    ]);

    const total = countRow?.count || 0;
    res.json({
      data: rows,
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
});

// /api/employees/all — Alias pour compatibilité frontend (liste complète sans pagination)
app.get('/api/employees/all', authenticate, async (req: any, res: Response) => {
  try {
    const rows = await db.all('SELECT * FROM employees WHERE is_active = 1 ORDER BY last_name ASC');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/employees/full', authenticate, requireRole('Admin', 'RH'), async (req: any, res: Response) => {
  const e = req.body;
  if (!e.family_status || !e.bank_account || !e.birth_date || !e.recruitment_date) {
    return res.status(400).json({ error: 'Situation familiale, numéro de compte (bank_account), date de naissance, et date de recrutement sont obligatoires.' });
  }
  try {
    const result = await db.run(
      `INSERT INTO employees (
        matricule, first_name, last_name, first_name_ar, last_name_ar, full_name_ar, birth_date, birth_place,
        gender, address, phone, email, recruitment_date, position, service, category, 
        grade, echelon, base_salary, bank_account, payment_method, family_status, folio, job_type,
        years_of_service, indice_minimal, points_echelon, contract_type, contract_start, contract_end
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        e.matricule, e.first_name, e.last_name, e.first_name_ar, e.last_name_ar, e.full_name_ar, e.birth_date, e.birth_place,
        e.gender, e.address, e.phone, e.email, e.recruitment_date, e.post, e.service, e.category,
        e.grade, e.echelon || 0, e.base_salary || 0, e.bank_account, e.payment_method || 'CCP', e.family_status, e.folio, e.job_type,
        e.years_of_service || 0, e.indice_minimal || 0, e.points_echelon || 0, e.contract_type, e.contract_start, e.contract_end
      ]
    );
    res.json({ id: result.lastID });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});



// Module Absences
app.get('/api/absences', authenticate, requireRole('Admin', 'RH', 'Manager'), async (req: any, res: Response) => {
  try {
    const absences = await db.all('SELECT a.*, e.first_name, e.last_name, e.matricule, e.full_name_ar FROM absences a JOIN employees e ON a.employee_id = e.id ORDER BY a.created_at DESC');
    res.json(absences);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/absences', authenticate, requireRole('Admin', 'RH', 'Manager'), async (req: any, res: Response) => {
  const { employee_id, type, start_date, end_date, days_count, reason } = req.body;
  try {
    const result = await db.run(
      'INSERT INTO absences (employee_id, type, start_date, end_date, days_count, reason, manager_status, rh_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      employee_id, type, start_date, end_date, days_count, reason || '', 'En attente', 'En attente'
    );
    res.json({ id: result.lastID });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/absences/:id/validate', authenticate, requireRole('Admin', 'RH', 'Manager'), async (req: any, res: Response) => {
  const { status, level, comment } = req.body;
  try {
    const field = level === 'manager' ? 'manager_status' : 'rh_status';
    await db.run(`UPDATE absences SET ${field} = ? WHERE id = ?`, status, req.params.id);
    res.json({ success: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/reports/folios', authenticate, requireRole('Admin', 'RH', 'Comptable', 'Trésorier', 'Auditeur'), async (req: any, res: Response) => {
  const month = parseInt(req.query.month as string, 10);
  const year = parseInt(req.query.year as string, 10);
  try {
    const payrolls = await db.all(`
      SELECT p.*, e.matricule, e.first_name, e.last_name, e.post, e.category, 
             e.indice_minimal, e.family_status, e.marital_status, e.years_of_service, 
             e.bank_account, e.ccp_number
      FROM payroll p 
      JOIN employees e ON p.employee_id = e.id 
      WHERE p.month = ? AND p.year = ? AND e.is_active = 1
    `, month, year);

    const agents = payrolls.map((p: any, index: number) => {
       const sb = Number(p.sb) || 0;
       
       // ✅ CORRECT: IEP Folio 901 = points_echelon × 45 (pas sb × 45)
       const iep = p.folio === '901' ? (Number(p.iep) || (Number(p.points_echelon) || 0) * 45) : (Number(p.iep) || 0);

       const account = p.bank_account || p.ccp_number || '---';

       return {
         id_ordre: String(index + 1).padStart(3, '0'),
         nom_prenom: `${p.last_name || ''} ${p.first_name || ''}`,
         poste: p.post || '---',
         categorie: p.category || '1',
         indice: p.indice_minimal || 0,
         situation_familiale: p.family_status || p.marital_status || 'Célibataire',
         annees_experience: p.years_of_service || 0,
         salaire_base: sb,
         indemnite_experience: iep,
         indemnite_rendement: Number(p.ir) || 0,
         jours_travailles: 30 - (Number(p.absence_days) || 0),
         absences_oct: 0,
         absences_nov: 0,
         absences_dec: Number(p.absence_days) || 0,
         brut: Number(p.gross_salary) || 0,
         ss_9pct: Number(p.cnas) || 0,
         imposable: Number(p.taxable) || 0,
         irg: Number(p.irg) || 0,
         net_a_payer: Number(p.net_salary) || 0,
         num_compte: account,
         folio: p.folio || '901'
       };
    });

    const totaux_folio = Array.from(new Set(agents.map((a: any) => a.folio))).map((f: any) => {
       const folioAgents = agents.filter((a: any) => a.folio === f);
       const ss_total = folioAgents.reduce((sum: number, a: any) => sum + Math.abs(a.ss_9pct), 0);
       return {
          folio: f,
          brut_total: folioAgents.reduce((sum: number, a: any) => sum + a.brut, 0),
          ss_total: ss_total,
          irg_total: folioAgents.reduce((sum: number, a: any) => sum + Math.abs(a.irg), 0),
          net_total: folioAgents.reduce((sum: number, a: any) => sum + a.net_a_payer, 0),
          charges_patronales_25pct: (ss_total / 9) * 26
       };
    });
    
    res.json({ agents, totaux_folio, absences_speciales: [] });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ─── TRÉSORERIE & SYNC ─────────────────────────────────────────────────────
// Helper for amount to words (French)
function amountToWords(n: number): string {
  const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
  const teens = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
  
  if (n === 0) return 'zéro dinars';
  
  function convert(v: number): string {
    if (v < 10) return units[v];
    if (v < 20) return teens[v - 10];
    if (v < 70) return tens[Math.floor(v / 10)] + (v % 10 !== 0 ? '-' + units[v % 10] : '');
    if (v < 80) return 'soixante-' + convert(v - 60);
    if (v < 100) return tens[Math.floor(v / 10)] + (v % 10 !== 0 ? '-' + units[v % 10] : '');
    if (v < 1000) return (Math.floor(v / 100) > 1 ? units[Math.floor(v / 100)] + ' cents ' : 'cent ') + (v % 100 !== 0 ? convert(v % 100) : '');
    return String(v);
  }

  const integerPart = Math.floor(n);
  const decimalPart = Math.round((n - integerPart) * 100);
  
  let result = convert(integerPart) + ' dinars';
  if (decimalPart > 0) result += ' et ' + convert(decimalPart) + ' centimes';
  return result.toUpperCase();
}

async function generateAvisVirement(data: any) {
  const pdfFileName = `avis_${data.type}_${data.mois}_${data.annee}_${Date.now()}.pdf`;
  const pdfDir = path.join(__dirname, 'uploads', 'avis');
  if (!fs.existsSync(pdfDir)) fs.mkdirSync(pdfDir, { recursive: true });
  const pdfPath = path.join(pdfDir, pdfFileName);

  const inWords = amountToWords(data.montant_chiffres || 0);

  return new Promise<any>((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const stream = fs.createWriteStream(pdfPath);
      doc.pipe(stream);

      stream.on('error', reject);
      doc.on('error', reject);

      const fontPath = path.join(__dirname, 'public', 'Amiri-Regular.ttf');
      const hasFont = fs.existsSync(fontPath);

      // ── En-tête bilingue ──────────────────────────────────────────────────
      if (hasFont) doc.font(fontPath);
      doc.fontSize(13).text('الجمهورية الجزائرية الديمقراطية الشعبية', { align: 'center' });
      doc.font('Helvetica-Bold').fontSize(11).text('REPUBLIQUE ALGERIENNE DEMOCRATIQUE ET POPULAIRE', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(10).text('MINISTERE DES FINANCES', { align: 'center' });
      doc.text('DIRECTION GENERALE DE LA COMPTABILITE', { align: 'center' });

      doc.moveDown(0.5);
      doc.fontSize(9).font('Helvetica');
      doc.text('Trésorerie de la Wilaya de : NAAMA', { continued: true });
      doc.text(`Lieu : Aïn Sefra   Date : ${new Date().toLocaleDateString('fr-FR')}`, { align: 'right' });

      doc.moveDown(1.5);
      doc.fontSize(16).font('Helvetica-Bold').text('AVIS DE VIREMENT', { align: 'center', underline: true });
      doc.moveDown(1);

      // ── Débiteur ─────────────────────────────────────────────────────────
      doc.fontSize(10).font('Helvetica');
      doc.text('Par le débit de notre compte ouvert dans vos livres sous le :');
      doc.moveDown(0.5);

      const drawRow = (label: string, value: string) => {
        doc.font('Helvetica-Bold').text(label, { continued: true });
        doc.font('Helvetica').text(' ' + (value || '...........................................................'));
      };

      drawRow('N° RIB :', data.rib_debiteur || '008 0001234 01');
      drawRow('Nom / Raison sociale :', 'COMMUNE DE AIN SEFRA');
      drawRow('Adresse de l\'ordonnateur :', 'RUE DE LA MAIRIE, AÏN SEFRA, 45000');

      doc.moveDown(0.5);
      drawRow('Libellé de l\'opération :', `VIREMENT DES SALAIRES - ${String(data.mois).padStart(2,'0')}/${data.annee} (${data.type})`);

      doc.moveDown(1);
      // ── Bénéficiaire ──────────────────────────────────────────────────────
      doc.text('Nous vous prions de bien vouloir créditer notre client (le bénéficiaire) dont :');
      doc.moveDown(0.5);
      drawRow('Le C.F :', data.cf || '...........................................................');
      drawRow('Nom / Raison sociale :', data.beneficiaire_nom || data.type);
      drawRow('Adresse du bénéficiaire :', data.beneficiaire_adresse || 'ALGÉRIE');
      drawRow('N° RIB :', data.rib_beneficiaire || '...........................................................');

      // ── Montant ───────────────────────────────────────────────────────────
      doc.moveDown(1.5);
      const montantFormate = (data.montant_chiffres || 0).toLocaleString('fr-DZ', { minimumFractionDigits: 2 });
      doc.fontSize(11).font('Helvetica-Bold');
      doc.text(`D'un montant de (En chiffres) : ${montantFormate} DA`);
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica');
      doc.text(`(En lettres) : ${inWords}`);

      // ── Nombre d'agents ───────────────────────────────────────────────────
      if (data.nombre_agents) {
        doc.moveDown(0.5);
        doc.font('Helvetica-Bold').text(`Nombre d'agents concernés : `, { continued: true });
        doc.font('Helvetica').text(String(data.nombre_agents));
      }

      // ── Signatures ────────────────────────────────────────────────────────
      doc.moveDown(3);
      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('Le Trésorier de la Wilaya', { align: 'left', continued: true });
      doc.text('Le Directeur des Finances', { align: 'center', continued: true });
      doc.text('L\'Ordonnateur', { align: 'right' });

      doc.end();

      stream.on('finish', () => {
        resolve({
          pdf_path: `uploads/avis/${pdfFileName}`,
          montant_chiffres: data.montant_chiffres || 0,
          montant_lettres: inWords
        });
      });
    } catch (err) {
      reject(err);
    }
  });
}

app.post('/api/tresorerie/recalculate', authenticate, requireRole('Trésorier', 'Admin'), async (req: any, res: Response) => {
  const { mois, annee } = req.body;
  if (!mois || !annee) return res.status(400).json({ error: 'Mois et année requis' });
  try {
    // 1. Delete existing pending reports for this period (keep verified ones)
    await db.run("DELETE FROM rapports_paie WHERE mois = ? AND annee = ? AND statut = 'en_attente'", mois, annee);

    // 2. Real aggregation from the payroll table grouped by payment_method
    // NOTE: payroll table uses 'month', 'year', 'net_salary', 'cnas', 'irg' columns
    // CCP salaries
    const ccpData = await db.get(`
      SELECT
        COALESCE(SUM(p.net_salary), 0) as total,
        COUNT(*) as agents
      FROM payroll p
      JOIN employees e ON p.employee_id = e.id
      WHERE p.month = ? AND p.year = ? AND e.payment_method = 'CCP' AND e.is_active = 1
    `, mois, annee);

    // BANQUE salaries
    const banqueData = await db.get(`
      SELECT
        COALESCE(SUM(p.net_salary), 0) as total,
        COUNT(*) as agents
      FROM payroll p
      JOIN employees e ON p.employee_id = e.id
      WHERE p.month = ? AND p.year = ? AND e.payment_method = 'BANQUE' AND e.is_active = 1
    `, mois, annee);

    // CNAS cotisations (employee + employer shares)
    const cnasData = await db.get(`
      SELECT
        COALESCE(SUM(p.cnas), 0) as total,
        COUNT(DISTINCT p.employee_id) as agents
      FROM payroll p
      JOIN employees e ON p.employee_id = e.id
      WHERE p.month = ? AND p.year = ? AND e.is_active = 1
    `, mois, annee);

    // IRG retenues
    const irgData = await db.get(`
      SELECT
        COALESCE(SUM(p.irg), 0) as total,
        COUNT(DISTINCT p.employee_id) as agents
      FROM payroll p
      JOIN employees e ON p.employee_id = e.id
      WHERE p.month = ? AND p.year = ? AND e.is_active = 1
    `, mois, annee);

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
           montant_total=excluded.montant_total,
           nombre_agents=excluded.nombre_agents,
           statut=CASE WHEN statut='en_attente' THEN 'en_attente' ELSE statut END,
           genere_par=excluded.genere_par,
           date_generation=excluded.date_generation`,
        mois, annee, r.type, r.total, r.agents, req.user.id
      );
    }

    const inserted = await db.all('SELECT * FROM rapports_paie WHERE mois=? AND annee=?', mois, annee);
    res.json({ success: true, rapports: inserted });
  } catch (error: any) {
    console.error('Erreur recalculate:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/tresorerie/avis/verify-and-send', authenticate, requireRole('Trésorier', 'Admin'), async (req: any, res: Response) => {
  const { rapport_id, rib_debiteur, observations } = req.body;
  if (!rapport_id) return res.status(400).json({ error: 'rapport_id requis' });
  try {
    // 1. Verify Rapport
    await db.run(
      "UPDATE rapports_paie SET statut = 'verifie', verifie_par = ?, date_verification = CURRENT_TIMESTAMP, observations = ? WHERE id = ?",
      req.user.id, observations || null, rapport_id
    );

    // 2. Fetch rapport + beneficiary from DB
    const rapport = await db.get('SELECT * FROM rapports_paie WHERE id = ?', rapport_id);
    if (!rapport) return res.status(404).json({ error: 'Rapport non trouvé' });

    // Find matching beneficiary (CCP or BANQUE)
    const benef = await db.get(
      'SELECT * FROM beneficiaires_fixes WHERE type = ?',
      ['CCP', 'BANQUE'].includes(rapport.type_rapport) ? rapport.type_rapport : 'CCP'
    );

    const avisData = {
      mois: rapport.mois,
      annee: rapport.annee,
      type: rapport.type_rapport,
      rib_debiteur: rib_debiteur || '008 0001234567890 01',
      montant_chiffres: rapport.montant_total || 0,
      nombre_agents: rapport.nombre_agents,
      cf: benef?.cf || '',
      beneficiaire_nom: benef?.nom_ar || rapport.type_rapport,
      beneficiaire_adresse: benef?.adresse || 'ALGÉRIE',
      rib_beneficiaire: benef?.rib || ''
    };

    const pdfInfo: any = await generateAvisVirement(avisData);

    const result = await db.run(
      `INSERT INTO avis_virement (
        rapport_id, mois, annee, rib_debiteur, beneficiaire_type,
        beneficiaire_cf, beneficiaire_nom, beneficiaire_adresse, beneficiaire_rib,
        montant_chiffres, montant_lettres, statut, genere_par, pdf_path
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'envoye', ?, ?)`,
      rapport.id, rapport.mois, rapport.annee, avisData.rib_debiteur, rapport.type_rapport,
      avisData.cf, avisData.beneficiaire_nom, avisData.beneficiaire_adresse, avisData.rib_beneficiaire,
      pdfInfo.montant_chiffres, pdfInfo.montant_lettres,
      req.user.id, pdfInfo.pdf_path
    );

    // 3. Mark as Vire
    await db.run('UPDATE rapports_paie SET statut = "vire" WHERE id = ?', rapport.id);
    await db.run('UPDATE avis_virement SET date_envoi = CURRENT_TIMESTAMP WHERE id = ?', result.lastID);

    // 4. Record in Treasury Journal
    await db.run(
      `INSERT INTO journal_tresorerie (date, operation, type, categorie, montant, reference_id, reference_type, created_by)
       VALUES (date('now'), ?, 'DEPENSE', 'Salaires et Cotisations', ?, ?, 'avis_virement', ?)`,
      `Virement ${rapport.type_rapport} - ${rapport.mois}/${rapport.annee}`,
      -Math.abs(rapport.montant_total),
      result.lastID,
      req.user.id
    );

    res.json({ success: true, avis_id: result.lastID, pdf_path: pdfInfo.pdf_path });
  } catch (error: any) {
    console.error('Erreur verify-and-send:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/tresorerie/rapports', authenticate, async (req: any, res: Response) => {
  const { mois, annee } = req.query;
  try {
    const rows = await db.all('SELECT * FROM rapports_paie WHERE mois=? AND annee=?', mois, annee);
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/tresorerie/journal', authenticate, async (req: any, res: Response) => {
  try {
    const rows = await db.all('SELECT * FROM journal_tresorerie ORDER BY date DESC, id DESC LIMIT 100');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/tresorerie/avis', authenticate, requireRole('Trésorier', 'Admin'), async (req: any, res: Response) => {
  try {
    const rows = await db.all('SELECT * FROM avis_virement ORDER BY date_generation DESC');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/accounting/sync', authenticate, requireRole('Comptable', 'Admin'), async (req: any, res: Response) => {
  const { type, month, year, label, amount, source_link } = req.body;
  try {
    // 1. Enregistrer dans le journal de trésorerie
    await db.run(
      `INSERT INTO journal_tresorerie (operation, type, categorie, montant, created_by, reference_type)
       VALUES (?, 'DEPENSE', 'Charges de personnel', ?, ?, ?)`,
      label, -Math.abs(amount), req.user.id, type
    );

    // 2. Enregistrer dans le registre des documents synchronisés
    await db.run(
      `INSERT INTO synced_documents (type, month, year, label, amount, source_link)
       VALUES (?, ?, ?, ?, ?, ?)`,
      type, month, year, label, amount, source_link
    );

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/accounting/synced-docs', authenticate, async (req: any, res: Response) => {
  const { month, year } = req.query;
  try {
    let query = 'SELECT * FROM synced_documents';
    let params = [];
    if (month && year) {
      query += ' WHERE month = ? AND year = ?';
      params = [month, year];
    }
    const rows = await db.all(query + ' ORDER BY created_at DESC', ...params);
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/tresorerie/avis/:id/pdf', authenticate, async (req: any, res: Response) => {
  try {
    const avis = await db.get('SELECT pdf_path FROM avis_virement WHERE id = ?', req.params.id);
    if (!avis || !avis.pdf_path) return res.status(404).json({ error: 'Fichier non trouvé' });
    
    const fullPath = path.join(__dirname, avis.pdf_path);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ error: 'Le fichier n\'existe pas sur le serveur' });
    
    res.sendFile(fullPath);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/tresorerie/avis/:id/envoyer', authenticate, requireRole('Trésorier', 'Admin'), async (req: any, res: Response) => {
  try {
    await db.run('UPDATE avis_virement SET statut = "envoye", date_envoi = CURRENT_TIMESTAMP WHERE id = ?', req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/grades', authenticate, async (req: Request, res: Response) => {
  try {
    const rows = await db.all(`
      SELECT g.*, lt.ref_decret as legal_ref 
      FROM grades g 
      LEFT JOIN legal_texts lt ON g.legal_text_id = lt.id
    `);
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/tresorerie/confirm-virement', authenticate, requireRole('Trésorier', 'Admin'), async (req: any, res: Response) => {
  const { ids, month, year, folio } = req.body;
  if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: 'IDs invalides' });
  const refId = `PAYROLL_CONF_M${month}_Y${year}_F${folio}`;

  try {
    await db.run('BEGIN TRANSACTION');

    const placeholders = ids.map(() => '?').join(',');
    const stats = await db.get(`SELECT SUM(net_salary) as total FROM payroll WHERE id IN (${placeholders})`, ...ids);

    // 1. Mise à jour du statut des agents EN PREMIER
    await db.run(`UPDATE payroll SET status = 'virement_effectue' WHERE id IN (${placeholders})`, ...ids);

    // 2. Synchronisation comptable (Échoue si déjà existant grâce à l'index UNIQUE)
    const label = `Virement Paie ${month}/${year} - Folio ${folio}`;
    await db.run(
      `INSERT INTO journal_tresorerie (type, label, amount, folio, status, reference_id, reference_type)
       VALUES ('DÉCAISSEMENT', ?, ?, ?, 'TERMINÉ', ?, 'VIREMENT_PAIE')`,
      [label, -Math.abs(stats.total), folio, refId]
    );

    await db.run('COMMIT');
    res.json({ success: true });
  } catch (error: any) {
    if (db.get('SELECT 1')) await db.run('ROLLBACK').catch(() => {});
    if (error.message.includes('UNIQUE constraint failed')) {
       return res.status(409).json({ error: "Ce virement a déjà été enregistré pour cette période." });
    }
    res.status(500).json({ error: "ERREUR_CONFIRMATION: " + error.message });
  }
});

// ─── DAS AGGREGATION ───────────────────────────────────────────────────────
app.get('/api/das/aggregation/:year', authenticate, async (req: any, res: Response) => {
  const yearParam = req.params.year;
  const folioParam = req.query.folio as string;
  
  try {
    // 1. Robustesse : Conversion forcée en entiers pour éviter les incompatibilités SQLite
    const year = parseInt(yearParam, 10);
    const folio = parseInt(folioParam, 10);

    if (isNaN(year)) return res.status(400).json({ error: "L'année est invalide. Attendu: nombre entier." });

    let query = `
      SELECT e.matricule, e.last_name || ' ' || e.first_name as nomPrenom, 
             COALESCE(e.nif, '') as nif, 
             COALESCE(e.ss_number, e.ccp_number, '') as numSS,
             SUM(p.gross_salary) as salaireAnnuelBrut,
             SUM(p.cnas) as cnasSalariale,
             SUM(p.employer_cnas) as cnasPatronale, -- Optionnel: distingué car requis par la DAS
             SUM(p.irg) as irgRetenu
      FROM payroll p
      JOIN employees e ON p.employee_id = e.id
      WHERE CAST(p.year AS INTEGER) = ?
    `;
    const params: any[] = [year];
    
    if (folioParam) {
      // Utilisation de CAST pour matcher le type INTEGER après parseInt
      query += " AND CAST(p.folio AS INTEGER) = ?";
      params.push(folio);
    }
    
    query += " GROUP BY e.id";
    
    const rows = await db.all(query, ...params);
    res.json(rows);
  } catch (error: any) {
    console.error("DAS Aggregation Error:", error);
    res.status(500).json({ error: "ERREUR_SERVEUR_DAS: " + error.message });
  }
});

// ─── AGRÉGATION G50 (RÉEL) ──────────────────────────────────────────────────
app.get('/api/g50/aggregation/:year/:month', authenticate, async (req: any, res: Response) => {
  const { year, month } = req.params;
  try {
    const row = await db.get(`
      SELECT 
        COUNT(employee_id) as nombreEmployes,
        SUM(gross_salary) as totalBrut,
        SUM(irg) as totalIRG,
        SUM(cnas) as totalCNAS_9,
        SUM(employer_cnas) as totalCNAS_25
      FROM payroll 
      WHERE CAST(year AS INTEGER) = ? AND CAST(month AS INTEGER) = ?
    `, [year, month]);

    res.json(row || { nombreEmployes: 0, totalBrut: 0, totalIRG: 0, totalCNAS_9: 0, totalCNAS_25: 0 });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ─── AGRÉGATION DAS MENSUELLE (12 MOIS) ─────────────────────────────────────
app.get('/api/das/monthly-aggregation/:year', authenticate, async (req: any, res: Response) => {
  const { year } = req.params;
  try {
    const rows = await db.all(`
      SELECT 
        month,
        SUM(cnas + employer_cnas) as declared,
        SUM(CASE WHEN status IN ('PAYÉ', 'PAYE', 'virement_effectue') THEN cnas + employer_cnas ELSE 0 END) as paid
      FROM payroll 
      WHERE CAST(year AS INTEGER) = ?
      GROUP BY month
      ORDER BY month ASC
    `, [year]);

    const fullYear = Array.from({ length: 12 }, (_, i) => {
      const monthData = rows.find(r => r.month === i + 1);
      return monthData || { month: i + 1, declared: 0, paid: 0 };
    });

    res.json(fullYear);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


// ─── PAYROLL (MOTEUR DE PAIE) ─────────────────────────────────────────────
app.get('/api/payroll/reports', authenticate, async (req: any, res: Response) => {
  try {
    const { month, year, folio } = req.query;
    // Join with employees using COALESCE for RIB compatibility
    const rows = await db.all(`
      SELECT p.*, e.first_name, e.last_name, e.matricule, e.grade, e.category, e.echelon, 
             COALESCE(e.bank_account, e.ccp_number, '') AS rib 
      FROM payroll p 
      JOIN employees e ON p.employee_id = e.id 
      WHERE p.month=? AND p.year=? AND p.folio=?
    `, month, year, folio);
    res.json(rows);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

app.post('/api/payroll/calculate', authenticate, requireRole('Admin', 'RH', 'Comptable'), async (req: any, res: Response) => {
  const { month, year, folio } = req.body;

  // ── FOLIO 901: Calcul conforme LF 2022 ────────────────────────────────────
  const r = (n: number) => Math.round(n * 100) / 100;

  try {
    // Create payroll table if it doesn't exist
    await db.exec(`CREATE TABLE IF NOT EXISTS payroll (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER,
      month INTEGER,
      year INTEGER,
      folio TEXT DEFAULT '901',
      status TEXT DEFAULT 'en_attente_RH',
      sb REAL DEFAULT 0,
      iep REAL DEFAULT 0,
      points_echelon INTEGER DEFAULT 0,
      gross_salary REAL DEFAULT 0,
      cnas REAL DEFAULT 0,
      taxable REAL DEFAULT 0,
      irg REAL DEFAULT 0,
      mutuelle REAL DEFAULT 0,
      absence_days INTEGER DEFAULT 0,
      net_salary REAL DEFAULT 0,
       employer_cnas REAL DEFAULT 0,
       custom_indemnities_detail TEXT,
       indemnities_json TEXT DEFAULT '{}',
       complement_snmg REAL DEFAULT 0,
       created_at DATETIME DEFAULT CURRENT_TIMESTAMP
     )`);
 
     try { await db.exec("ALTER TABLE payroll ADD COLUMN points_echelon INTEGER DEFAULT 0"); } catch (e) {}
     try { await db.exec("ALTER TABLE payroll ADD COLUMN employer_cnas REAL DEFAULT 0"); } catch (e) {}
     try { await db.exec("ALTER TABLE payroll ADD COLUMN custom_indemnities_detail TEXT"); } catch (e) {}
     try { await db.exec("ALTER TABLE payroll ADD COLUMN complement_snmg REAL DEFAULT 0"); } catch (e) {}

    await db.run('DELETE FROM payroll WHERE month=? AND year=? AND folio=?', month, year, folio);

    // Fetch current validated parameters from the AI Agent table
    const dbParams = await db.all('SELECT key, value FROM system_parameters');
    const systemOverrides: Record<string, number> = {};
    dbParams.forEach(p => {
      systemOverrides[p.key] = parseFloat(p.value);
    });

    const employees = await db.all('SELECT * FROM employees WHERE is_active=1');
    let processed = 0;

    for (const e of employees) {
      // 1.5 Fetch custom indemnities from the 'indemnities' table
      const customIndems = await db.all('SELECT name, value FROM indemnities WHERE employee_id=? AND is_active=1', e.id);
      const customTotal = customIndems.reduce((sum, ci) => sum + (Number(ci.value) || 0), 0);
      const customList = customIndems.map(ci => ({ name: ci.name, amount: Number(ci.value) || 0 }));

      // 2. Indemnités activées (depuis la config JSON de l'employé)
      let indemConfig: Record<string, any> = {};
      try { indemConfig = JSON.parse(e.indemnities_config || '{}'); } catch {}

      const cat = parseInt(e.category) || 5;
      const points = Number(e.points_echelon) || 0;

      // 2. Préparation des indemnités pour le moteur
      const actives: any = {};
      const VARIABLE_CODES = ['IDR', 'FDK', 'TJT', 'TDF', 'TMR'];
      Object.keys(indemConfig).forEach(k => {
        if (indemConfig[k]?.active) {
          actives[k] = VARIABLE_CODES.includes(k) ? (Number(indemConfig[k].value) || 0) : true;
        }
      });
      // Ajouter les indemnités personnalisées (table 'indemnities')
      customIndems.forEach(ci => { actives[ci.name] = Number(ci.value) || 0; });

      // 2.5 Récupérer les absences du mois pour cet agent
      const absByAgent = await db.all(
        `SELECT COALESCE(SUM(days_count),0) as total FROM absences 
         WHERE employee_id=? AND strftime('%m',start_date)=? AND strftime('%Y',start_date)=?`,
        e.id, String(month).padStart(2,'0'), String(year)
      );
      const absenceDays = Math.min(30, Number(absByAgent[0]?.total) || 0);

      // 3. Appel du moteur de calcul centralisé (Source unique de vérité)
      const res = calculerPaieComplete({
        agentId: e.matricule,
        nom: `${e.first_name} ${e.last_name}`,
        folio: (folio || e.folio || '901') as any,
        categorie: cat,
        indice: Number(e.indice_minimal) || 0,
        points: Number(e.points_echelon) || 0,
        indemnitesActives: actives,
        joursAbsents: absenceDays,
        maritalStatus: e.marital_status || e.family_status || 'Célibataire',
        overrides: systemOverrides // <--- RULE 2 INTEGRATED
      });

      // 4. Extraction des résultats
      const brut = res.gains.brut;
      const cnas = res.deductions.CNAS;
      const taxable = res.deductions.imposable;
      const irg = res.deductions.IRG;
      const net = res.netAPayer;
      const mutuelle = res.deductions.mutuelle;

      // Combine standard and custom for the detailed JSON to save in DB
      const fullDetail = { ...res.gains.indemnites };

      await db.run(
        `INSERT INTO payroll (employee_id, month, year, folio, status, sb, iep, points_echelon, gross_salary, cnas, employer_cnas, taxable, irg, mutuelle, absence_days, net_salary, ir, indemnities_json, custom_indemnities_detail, complement_snmg)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        e.id, month, year, res.folio || folio || '901', 'en_attente_RH',
        res.gains.salaireBase, res.gains.IEP, points,
        brut, cnas, res.deductions.cnasPatronale || 0, taxable, irg, mutuelle, absenceDays, net,
        res.gains.indemnites.TNP || 0,
        JSON.stringify(fullDetail),
        JSON.stringify(customList),
        res.complementSNMG || 0
      );
      processed++;
    }

    res.json({ success: true, processed });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

app.patch('/api/payroll/status', authenticate, async (req: any, res: Response) => {
  const { month, year, folio, status } = req.body;
  try {
    await db.run('UPDATE payroll SET status=? WHERE month=? AND year=? AND folio=?', status, month, year, folio);

    // Déclencheur automatique pour synchronisation comptable
    if (status === 'validé_comptable') {
       const stats = await db.get(
         'SELECT SUM(net_salary) as net, SUM(cnas) as cnas, SUM(employer_cnas) as patronal, SUM(irg) as irg FROM payroll WHERE month=? AND year=? AND folio=?',
         month, year, folio
       );
      
      if (stats && stats.net > 0) {
        const totalCharge = (stats.net || 0) + (stats.cnas || 0) + (stats.patronal || 0) + (stats.irg || 0);
        const label = `Paie validée - Période ${month}/${year} (Folio ${folio})`;
        const sourceLink = '/comptable-paie';
        
        const already = await db.get('SELECT id FROM synced_documents WHERE type="PAYROLL" AND month=? AND year=? AND label=?', month, year, label);
        
        if (!already) {
          await db.run(
            `INSERT INTO journal_tresorerie (operation, type, categorie, montant, created_by, reference_type)
             VALUES (?, 'DEPENSE', 'Charges de personnel', ?, ?, 'PAYROLL')`,
            label, -totalCharge, req.user.id
          );
          await db.run(
            `INSERT INTO synced_documents (type, month, year, label, amount, source_link)
             VALUES ('PAYROLL', ?, ?, ?, ?, ?)`,
            month, year, label, totalCharge, sourceLink
          );
        }
      }
    }
    res.json({ success: true });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

// ─── RENDEMENT ─────────────────────────────────────────────────────────────
app.get('/api/rendement', authenticate, async (req: any, res: Response) => {
  const { trimestre, annee, folio } = req.query;
  try {
    await db.exec(`CREATE TABLE IF NOT EXISTS rendements (id INTEGER PRIMARY KEY AUTOINCREMENT, employee_id INTEGER, trimestre INTEGER, annee INTEGER, folio TEXT, statut TEXT DEFAULT 'BROUILLON', first_name TEXT, last_name TEXT, matricule TEXT, grade TEXT, category INTEGER, echelon INTEGER, montant_mensuel REAL, valeur_jour REAL, total_absences INTEGER, absences_mois1 INTEGER, absences_mois2 INTEGER, absences_mois3 INTEGER, brut_rendement REAL, cnas REAL, irg REAL, net_rendement REAL)`);
    const rows = await db.all('SELECT * FROM rendements WHERE trimestre=? AND annee=? AND folio=?', trimestre, annee, folio);
    res.json(rows);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

app.post('/api/rendement/calculate', authenticate, async (req: any, res: Response) => {
  const { trimestre, annee, folio } = req.body;
  try {
    await db.exec(`CREATE TABLE IF NOT EXISTS rendements (id INTEGER PRIMARY KEY AUTOINCREMENT, employee_id INTEGER, trimestre INTEGER, annee INTEGER, folio TEXT, statut TEXT DEFAULT 'BROUILLON', first_name TEXT, last_name TEXT, matricule TEXT, grade TEXT, category INTEGER, echelon INTEGER, montant_mensuel REAL, valeur_jour REAL, total_absences INTEGER, absences_mois1 INTEGER, absences_mois2 INTEGER, absences_mois3 INTEGER, brut_rendement REAL, cnas REAL, irg REAL, net_rendement REAL)`);
    await db.run('DELETE FROM rendements WHERE trimestre=? AND annee=? AND folio=?', trimestre, annee, folio);
    const employees = await db.all('SELECT * FROM employees WHERE is_active=1');
    for (const e of employees) {
      const brut = 15000; const cnas = brut * 0.09; const irg = (brut - cnas) * 0.10;
      await db.run(`INSERT INTO rendements (employee_id, trimestre, annee, folio, statut, first_name, last_name, matricule, grade, category, echelon, montant_mensuel, valeur_jour, total_absences, absences_mois1, absences_mois2, absences_mois3, brut_rendement, cnas, irg, net_rendement) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        e.id, trimestre, annee, folio, 'BROUILLON', e.first_name, e.last_name, e.matricule, e.grade, e.category, e.echelon, 5000, 166.66, 0, 0, 0, 0, brut, cnas, irg, brut-cnas-irg);
    }
    res.json({ success: true, processed: employees.length });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});
app.get('/api/employees/:id/absences-injustifiees', authenticate, async (req: any, res: Response) => {
  const { id } = req.params;
  try {
    const row = await db.get(
      "SELECT SUM(days_count) as total FROM absences WHERE employee_id = ? AND type = 'Absence injustifiée'",
      id
    );
    res.json({ total: row?.total || 0 });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/rendement/validate-bulk', authenticate, async (req: any, res: Response) => {
  try {
    await db.run('UPDATE rendements SET statut="VALIDÉ" WHERE trimestre=? AND annee=? AND folio=?', req.body.trimestre, req.body.annee, req.body.folio);
    res.json({ success: true });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

// ─── INDEMNITES ────────────────────────────────────────────────────────────
app.get('/api/indemnities/:id', authenticate, async (req: any, res: Response) => {
  try {
    await db.exec(`CREATE TABLE IF NOT EXISTS indemnities (id INTEGER PRIMARY KEY AUTOINCREMENT, employee_id INTEGER, name TEXT, code TEXT, type TEXT, value REAL, is_active INTEGER DEFAULT 1)`);
    const rows = await db.all('SELECT * FROM indemnities WHERE employee_id=?', req.params.id);
    res.json(rows);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});
app.post('/api/indemnities', authenticate, async (req: any, res: Response) => {
  const { employee_id, name, code, type, value } = req.body;
  try {
    await db.run('INSERT INTO indemnities (employee_id, name, code, type, value) VALUES (?,?,?,?,?)', employee_id, name, code, type, value);
    res.json({ success: true });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});
app.patch('/api/indemnities/:id', authenticate, async (req: any, res: Response) => {
  try {
    await db.run('UPDATE indemnities SET is_active=? WHERE id=?', req.body.is_active, req.params.id);
    res.json({ success: true });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});
app.delete('/api/indemnities/:id', authenticate, async (req: any, res: Response) => {
  try {
    await db.run('DELETE FROM indemnities WHERE id=?', req.params.id);
    res.json({ success: true });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

// ─── MISSIONS ──────────────────────────────────────────────────────────────
app.get('/api/missions', authenticate, async (req: any, res: Response) => {
  try {
    const rows = await db.all(`
      SELECT m.*, e.first_name as emp_first, e.last_name as emp_last,
             m.nb_jours as days_planned, m.total_general as indemnity_total,
             m.statut as status
      FROM ordres_mission m
      JOIN employees e ON m.employee_id = e.id
      ORDER BY m.created_at DESC
    `);
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/missions', authenticate, requireRole('Admin', 'RH', 'Manager'), async (req: any, res: Response) => {
  const { employee_id, destination, motif, date_start, date_end } = req.body;
  try {
    // 1. Fetch employee category and status
    const emp = await db.get('SELECT category, post, job_type FROM employees WHERE id = ?', employee_id);
    if (!emp) return res.status(404).json({ error: "Agent introuvable" });

    const category = parseInt(emp.category) || 0;
    const isFS = (emp.post || '').includes('Supérieur') || (emp.job_type || '').includes('pénible') || (emp.job_type || '').includes('dangereux');
    
    // 2. Identify Zone (South Wilayas)
    const southWilayas = ['ADRAR', 'TAMANRASSET', 'ILLIZI', 'TINDOUF', 'OUARGLA', 'BECHAR', 'EL OUED', 'GHARDAIA', 'LAGHOUAT', 'NAAMA', 'EL BAYADH', 'AIN SEFRA'];
    const isSouth = southWilayas.some(w => (destination || '').toUpperCase().includes(w));

    // 3. Robust Date Parsing (Support DD/MM/YYYY and YYYY-MM-DD)
    const parseDate = (dStr: string) => {
      if (dStr.includes('/')) {
        const [d, m, y] = dStr.split('/');
        return new Date(`${y}-${m}-${d}`);
      }
      return new Date(dStr);
    };

    const start = parseDate(date_start);
    const end = parseDate(date_end);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new Error(`Dates invalides: ${date_start} ou ${date_end}`);
    }

    const nb_jours = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
    const nb_nuits = Math.max(0, nb_jours - 1);

    // 4. Rates from the Provided Rules
    let rateMeal = 0;
    let rateHotel = 0;

    if (isSouth) {
      rateMeal = isFS ? 3200 : 2000;
      rateHotel = isFS ? 6400 : 4000;
    } else {
      if (isFS) {
        rateMeal = 3200;
        rateHotel = 6400;
      } else if (category >= 11) {
        rateMeal = 1600;
        rateHotel = 3200;
      } else {
        rateMeal = 1200;
        rateHotel = 2400;
      }
    }

    const total_repas = rateMeal * nb_jours;
    const total_hebergement = rateHotel * nb_nuits;
    const total_general = total_repas + total_hebergement;

    // 5. Generate unique Numero (using MAX(id) to avoid collisions if missions are deleted)
    const maxRow = await db.get('SELECT MAX(id) as maxId FROM ordres_mission');
    const nextId = (maxRow.maxId || 0) + 1;
    const numero = `OM-${new Date().getFullYear()}-${String(nextId).padStart(3, '0')}`;

    // 6. Insert with calculated values
    const result = await db.run(
      `INSERT INTO ordres_mission (
        numero, employee_id, destination, objet, zone, date_depart, date_retour, 
        nb_jours, nb_nuits, total_repas, total_hebergement, total_general, statut, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'BROUILLON', ?)`,
      [numero, employee_id, destination, motif, isSouth ? 'SUD' : 'NORD', date_start, date_end, 
       nb_jours, nb_nuits, total_repas, total_hebergement, total_general, req.user.id]
    );

    res.json({ success: true, id: result.lastID, numero, total_calculated: total_general });
  } catch (error: any) {
    console.error('MISSION_POST_ERROR:', error);
    res.status(500).json({ error: error.message || "Erreur serveur lors de la création de la mission" });
  }
});

app.patch('/api/missions/:id', authenticate, async (req: any, res: Response) => {
  const { status } = req.body;
  const r = (req.user.role || '').replace(/Service |Responsable |Chef de | /g, '');
  const isAdmin = r === 'Admin' || r === 'Administrateur';
  const isComptable = r === 'Comptable';
  const isRH = r === 'RH';

  try {
    const m = await db.get('SELECT statut FROM ordres_mission WHERE id = ?', req.params.id);
    if (!m) return res.status(404).json({ error: 'Mission non trouvée' });

    let authorized = isAdmin;
    if (!authorized) {
      if (m.statut === 'BROUILLON' && isRH) authorized = true;
      if (['VALIDÉ_RH', 'ESTIMATION', 'EN_COURS', 'LIQUIDÉ'].includes(m.statut) && isComptable) authorized = true;
    }

    if (!authorized) {
      return res.status(403).json({ error: 'هذه العملية تتطلب دور المحاسب' });
    }

    await db.run('UPDATE ordres_mission SET statut = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, req.params.id]);

    // Hook: If budget estimated, sync to Treasury commitment
    if (status === 'ESTIMATION') {
       const fullMission = await db.get('SELECT * FROM ordres_mission WHERE id = ?', req.params.id);
       await db.run(
         `INSERT INTO journal_tresorerie (date, operation, type, categorie, montant, reference_id, reference_type, created_by)
          VALUES (date('now'), ?, 'DEPENSE', 'Frais de Mission', ?, ?, 'ordre_mission', ?)`,
         [`Engagement Mission #${fullMission.id} - ${fullMission.destination}`, -Math.abs(fullMission.total_general || 0), fullMission.id, req.user.id]
       );
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


// ─── RETRAITES CNR ─────────────────────────────────────────────────────────
app.get('/api/retirements', authenticate, async (req: any, res: Response) => {
  try {
    const employees = await db.all('SELECT * FROM employees WHERE is_active = 1');
    const today = new Date();

    const enriched = employees.map((e: any) => {
      const birthDate = e.birth_date ? new Date(e.birth_date) : null;
      const recruitDate = e.recruitment_date ? new Date(e.recruitment_date) : null;

      const currentAge = (birthDate && !isNaN(birthDate.getTime()))
        ? (today.getTime() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
        : 0;
      const seniorityYears = (recruitDate && !isNaN(recruitDate.getTime()))
        ? (today.getTime() - recruitDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
        : (e.years_of_service || 0);

      // Âge légal de retraite
      let legalAge = 60;
      if (e.gender === 'Féminin' || e.gender === 'Feminine') legalAge = 55;
      if (e.job_type === 'Poste pénible') legalAge = Math.min(legalAge, 55);
      if (e.job_type === 'Poste dangereux') legalAge = Math.min(legalAge, 50);

      const retirementDate = birthDate
        ? new Date(birthDate.getFullYear() + legalAge, birthDate.getMonth(), birthDate.getDate())
        : null;

      const yearsLeft = retirementDate
        ? (retirementDate.getTime() - today.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
        : 99;

      // Taux & pension
      const retirementRate = Math.min(80, Math.max(0, seniorityYears) * 2.5);
      const refSalary = e.ref_salary || e.base_salary || 0;
      const retirementPension = refSalary * (retirementRate / 100);

      // Anticipée si ancienneté >= 32
      const earlyEligible = seniorityYears >= 32;
      const earlyRate = Math.min(80, Math.max(0, seniorityYears - 2) * 2.5);
      const pensionAnticipated = earlyEligible ? refSalary * (earlyRate / 100) : 0;
      const pensionProlonged = refSalary * (Math.min(80, Math.max(0, seniorityYears + 2) * 2.5) / 100);

      // Statut alerte
      let alertStatus = 'LOIN';
      if (currentAge >= legalAge) alertStatus = 'RETRAITE';
      else if (yearsLeft < 0.5) alertStatus = 'URGENT';
      else if (yearsLeft < 1) alertStatus = 'PROCHE';
      else if (yearsLeft < 2) alertStatus = 'NORMAL';

      const retirementType = earlyEligible ? 'Anticipée' : 'Normale';

      return {
        ...e,
        current_age: currentAge,
        seniority_years: seniorityYears,
        legal_age: legalAge,
        retirement_date: retirementDate ? retirementDate.toISOString().split('T')[0] : null,
        years_until_retirement: yearsLeft,
        retirement_rate: retirementRate,
        ref_salary: refSalary,
        retirement_pension: retirementPension,
        pension_anticipated: pensionAnticipated,
        pension_prolonged: pensionProlonged,
        early_eligible: earlyEligible,
        alert_status: alertStatus,
        retirement_type: retirementType
      };
    });

    // Stats globales
    const total = enriched.length;
    const retiredCount = enriched.filter((e: any) => e.alert_status === 'RETRAITE').length;
    const urgentCount = enriched.filter((e: any) => e.alert_status === 'URGENT').length;
    const nearCount = enriched.filter((e: any) => ['URGENT', 'PROCHE'].includes(e.alert_status)).length;
    const earlyRetirements = enriched.filter((e: any) => e.early_eligible).length;
    const avgSeniority = total > 0
      ? enriched.reduce((acc: number, e: any) => acc + (e.seniority_years || 0), 0) / total
      : 0;
    const retirementRate = total > 0 ? Math.round((nearCount / total) * 100) : 0;

    const chartStatus: any = { URGENT: 0, PROCHE: 0, NORMAL: 0, LOIN: 0, RETRAITE: 0 };
    enriched.forEach((e: any) => { if (chartStatus[e.alert_status] !== undefined) chartStatus[e.alert_status]++; });

    // logic for automatic notification
    const todayStr = today.toISOString().split('T')[0];
    for (const e of enriched) {
      if (e.alert_status === 'URGENT') {
        const existing = await db.get('SELECT id FROM notifications WHERE user_id IS NULL AND type = "RETIREMENT_URGENT" AND message LIKE ? AND created_at >= ?', 
          [`%${e.matricule}%`], 
          [todayStr]
        );
        if (!existing) {
          await db.run(
            'INSERT INTO notifications (type, title, message) VALUES (?, ?, ?)',
            ['RETIREMENT_URGENT', 'notifications.titles.RETIREMENT_URGENT', `L'agent ${e.first_name} ${e.last_name} (${e.matricule}) atteint l'âge de retraite dans moins de 6 mois.`]
          );
        }
      }
    }

    res.json({
      employees: enriched,
      stats: {
        total,
        retired_count: retiredCount,
        urgent_count: urgentCount,
        near_count: nearCount,
        early_retirements: earlyRetirements,
        avg_seniority: avgSeniority,
        retirement_rate: retirementRate,
        chart_status: chartStatus
      }
    });
  } catch (error: any) {
    console.error('Erreur /api/retirements:', error);
    res.status(500).json({ error: error.message });
  }
});

// ─── POINTAGE MANUEL AMÉLIORÉ ────────────────────────────────────────────────
app.post('/api/pointages-manuels', authenticate, requireRole('RH', 'Admin'), async (req: any, res: Response) => {
  const items = Array.isArray(req.body) ? req.body : [];
  const rhUser = await db.get('SELECT full_name FROM users WHERE id = ?', req.user.id);
  const rhName = rhUser?.full_name || `User#${req.user.id}`;

  try {
    let savedCount = 0;
    let absentCount = 0;

    for (const d of items) {
      const status = d.status === 'Absent' ? 'ABSENT' : 'PRESENT';

      // Upsert dans table pointages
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

      // Si absent → créer/mettre à jour l'absence dans la table absences (pour impact paie)
      if (status === 'ABSENT') {
        const absType = d.absence_type || d.type || 'Injustifiée';
        await db.run(
          `INSERT INTO absences (employee_id, type, start_date, end_date, days_count, statut)
           VALUES (?, ?, ?, ?, 1, 'Approuvé')`,
          d.employee_id, absType, d.date, d.date
        );
        absentCount++;
      }

      // Log audit
      await db.run(
        `INSERT INTO audit_logs (user_id, action, target) VALUES (?, ?, ?)`,
        req.user.id,
        'POINTAGE_MANUEL',
        `Emp#${d.employee_id} — ${d.date} — ${status} (${d.absence_type || d.type || ''}) par ${rhName}`
      );
    }

    res.json({ success: true, saved: savedCount, absences_created: absentCount });
  } catch (err: any) {
    console.error('Erreur pointage manuel:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET pointages d'une date
app.get('/api/pointages-manuels', authenticate, requireRole('RH', 'Admin'), async (req: any, res: Response) => {
  const { date } = req.query;
  try {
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
});

// Historique pointages (30 derniers jours)
app.get('/api/pointages-manuels/history', authenticate, requireRole('RH', 'Admin'), async (req: any, res: Response) => {
  try {
    const rows = await db.all(`
      SELECT p.*, e.first_name, e.last_name, e.matricule
      FROM pointages p
      JOIN employees e ON p.employee_id = e.id
      WHERE p.date >= date('now', '-30 days')
      ORDER BY p.date DESC, e.last_name ASC
      LIMIT 500
    `);
    res.json(rows || []);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── ANALYTICS PRÉDICTIFS (PILIER 4) ──────────────────────────────────────────
app.get('/api/analytics/summary', authenticate, async (req: any, res: Response) => {
  try {
    const today = new Date();
    const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 6, today.getDate()).toISOString().split('T')[0];
    const twelveMonthsAgo = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate()).toISOString().split('T')[0];
    const eighteenMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 18, today.getDate()).toISOString().split('T')[0];

    // 1. Fetch all employees and their base info
    const employees = await db.all('SELECT id, last_name, first_name, grade, base_salary, recruitment_date FROM employees WHERE is_active = 1');
    
    // 2. Average salary by grade
    const gradeAverages = await db.all('SELECT grade, AVG(base_salary) as avg_salary FROM employees WHERE is_active = 1 GROUP BY grade');
    const averagesMap = Object.fromEntries(gradeAverages.map((g: any) => [g.grade, g.avg_salary]));

    // 3. Absenteeism (last 6 months)
    const absences = await db.all('SELECT employee_id, SUM(days_count) as total_days FROM absences WHERE start_date >= ? GROUP BY employee_id', sixMonthsAgo);
    const absencesMap = Object.fromEntries(absences.map((a: any) => [a.employee_id, a.total_days]));

    // 4. Rejected Leaves (last 12 months)
    const rejected = await db.all('SELECT employee_id, COUNT(*) as count FROM absences WHERE start_date >= ? AND rh_status = "Rejeté" GROUP BY employee_id', twelveMonthsAgo);
    const rejectedMap = Object.fromEntries(rejected.map((r: any) => [r.employee_id, r.count]));

    // 5. Last Raise (Checking payroll history)
    // Concept: Compare current SB with SB from 18 months ago in payroll
    const oldPayroll = await db.all('SELECT employee_id, sb FROM payroll WHERE (year < ? OR (year = ? AND month <= ?))', 
      today.getFullYear() - 1, today.getFullYear() - 1, today.getMonth() + 1);
    const oldSalaryMap = Object.fromEntries(oldPayroll.map((p: any) => [p.employee_id, p.sb]));

    const risks = employees.map((e: any) => {
      const avg = averagesMap[e.grade] || e.base_salary;
      const salaryGap = avg > 0 ? (avg - e.base_salary) / avg : 0;
      
      const absDays = absencesMap[e.id] || 0;
      const absRate = (absDays / (180)) * 100; // 180 days approx for 6 months

      const rejectedCount = rejectedMap[e.id] || 0;

      // Stagnation logic
      const oldSb = oldSalaryMap[e.id];
      let monthsSinceRaise = 0;
      if (oldSb && oldSb >= e.base_salary) {
        monthsSinceRaise = 19; // More than 18
      } else if (!oldSb) {
        // Check recruitment date
        const recruitDate = new Date(e.recruitment_date);
        const diffMonths = (today.getFullYear() - recruitDate.getFullYear()) * 12 + (today.getMonth() - recruitDate.getMonth());
        if (diffMonths > 18) monthsSinceRaise = 19;
      }

      return {
        id: e.id,
        name: `${e.last_name} ${e.first_name}`,
        grade: e.grade,
        metrics: {
          monthsSinceLastRaise: monthsSinceRaise,
          absenteeismRate: absRate,
          salaryGradeGap: Math.max(0, salaryGap),
          rejectedLeavesCount: rejectedCount
        }
      };
    });

    // 6. Global stats for dashboard
    const totalPayroll = employees.reduce((sum, e) => sum + (e.base_salary || 0), 0) * 12; // Simple estimation
    const avgAbsence = Object.values(absencesMap).reduce((a, b) => a + b, 0) / employees.length;

    // 7. Aïsha Legal Alerts
    const sariTexts = await db.all('SELECT * FROM legal_texts WHERE statut = "Sari"');
    // For demo, we assume and INST-01-2026 or INST-IEP-2024 are Sari but not yet marked 'integrated' in the UI/Logic
    const pendingTexts = sariTexts.filter((t: any) => {
      try {
        const fields = JSON.parse(t.impact_fields || '{}');
        return fields.integrated === false || t.text_number === 'INST-01-2026';
      } catch (e) { return false; }
    });

    res.json({
      risks,
      summary: {
        total_payroll_annual: totalPayroll,
        turnover_rate: 2.4, // Constante pour la démo
        absenteeism_cost: avgAbsence * 5000, 
        efficiency: 94
      },
      legal_alerts: pendingTexts.map(t => ({
        id: t.id,
        ref: t.text_number,
        title: t.title_fr,
        module: t.category
      }))
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ─── ORDRES DE MISSION COMPLET ───────────────────────────────────────────────
// Calcul automatique des frais selon normes algériennes officielles
function calculerFraisMission(zone: string, categorieStr: string | number, nbJours: number, nbNuits: number) {
  const cat = parseInt(String(categorieStr)) || 1;
  let repasJour = 0;
  let hebergNuit = 0;

  if (zone === 'SUD') {
    repasJour = cat >= 15 ? 1600 : 1000; // Hauts fonctionnaires (S1+) ou Cat 15+
    hebergNuit = cat >= 15 ? 6400 : 4000;
  } else { // NORD
    if (cat >= 15) { repasJour = 1600; hebergNuit = 6400; }       // Hauts fonctionnaires
    else if (cat >= 11) { repasJour = 800; hebergNuit = 3200; }   // Cat 11+
    else { repasJour = 600; hebergNuit = 2400; }                   // Cat 1-10
  }

  const totalRepas = repasJour * nbJours;
  const totalHeberg = hebergNuit * nbNuits;
  return { repasJour, hebergNuit, totalRepas, totalHeberg, totalGeneral: totalRepas + totalHeberg };
}

app.get('/api/ordres-mission', authenticate, async (req: any, res: Response) => {
  try {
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
});

app.post('/api/ordres-mission', authenticate, requireRole('Manager', 'Admin', 'RH'), async (req: any, res: Response) => {
  const m = req.body;
  try {
    // Calculer le numéro automatique
    const year = new Date().getFullYear();
    const last = await db.get(`SELECT COUNT(*) as cnt FROM ordres_mission WHERE numero LIKE 'OM-${year}-%'`);
    const seq = String((last?.cnt || 0) + 1).padStart(4, '0');
    const numero = `OM-${year}-${seq}`;

    // Calculer les frais automatiquement
    const emp = await db.get('SELECT category FROM employees WHERE id = ?', m.employee_id);
    const category = emp?.category || m.category || 1;
    const nbJours = m.nb_jours || 1;
    const nbNuits = m.nb_nuits !== undefined ? m.nb_nuits : Math.max(0, nbJours - 1);
    const frais = calculerFraisMission(m.zone || 'NORD', category, nbJours, nbNuits);

    const result = await db.run(`
      INSERT INTO ordres_mission (
        numero, employee_id, objet, destination, zone, date_depart, date_retour,
        nb_jours, nb_nuits, indemnite_repas_jour, indemnite_hebergement_nuit,
        total_repas, total_hebergement, total_general, statut, created_by
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `,
      numero, m.employee_id, m.objet, m.destination, m.zone || 'NORD',
      m.date_depart, m.date_retour, nbJours, nbNuits,
      frais.repasJour, frais.hebergNuit, frais.totalRepas, frais.totalHeberg, frais.totalGeneral,
      m.statut || 'brouillon', req.user.id
    );

    res.json({ id: result.lastID, numero, ...frais });
  } catch (err: any) {
    console.error('Erreur création ordre mission:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/ordres-mission/:id', authenticate, async (req: any, res: Response) => {
  try {
    const row = await db.get(`
      SELECT om.*, e.first_name, e.last_name, e.matricule, e.grade, e.category, e.service, e.position
      FROM ordres_mission om
      LEFT JOIN employees e ON om.employee_id = e.id
      WHERE om.id = ?
    `, req.params.id);
    if (!row) return res.status(404).json({ error: 'Mission non trouvée' });
    res.json(row);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/ordres-mission/:id/statut', authenticate, async (req: any, res: Response) => {
  const { statut, rejection_reason } = req.body;
  try {
    const validStatuts = ['brouillon', 'en_attente', 'valide', 'rejete', 'rembourse'];
    if (!validStatuts.includes(statut)) return res.status(400).json({ error: 'Statut invalide' });

    if (statut === 'valide') {
      await db.run(
        'UPDATE ordres_mission SET statut=?, validated_by=?, updated_at=CURRENT_TIMESTAMP WHERE id=?',
        statut, req.user.id, req.params.id
      );

      // Impact trésorerie automatique si validé
      const mission = await db.get('SELECT * FROM ordres_mission WHERE id=?', req.params.id);
      if (mission) {
        await db.run(
          `INSERT INTO journal_tresorerie (date, operation, categorie, montant, reference_id, reference_type, created_by)
           VALUES (date('now'), ?, 'Frais de mission', ?, ?, 'ordre_mission', ?)`,
          `Mission ${mission.numero} — ${mission.destination}`,
          -Math.abs(mission.total_general),
          mission.id,
          req.user.id
        );
      }
    } else if (statut === 'rejete') {
      await db.run(
        'UPDATE ordres_mission SET statut=?, rejected_by=?, rejection_reason=?, updated_at=CURRENT_TIMESTAMP WHERE id=?',
        statut, req.user.id, rejection_reason || null, req.params.id
      );
    } else {
      await db.run(
        'UPDATE ordres_mission SET statut=?, updated_at=CURRENT_TIMESTAMP WHERE id=?',
        statut, req.params.id
      );
    }

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Calcul automatique des frais (pour le formulaire)
app.post('/api/ordres-mission/calcul-frais', authenticate, async (req: any, res: Response) => {
  const { zone, category, nb_jours, nb_nuits } = req.body;
  const frais = calculerFraisMission(zone || 'NORD', category || 1, nb_jours || 1, nb_nuits || 0);
  res.json(frais);
});

// ─── BUDGET TRÉSORERIE ───────────────────────────────────────────────────────
app.get('/api/budget-tresorerie/:annee', authenticate, async (req: any, res: Response) => {
  try {
    const budget = await db.get('SELECT * FROM budget_tresorerie WHERE annee = ?', req.params.annee);
    if (!budget) return res.json({
      annee: req.params.annee, budget_total: 0,
      budget_salaires: 0, budget_missions: 0, budget_autres: 0,
      depenses_total: 0, solde: 0
    });

    // Calculer les dépenses réelles depuis le journal
    const depenses = await db.get(
      `SELECT COALESCE(SUM(ABS(montant)), 0) as total FROM journal_tresorerie
       WHERE strftime('%Y', date) = ? AND montant < 0`,
      String(req.params.annee)
    );

    const depensesParCategorie = await db.all(
      `SELECT categorie, COALESCE(SUM(ABS(montant)), 0) as total
       FROM journal_tresorerie
       WHERE strftime('%Y', date) = ? AND montant < 0
       GROUP BY categorie`,
      String(req.params.annee)
    );

    const depensesTotal = depenses?.total || 0;
    const solde = (budget.budget_total || 0) - depensesTotal;
    const pourcentage = budget.budget_total > 0 ? Math.round((depensesTotal / budget.budget_total) * 100) : 0;

    res.json({
      ...budget,
      depenses_total: depensesTotal,
      depenses_par_categorie: depensesParCategorie,
      solde,
      pourcentage_utilise: pourcentage,
      alerte: solde < budget.budget_total * 0.1 ? 'CRITIQUE' :
               solde < budget.budget_total * 0.25 ? 'ATTENTION' : 'NORMAL'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/budget-tresorerie', authenticate, requireRole('Admin', 'Trésorier'), async (req: any, res: Response) => {
  const { annee, budget_total, budget_salaires, budget_missions, budget_autres } = req.body;
  try {
    await db.run(`
      INSERT INTO budget_tresorerie (annee, budget_total, budget_salaires, budget_missions, budget_autres, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(annee) DO UPDATE SET
        budget_total = excluded.budget_total,
        budget_salaires = excluded.budget_salaires,
        budget_missions = excluded.budget_missions,
        budget_autres = excluded.budget_autres
    `, annee, budget_total, budget_salaires || 0, budget_missions || 0, budget_autres || 0, req.user.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/journal-tresorerie', authenticate, async (req: any, res: Response) => {
  const { annee } = req.query;
  try {
    let query = `SELECT jt.*, u.full_name as created_by_name FROM journal_tresorerie jt LEFT JOIN users u ON jt.created_by = u.id`;
    const params: any[] = [];
    if (annee) { query += ` WHERE strftime('%Y', jt.date) = ?`; params.push(String(annee)); }
    query += ` ORDER BY jt.date DESC LIMIT 200`;
    const rows = await db.all(query, ...params);
    res.json(rows || []);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Enregistrement automatique dans le journal quand la paie est validée
app.post('/api/journal-tresorerie/paie', authenticate, requireRole('Admin', 'RH', 'Comptable', 'Trésorier'), async (req: any, res: Response) => {
  const { mois, annee, montant } = req.body;
  try {
    const moisNames = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
    const label = `Paie ${moisNames[(mois || 1) - 1]} ${annee}`;
    await db.run(
      `INSERT INTO journal_tresorerie (date, operation, categorie, montant, reference_type, created_by)
       VALUES (date('now'), ?, 'Masse salariale', ?, 'paie', ?)`,
      label, -Math.abs(montant), req.user.id
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GESTION DES EMPLOYES (RH) ──────────────────────────────────────────────
app.put('/api/employees/:id/full', authenticate, requireRole('Admin', 'RH'), async (req: any, res: Response) => {
  const e = req.body;
  try {
    await db.run(`
      UPDATE employees SET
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
      WHERE id=?
    `, [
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
    ]);
    res.json({ success: true });
  } catch (error: any) {
    console.error('Erreur SQL (Update):', error.message);
    res.status(500).json({ error: `Erreur SQL : ${error.message}` });
  }
});

app.post('/api/employees/full', authenticate, requireRole('Admin', 'RH'), async (req: any, res: Response) => {
  const e = req.body;
  try {
    const result = await db.run(`
      INSERT INTO employees (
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
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `, [
      e.matricule, e.first_name, e.last_name, e.first_name_ar, e.last_name_ar, e.full_name_ar,
      e.birth_date, e.birth_place, e.gender, e.address, e.phone, e.email || e.email_perso,
      e.recruitment_date, e.service, e.sector, e.grade, e.category, e.category_subdivision || 1,
      e.echelon, e.base_salary || 0, e.ccp_number || e.rib, e.payment_method || 'CCP', e.is_active !== undefined ? e.is_active : 1,
      e.marital_status || 'Célibataire', e.family_status || 'Célibataire', e.children_count || 0, e.dependent_children_count || 0,
      e.bank_name, e.bank_account, e.bank_agency_code, e.folio || '901', e.post,
      e.job_type || 'Poste normal', e.indice_minimal || 0, e.points_echelon || 0, e.years_of_service || 0,
      e.contract_type || 'Titulaire', e.contract_start, e.contract_end,
      e.indemnities_config || '{}', e.ref_salary || e.base_salary || 0, e.is_part_time || 0, e.hours_worked || 173.33, e.hours_total || 173.33,
      e.elu_post, e.mutuelle || 0, e.social_services || 0, e.has_single_salary_allowance || 0
    ]);
    res.json({ id: result.lastID });
  } catch (error: any) {
    console.error('Erreur SQL (Insert):', error.message);
    res.status(500).json({ error: `Erreur SQL : ${error.message}` });
  }
});

// ─── VEILLE JURIDIQUE (LEGAL WATCH) ──────────────────────────────────────────
app.get('/api/legal/dashboard', authenticate, async (req: any, res: Response) => {
  try {
    const total = await db.get('SELECT COUNT(*) as cnt FROM legal_texts');
    const recent = await db.all('SELECT * FROM legal_texts ORDER BY date_texte DESC LIMIT 5');
    
    // Categorize by module/category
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
});

app.get('/api/legal/texts', authenticate, async (req: any, res: Response) => {
  const { query, module, year } = req.query;
  try {
    let sql = 'SELECT * FROM legal_texts WHERE 1=1';
    const params: any[] = [];

    if (query) {
      sql += ' AND (objet LIKE ? OR ref_decret LIKE ? OR contenu_ar LIKE ?)';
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
});

app.get('/api/legal/notifications', authenticate, async (req: any, res: Response) => {
  try {
    // Return all notifications of type LEGAL_ALERT
    const list = await db.all('SELECT * FROM notifications WHERE type = "LEGAL_ALERT" AND status = "unread" ORDER BY created_at DESC');
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/legal/notifications/:id/read', authenticate, async (req: any, res: Response) => {
  try {
    await db.run('UPDATE notifications SET status = "read" WHERE id = ?', req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/legal/notifications', authenticate, async (req: any, res: Response) => {
  try {
    const alerts = await db.all('SELECT * FROM legal_texts WHERE status = "ALERT" OR published_at > date("now", "-30 days") ORDER BY published_at DESC');
    res.json(alerts);
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

app.post('/api/legal/propose', authenticate, requireRole('Admin'), async (req: any, res: Response) => {
  const { title_fr, impact_fields, effective_date, ref_decret } = req.body;
  try {
    const result = await db.run(
      `INSERT INTO legal_texts (title_fr, impact_fields, effective_date, ref_decret, approval_stage, date_texte)
       VALUES (?, ?, ?, ?, 'ANALYZED', date('now'))`,
      [title_fr, JSON.stringify(impact_fields), effective_date, ref_decret]
    );

    const textId = result.lastID;

    // Rule 4: Critical urgency logic
    const effDate = new Date(effective_date);
    const diffDays = Math.ceil((effDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 7) {
      const msg = `URGENT : Nouveau texte ${ref_decret} applicable le ${effective_date} (< 7 jours). Validation immédiate RH/Comptable/Admin requise.`;
      const profiles = await db.all("SELECT id FROM users WHERE role IN ('RH', 'Comptable', 'Admin')");
      for (const p of profiles) {
        await db.run(
          'INSERT INTO notifications (user_id, type, title, message) VALUES (?, ?, ?, ?)',
          [p.id, 'LEGAL_ALERT', 'URGENCE RÉGLEMENTAIRE', msg]
        );
      }
    } else {
      // Normal notification to RH only (Level 1)
      const rhProfiles = await db.all("SELECT id FROM users WHERE role = 'RH'");
      for (const p of rhProfiles) {
        await db.run(
          'INSERT INTO notifications (user_id, type, title, message) VALUES (?, ?, ?, ?)',
          [p.id, 'LEGAL_ALERT', 'Nouveau Texte à Valider', `Un nouveau texte réglementaire (${ref_decret}) attend votre validation métier.`]
        );
      }
    }

    res.json({ success: true, id: textId });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/legal/texts/:id/approve', authenticate, async (req: any, res: Response) => {
  const { id } = req.params;
  const { comment, updated_impact } = req.body;
  const role = (req.user.role || '').replace(/Service |Responsable |Chef de |Directeur | /g, '');
  
  try {
    const text = await db.get('SELECT * FROM legal_texts WHERE id = ?', id);
    if (!text) return res.status(404).json({ error: 'Texte introuvable' });

    // RH -> Comptable -> Admin
    if (role === 'RH') {
      if (text.approval_stage !== 'ANALYZED') return res.status(400).json({ error: 'Étape de validation incorrecte' });
      await db.run(
        `UPDATE legal_texts SET approval_stage = 'RH_APPROVED', rh_comment = ?, rh_user_id = ?, rh_approved_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [comment, req.user.id, id]
      );
      // Notify Comptable (any role containing "Comptable")
      const comptables = await db.all("SELECT id FROM users WHERE role LIKE '%Comptable%'");
      for (const c of comptables) {
        await db.run(
          'INSERT INTO notifications (user_id, type, title, message) VALUES (?, ?, ?, ?)',
          [c.id, 'LEGAL_ALERT', 'Validation RH Terminée', `Le texte ${text.ref_decret} a été validé par les RH et attend votre analyse financière.`]
        );
      }
    } 
    else if (role === 'Comptable') {
      if (text.approval_stage !== 'RH_APPROVED') return res.status(400).json({ error: 'L\'approbation RH est requise' });
      const finalImpact = updated_impact ? JSON.stringify(updated_impact) : text.impact_fields;
      await db.run(
        `UPDATE legal_texts SET approval_stage = 'COMPTABLE_APPROVED', impact_fields = ?, comptable_comment = ?, comptable_user_id = ?, comptable_approved_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [finalImpact, comment, req.user.id, id]
      );
      // Notify Admin (any role containing "Admin")
      const admins = await db.all("SELECT id FROM users WHERE role LIKE '%Admin%' OR role LIKE '%Administrateur%'");
      for (const a of admins) {
        await db.run(
          'INSERT INTO notifications (user_id, type, title, message) VALUES (?, ?, ?, ?)',
          [a.id, 'LEGAL_ALERT', 'Validation Comptable Terminée', `Le texte ${text.ref_decret} a été validé financièrement. Prêt pour intégration finale.`]
        );
      }
    }
    else if (role === 'Admin') {
      if (text.approval_stage !== 'COMPTABLE_APPROVED') return res.status(400).json({ error: 'L\'approbation Comptable est requise' });
      
      // INTEGRATION ACTION — persist approved params to system_parameters
      const impact = JSON.parse(text.impact_fields || '{}');
      const SKIP_KEYS = new Set(['note', 'memo', 'pages_reference', 'page_titulaires', 'page_contractuels', 'categories', 'base_calcul', 'integrated']);
      
      for (const [key, value] of Object.entries(impact)) {
        // Skip non-numeric descriptive fields
        if (SKIP_KEYS.has(key) || typeof value === 'object') continue;
        const numericValue = parseFloat(String(value));
        if (isNaN(numericValue)) continue;
        
        await db.run(
          `INSERT INTO system_parameters (key, value, origin_legal_text_id, description) 
           VALUES (?, ?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, origin_legal_text_id = excluded.origin_legal_text_id, updated_at = CURRENT_TIMESTAMP`,
          [key, String(numericValue), id, `Intégré depuis ${text.ref_decret}`]
        );
        
        // Full audit trail
        const prevParam = await db.get('SELECT value FROM system_parameters WHERE key = ?', key);
        await db.run(
          `INSERT INTO system_audit_logs (user_id, role, action, details, previous_value, new_value)
           VALUES (?, 'Admin', 'INTEGRATION_REGLEMENTAIRE', ?, ?, ?)`,
          [req.user.id, `Paramètre ${key} mis à jour depuis ${text.ref_decret}`, prevParam?.value || 'N/A', String(numericValue)]
        );
      }

      await db.run(
        `UPDATE legal_texts SET approval_stage = 'INTEGRATED', admin_comment = ?, admin_user_id = ?, admin_approved_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [comment, req.user.id, id]
      );

      // Notify Everyone with LIKE to catch composite roles
      const all = await db.all(`SELECT id FROM users WHERE 
        role LIKE '%RH%' OR role LIKE '%Comptable%' OR role LIKE '%Admin%'
      `);
      for (const u of all) {
        await db.run(
          'INSERT INTO notifications (user_id, type, title, message) VALUES (?, ?, ?, ?)',
          [u.id, 'LEGAL_ALERT', '✅ Intégration Terminée', `Le décret ${text.ref_decret} est officiellement intégré au moteur de paie LAWNOVA. Les paramètres sont mis à jour automatiquement.`]
        );
      }
    } else {
      return res.status(403).json({ error: 'Rôle non autorisé pour la validation' });
    }

    res.json({ success: true, stage: role });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/legal/texts/:id/reject', authenticate, async (req: any, res: Response) => {
  const { id } = req.params;
  const { comment } = req.body;
  const role = (req.user.role || '').replace(/Service |Responsable |Chef de |Directeur | /g, '');
  try {
    const text = await db.get('SELECT * FROM legal_texts WHERE id = ?', id);
    if (!text) return res.status(404).json({ error: 'Texte introuvable' });

    await db.run(
      `UPDATE legal_texts SET approval_stage = 'REJECTED', admin_comment = ? WHERE id = ?`,
      [`[${role}] ${comment}`, id]
    );

    // Audit the rejection
    await db.run(
      `INSERT INTO system_audit_logs (user_id, role, action, details, new_value) VALUES (?, ?, 'REJET_REGLEMENTAIRE', ?, 'REJECTED')`,
      [req.user.id, role, `Rejet du texte ${text.ref_decret} : ${comment}`]
    );

    // Notify RH about rejection (restart process)
    const rhUsers = await db.all("SELECT id FROM users WHERE role LIKE '%RH%' OR role LIKE '%Admin%'");
    for (const u of rhUsers) {
      await db.run(
        'INSERT INTO notifications (user_id, type, title, message) VALUES (?, ?, ?, ?)',
        [u.id, 'LEGAL_ALERT', `❌ Dossier Rejeté — ${text.ref_decret}`, `Le texte a été rejeté à l'étape ${role} : "${comment}"`]
      );
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/legal/texts/:id/simulate', authenticate, async (req: any, res: Response) => {
  const { id } = req.params;
  try {
    const text = await db.get('SELECT * FROM legal_texts WHERE id = ?', id);
    if (!text) return res.status(404).json({ error: 'Texte introuvable' });

    // Real Simulation Rule 3
    const impact = JSON.parse(text.impact_fields || '{}');
    const employees = await db.all('SELECT * FROM employees WHERE is_active = 1 LIMIT 10');
    
    let totalBefore = 0;
    let totalAfter = 0;
    let impactedCount = 0;

    for (const e of employees) {
      const calcParams = {
        ...e,
        nom: `${e.last_name} ${e.first_name}`,
        folio: e.folio || '901',
        categorie: parseInt(e.category) || 5,
        maritalStatus: e.marital_status || 'Célibataire'
      };

      // Current Pay (no overrides)
      const payBefore = calculerPaieComplete(calcParams);

      // New Pay (with AI overrides)
      const payAfter = calculerPaieComplete({
        ...calcParams,
        overrides: impact
      });

      totalBefore += payBefore.net_salary;
      totalAfter += payAfter.net_salary;
      if (payAfter.net_salary !== payBefore.net_salary) impactedCount++;
    }

    const avgBefore = totalBefore / (employees.length || 1);
    const avgAfter = totalAfter / (employees.length || 1);
    
    await db.run(
      'UPDATE legal_texts SET simulated_net_before = ?, simulated_net_after = ? WHERE id = ?',
      [avgBefore, avgAfter, id]
    );

    res.json({
      success: true,
      before: Math.round(avgBefore),
      after: Math.round(avgAfter),
      diff: Math.round(avgAfter - avgBefore),
      impactedCount,
      status: (avgAfter < avgBefore * 0.9) ? 'ANOMALIE' : (avgAfter === avgBefore ? 'NO_CHANGE' : 'VALIDE')
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/legal/sync', authenticate, requireRole('Admin'), async (req: any, res: Response) => {
  try {
    // Mock sync with JORADP
    await db.run(
      'INSERT INTO notifications (type, title, message) VALUES (?, ?, ?)',
      ['LEGAL_ALERT', 'Sync JORADP', 'Synchronisation avec le Journal Officiel réussie (Aucun nouveau texte détecté).']
    );
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ─── PARAMÈTRES DE L'ENTREPRISE ──────────────────────────────────────────────
app.get('/api/settings/company', authenticate, async (req: any, res: Response) => {
  try {
    const row = await db.get('SELECT * FROM company_settings WHERE id = 1');
    res.json(row || { wilaya: 'NAAMA', organisme_nom: '', ordonnateur_adresse: '', rib_emetteur: '' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/settings/company', authenticate, requireRole('Admin'), async (req: any, res: Response) => {
  const { wilaya, organisme_nom, ordonnateur_adresse, rib_emetteur } = req.body;
  try {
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
});

// ─── SERVING STATIC FRONTEND (POUR LE DEPLOIEMENT CLOUD) ───────────────────
app.use(express.static(path.join(__dirname, 'dist')));

app.get('*', (req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// ─── SERVER START ──────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`✅ ERP-DZ Backend et Frontend sur le port :${PORT}`));
