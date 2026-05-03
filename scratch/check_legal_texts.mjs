import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
try {
    const texts = await db.all('SELECT * FROM legal_texts');
    console.log('LEGAL TEXTS:', JSON.stringify(texts, null, 2));
} catch (e) {
    console.error('Error reading legal_texts:', e.message);
}
await db.close();
