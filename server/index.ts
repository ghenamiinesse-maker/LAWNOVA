import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config/env.js';
import { initDatabase, addColIfMissing } from './config/database.js';
import { helmetMiddleware, corsMiddleware, globalLimiter } from './middlewares/security.js';

// Import des routes
import authRoutes from './routes/auth.routes.js';
import employeeRoutes from './routes/employees.routes.js';
import payrollRoutes from './routes/payroll.routes.js';
import tresorerieRoutes from './routes/tresorerie.routes.js';
import legalRoutes from './routes/legal.routes.js';
import missionRoutes from './routes/missions.routes.js';
import absenceRoutes from './routes/absences.routes.js';
import settingRoutes from './routes/settings.routes.js';
import adminRoutes from './routes/admin.routes.js';
import notificationRoutes from './routes/notifications.routes.js';
import biometricRoutes from './routes/biometric.routes.js';
import meRoutes from './routes/me.routes.js';
import { authenticate } from './middlewares/authenticate.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const app = express();

// ── Middlewares Globaux ──────────────────────────────────────────────────────
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(rootDir, 'uploads')));
app.use('/api', globalLimiter);

// ── Montage des Routes ───────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/payroll', payrollRoutes);
app.use('/api/tresorerie', tresorerieRoutes);
app.use('/api/legal', legalRoutes);
app.use('/api/missions', missionRoutes);
app.use('/api/absences', absenceRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/pointages-manuels', biometricRoutes);
app.use('/api/me', meRoutes);

// ── Initialisation Database & Start ──────────────────────────────────────────
async function start() {
  try {
    const db = await initDatabase();
    
    // Initialisation minimale ou migrations
    // Note: Pour une version industrielle, ceci devrait être dans des fichiers de migration SQL.
    // On garde la logique d'auto-migration simple extraite de server.ts pour la stabilité.
    
    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE, password TEXT, role TEXT, full_name TEXT,
        is_active INTEGER DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS employees (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        matricule TEXT UNIQUE, first_name TEXT, last_name TEXT,
        first_name_ar TEXT, last_name_ar TEXT, full_name_ar TEXT,
        birth_date DATE, birth_place TEXT, gender TEXT, address TEXT, 
        phone TEXT, email_perso TEXT, recruitment_date DATE,
        service TEXT, sector TEXT, grade TEXT, category TEXT, category_subdivision INTEGER DEFAULT 1,
        echelon INTEGER DEFAULT 0, base_salary REAL DEFAULT 0, ccp_number TEXT,
        payment_method TEXT DEFAULT 'CCP', is_active INTEGER DEFAULT 1,
        marital_status TEXT, family_status TEXT, children_count INTEGER DEFAULT 0,
        bank_name TEXT, bank_account TEXT, bank_agency_code TEXT,
        folio TEXT DEFAULT '901', post TEXT, job_type TEXT,
        indice_minimal INTEGER DEFAULT 0, points_echelon INTEGER DEFAULT 0,
        years_of_service INTEGER DEFAULT 0, contract_type TEXT,
        contract_start DATE, contract_end DATE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS company_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        wilaya TEXT, organisme_nom TEXT, ordonnateur_adresse TEXT, rib_emetteur TEXT
      );
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER, action TEXT, target TEXT, timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER, type TEXT, title TEXT, message TEXT, status TEXT DEFAULT 'unread',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS absences (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        employee_id INTEGER, type TEXT, start_date DATE, end_date DATE,
        days_count REAL, reason TEXT, document_url TEXT,
        manager_status TEXT DEFAULT 'En attente', rh_status TEXT DEFAULT 'En attente',
        statut TEXT DEFAULT 'en_attente',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(employee_id) REFERENCES employees(id)
      );
      CREATE TABLE IF NOT EXISTS pointages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        employee_id INTEGER NOT NULL, date DATE NOT NULL,
        status TEXT NOT NULL DEFAULT 'PRESENT', type TEXT DEFAULT 'MANUEL',
        absence_type TEXT, has_justif INTEGER DEFAULT 0, observation TEXT,
        validated_by INTEGER, validated_by_name TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(employee_id) REFERENCES employees(id),
        UNIQUE(employee_id, date)
      );
      CREATE TABLE IF NOT EXISTS ordres_mission (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        numero TEXT UNIQUE, employee_id INTEGER, objet TEXT, destination TEXT,
        zone TEXT DEFAULT 'NORD', date_depart DATE, date_retour DATE,
        nb_jours INTEGER DEFAULT 1, nb_nuits INTEGER DEFAULT 0,
        indemnite_repas_jour REAL DEFAULT 0, indemnite_hebergement_nuit REAL DEFAULT 0,
        total_repas REAL DEFAULT 0, total_hebergement REAL DEFAULT 0, total_general REAL DEFAULT 0,
        statut TEXT DEFAULT 'brouillon', created_by INTEGER,
        validated_by INTEGER, rejected_by INTEGER, rejection_reason TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(employee_id) REFERENCES employees(id)
      );
      CREATE TABLE IF NOT EXISTS legal_texts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title_fr TEXT, title_ar TEXT, text_number TEXT UNIQUE, text_type TEXT,
        category TEXT, publication_date DATE, date_texte DATE,
        objet_ar TEXT, contenu_ar TEXT, impact_fields TEXT,
        ref_decret TEXT, status TEXT DEFAULT 'Sari',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS journal_tresorerie (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date DATE DEFAULT (date('now')), operation TEXT, type TEXT DEFAULT 'DEPENSE',
        categorie TEXT, montant REAL, reference_id INTEGER, reference_type TEXT,
        created_by INTEGER, status TEXT DEFAULT 'CONFIRMÉ',
        FOREIGN KEY(created_by) REFERENCES users(id)
      );
      CREATE TABLE IF NOT EXISTS synced_documents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT, month INTEGER, year INTEGER, label TEXT, amount REAL, source_link TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS payroll (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        employee_id INTEGER, month INTEGER, year INTEGER, folio TEXT,
        sb REAL, iep REAL, ir REAL, gross_salary REAL, cnas REAL, taxable REAL, irg REAL, net_salary REAL,
        status TEXT DEFAULT 'NON_CALCULE',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(employee_id) REFERENCES employees(id)
      );
    `);

    // Migrations de colonnes
    await addColIfMissing('employees', 'is_active', 'INTEGER DEFAULT 1');
    await addColIfMissing('employees', 'bank_account', 'TEXT');
    await addColIfMissing('employees', 'ccp_number', 'TEXT');
    // ... les autres addColIfMissing de server.ts peuvent être ajoutés ici au besoin

    app.listen(config.port, () => {
      console.log(`\n🚀 LAWNOVA ERP-DZ Modernized Backend`);
      console.log(`📡 Port: ${config.port}`);
      console.log(`🛡️ Mode: ${config.nodeEnv}`);
      console.log(`🗄️ Driver: ${config.dbDriver}\n`);
    });
  } catch (err) {
    console.error('❌ Echec au démarrage du serveur:', err);
    process.exit(1);
  }
}

start();
