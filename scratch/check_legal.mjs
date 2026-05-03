import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function d() {
  try {
    const db = await open({
      filename: 'erp-dz.db',
      driver: sqlite3.Database
    });
    const texts = await db.all("SELECT * FROM legal_texts WHERE impact_fields IS NOT NULL");
    console.log(JSON.stringify(texts, null, 2));
  } catch (e) {
    console.error(e);
  }
}
d();
