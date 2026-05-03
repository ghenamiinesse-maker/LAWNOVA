import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

const arToLat = {
  'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th',
  'ج': 'dj', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z',
  'س': 's', 'ش': 'ch', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a',
  'غ': 'gh', 'ف': 'f', 'ق': 'g', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n',
  'ه': 'h', 'و': 'ou', 'ي': 'y', 'ى': 'a', 'ة': 'e', ' ': ' ', '-': '-'
};

function transliterate(text) {
  if (!text) return '';
  // Check if it has Arabic characters
  if (!/[أ-ي]/.test(text)) {
     // Already Latin, just format casing
     return text;
  }
  return text.split('').map(char => arToLat[char] || char).join('');
}

function toPascal(text) {
  if (!text) return '';
  const trans = transliterate(text);
  return trans.split(/[\s-]+/).map(word => 
    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
  ).join(' ');
}

function toUpper(text) {
  if (!text) return '';
  const trans = transliterate(text);
  return trans.toUpperCase();
}

async function start() {
  const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
  const emps = await db.all("SELECT id, first_name_ar, last_name_ar, first_name, last_name FROM employees");
  
  console.log(`Traitement de ${emps.length} agents...`);

  for (const e of emps) {
     const newFirst = e.first_name_ar ? toPascal(e.first_name_ar) : (e.first_name ? toPascal(e.first_name) : '');
     const newLast = e.last_name_ar ? toUpper(e.last_name_ar) : (e.last_name ? toUpper(e.last_name) : '');
     
     const finalFirst = newFirst;
     const finalLast = newLast;

     await db.run("UPDATE employees SET first_name = ?, last_name = ? WHERE id = ?", finalFirst, finalLast, e.id);
     
     // Also sync in USERS for those who have a user account
     await db.run("UPDATE users SET first_name = ?, last_name = ?, full_name = ? WHERE (last_name = ? AND first_name = ?) OR email = ?", 
        finalFirst, finalLast, `${finalLast} ${finalFirst}`, e.last_name, e.first_name, e.email_pro);
  }

  console.log('Francisation terminée.');
  await db.close();
}

start().catch(console.error);
