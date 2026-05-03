import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import pg from 'pg';
const { Pool } = pg;
import { config } from './env.js';

let db: any;
let pgPool: any;

/**
 * Connecteur de Base de Données Universel
 * Gère SQLite pour le développement et PostgreSQL pour la production.
 */
export async function initDatabase() {
  if (config.dbDriver === 'postgres') {
    pgPool = new Pool({
      host: config.dbPgHost,
      port: config.dbPgPort,
      database: config.dbPgName,
      user: config.dbPgUser,
      password: config.dbPgPassword,
    });
    console.log('✅ Base de données PostgreSQL connectée');
    db = {
      all: async (sql: string, ...params: any[]) => (await pgPool.query(sql.replace(/\?/g, (_, i) => `$${i + 1}`), params)).rows,
      get: async (sql: string, ...params: any[]) => (await pgPool.query(sql.replace(/\?/g, (_, i) => `$${i + 1}`), params)).rows[0],
      run: async (sql: string, ...params: any[]) => {
        const res = await pgPool.query(sql.replace(/\?/g, (_, i) => `$${i + 1}`), params);
        return { lastID: res.insertId, changes: res.rowCount };
      },
      exec: async (sql: string) => await pgPool.query(sql),
    };
  } else {
    db = await open({
      filename: config.dbPath,
      driver: sqlite3.Database
    });
    console.log(`✅ Base de données SQLite connectée (${config.dbPath})`);
  }
  return db;
}

export const getDb = () => {
  if (!db) throw new Error("Base de données non initialisée. Appelez initDatabase() d'abord.");
  return db;
};

// Helper pour les migrations (extrait de server.ts)
export async function addColIfMissing(table: string, col: string, type: string) {
  try {
    if (config.dbDriver === 'sqlite') {
      const cols = await db.all(`PRAGMA table_info(${table})`);
      if (cols && !cols.find((c: any) => c.name === col)) {
        await db.run(`ALTER TABLE ${table} ADD COLUMN ${col} ${type}`);
        console.log(`✅ ADDED COLUMN ${col} to ${table}`);
      }
    } else {
      // Version Postgres
      await db.run(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${col} ${type}`);
    }
  } catch (e: any) {
    if (e.message && e.message.includes("no such table")) return;
    console.error(`Erreur ADD COLUMN ${table}.${col}:`, e);
  }
}
