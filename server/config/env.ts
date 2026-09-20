/**
 * LAWNOVA ERP-DZ — Configuration d'environnement
 * Stratégie FAIL-FAST : crash immédiat si une variable critique est absente.
 * Jamais de fallback hardcodé pour les secrets de sécurité.
 */
import dotenv from 'dotenv';
dotenv.config();

// ── Validation des variables obligatoires ──────────────────────────────────
const REQUIRED_VARS = ['JWT_SECRET', 'ENCRYPTION_KEY'] as const;

for (const key of REQUIRED_VARS) {
  if (!process.env[key] || process.env[key]!.trim() === '') {
    console.error(`\n❌ FATAL: Variable d'environnement manquante ou vide: "${key}"`);
    console.error(`   Copiez .env.example → .env et renseignez la valeur.\n`);
    process.exit(1);
  }
}

// ── Validation de la longueur minimum de la clé de chiffrement ──────────────
const encKey = process.env.ENCRYPTION_KEY!;
if (Buffer.from(encKey, 'hex').length < 32) {
  console.error(`\n❌ FATAL: ENCRYPTION_KEY doit être une clé hex de 32 bytes (64 caractères hex).\n`);
  process.exit(1);
}

// ── Export de la configuration typée ─────────────────────────────────────────
export const config = {
  // Sécurité
  jwtSecret:      process.env.JWT_SECRET!,
  encryptionKey:  process.env.ENCRYPTION_KEY!,

  // Serveur
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',

  // Base de données
  dbDriver: (process.env.DB_DRIVER || 'sqlite') as 'sqlite' | 'postgres',
  dbPath: process.env.DB_PATH || 'erp-dz.db',
  dbPgHost: process.env.DB_HOST || 'localhost',
  dbPgPort: parseInt(process.env.DB_PORT || '5432', 10),
  dbPgName: process.env.DB_NAME || 'lawnova_db',
  dbPgUser: process.env.DB_USER || 'lawnova_user',
  dbPgPassword: process.env.DB_PASSWORD || '',

  // Comportements
  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: process.env.NODE_ENV !== 'production',
  get demoMode() { return process.env.DEMO_MODE === 'true'; },
} as const;

export type Config = typeof config;
