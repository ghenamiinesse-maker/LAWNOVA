import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'lawnova_db',
  user: process.env.DB_USER || 'lawnova_user',
  password: process.env.DB_PASSWORD || 'lawnova_secure_2024',
});

async function seedAdmin() {
  const hash = await bcrypt.hash('Admin@Lawnova2024', 12);
  console.log('BCRYPT HASH:', hash);
  
  try {
    await pool.query(`
      INSERT INTO users (username, password_hash, role, nom, prenom)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (username) DO NOTHING
    `, ['admin', hash, 'admin', 'Administrateur', 'Système']);
    console.log('Admin user seeded in PostgreSQL!');
  } catch(e) {
    console.error('Error seeding admin', e);
  } finally {
    pool.end();
  }
}
seedAdmin();
