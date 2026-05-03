-- Users table (8 profiles)
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin','rh','comptable','auditeur','salarie','inspecteur','manager','tresorerie')),
  nom VARCHAR(100),
  prenom VARCHAR(100),
  email VARCHAR(150),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP
);

-- Full Employees table (matching SQLite erp-dz.db estructura)
CREATE TABLE employees (
  id SERIAL PRIMARY KEY,
  matricule TEXT UNIQUE,
  first_name TEXT,
  last_name TEXT,
  first_name_ar TEXT,
  last_name_ar TEXT,
  gender TEXT DEFAULT 'Masculin',
  birth_date TEXT,
  birth_place TEXT,
  nationality TEXT DEFAULT 'Algérienne',
  service TEXT,
  sector TEXT DEFAULT 'Administration',
  grade TEXT,
  category TEXT,
  category_subdivision INTEGER DEFAULT 1,
  echelon TEXT DEFAULT '01',
  post TEXT,
  contract_type TEXT DEFAULT 'Titulaire',
  contract_start TEXT,
  contract_end TEXT,
  recruitment_date TEXT,
  folio TEXT DEFAULT '901',
  indice_minimal INTEGER DEFAULT 0,
  points_echelon INTEGER DEFAULT 0,
  years_of_service INTEGER DEFAULT 0,
  is_part_time INTEGER DEFAULT 0, 
  hours_worked REAL DEFAULT 173.33,
  hours_total REAL DEFAULT 173.33,
  elu_post TEXT,
  family_status TEXT DEFAULT 'Célibataire',
  children_count INTEGER DEFAULT 0,
  dependent_children_count INTEGER DEFAULT 0,
  has_single_salary_allowance INTEGER DEFAULT 0,
  iban_bank TEXT,
  ccp_number TEXT,
  bank_name TEXT,
  iban_ccp TEXT,
  email_pro TEXT,
  email_perso TEXT,
  phone TEXT,
  address TEXT,
  mutuelle REAL DEFAULT 0,
  social_services REAL DEFAULT 0,
  base_salary REAL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  full_name_ar TEXT,
  indemnities_config TEXT DEFAULT '{}',
  job_type TEXT DEFAULT 'Général'
);

-- Paie table (monthly payroll records)
CREATE TABLE paie (
  id SERIAL PRIMARY KEY,
  employee_id INTEGER REFERENCES employees(id),
  mois INTEGER NOT NULL,
  annee INTEGER NOT NULL,
  salaire_base DECIMAL(12,2),
  iep DECIMAL(12,2),
  total_brut DECIMAL(12,2),
  cnas DECIMAL(12,2),
  montant_imposable DECIMAL(12,2),
  irg DECIMAL(12,2),
  mutuelle DECIMAL(12,2),
  deductions DECIMAL(12,2),
  net_payer DECIMAL(12,2),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(employee_id, mois, annee)
);

-- Audit log table
CREATE TABLE audit_log (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  table_name VARCHAR(50),
  record_id INTEGER,
  old_value JSONB,
  new_value JSONB,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Conges table
CREATE TABLE conges (
  id SERIAL PRIMARY KEY,
  employee_id INTEGER REFERENCES employees(id),
  type_conge VARCHAR(50),
  date_debut DATE,
  date_fin DATE,
  statut VARCHAR(20) DEFAULT 'en_attente' CHECK (statut IN ('en_attente','approuve','refuse')),
  approuve_par INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);
