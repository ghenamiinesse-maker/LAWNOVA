import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

const check = async () => {
  const db = await open({
    filename: './database.sqlite',
    driver: sqlite3.Database
  });
  const rows = await db.all('SELECT * FROM legal_texts');
  console.log(`FOUND ${rows.length} TEXTS`);
  rows.forEach(r => console.log(`- ${r.ref_decret}: ${r.objet}`));
};

check().catch(console.error);
