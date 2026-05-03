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
  if (!/[أ-ي]/.test(text)) return text;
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

async function runCleanup() {
  const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
  
  // 1. Delete ALL entries where first_name AND last_name AND matricule are empty
  const deleted = await db.run("DELETE FROM employees WHERE (first_name = '' OR first_name IS NULL) AND (last_name = '' OR last_name IS NULL)");
  console.log(`${deleted.changes} fiches vides supprimées.`);

  // 2. Re-transliterate remaining employees with strict casing
  const emps = await db.all("SELECT id, first_name_ar, last_name_ar, first_name, last_name, email_pro FROM employees");
  console.log(`Mise à jour de ${emps.length} agents...`);

  for (const e of emps) {
     let f = (e.first_name_ar && e.first_name_ar.trim()) ? e.first_name_ar : e.first_name;
     let l = (e.last_name_ar && e.last_name_ar.trim()) ? e.last_name_ar : e.last_name;
     
     const finalFirst = toPascal(f || '');
     const finalLast = toUpper(l || '');

     if (finalFirst || finalLast) {
        await db.run("UPDATE employees SET first_name = ?, last_name = ? WHERE id = ?", finalFirst, finalLast, e.id);
        
        // Synchroniser USERS pour le Login
        await db.run("UPDATE users SET first_name = ?, last_name = ?, full_name = ? WHERE email = ? OR (last_name = ? AND first_name = ?)", 
           finalFirst, finalLast, `${finalLast} ${finalFirst}`, e.email_pro, e.last_name, e.first_name);
     }
  }

  console.log('Finalisation et Synchronisation terminées.');
  await db.close();
}

runCleanup().catch(console.error);
