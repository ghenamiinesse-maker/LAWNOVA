import xlsx from 'xlsx';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || '12345678901234567890123456789012';

function encrypt(text) {
  if (!text) return text;
  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
    let enc = cipher.update(text.toString());
    return iv.toString('hex') + ':' + Buffer.concat([enc, cipher.final()]).toString('hex');
  } catch (err) { return text; }
}

const config = {
  'folio901': {
    start: 14,
    cols: { name: 2, grade: 3, sb: 10, brut: 30, cnas: 31, irg: 33, net: 43, ccp: 44, latin: 45 },
    folioName: '901'
  },
  'folio902': {
    start: 11,
    cols: { name: 2, grade: 3, sb: 10, brut: 20, cnas: 21, irg: 23, net: 33, ccp: 34 },
    folioName: '902'
  },
  'folio904': {
    start: 13,
    cols: { name: 2, grade: 3, sb: 10, brut: 21, cnas: 22, irg: 24, net: 34, ccp: 35, latin: 36 },
    folioName: '904'
  },
  'folio912TC': {
    start: 14,
    cols: { name: 2, grade: 3, sb: 10, brut: 19, cnas: 20, irg: 22, net: 32, ccp: 33, latin: 34 },
    folioName: '912TC'
  },
  'folio912 TP': {
    start: 14,
    cols: { name: 2, grade: 3, coef: 9, sb: 11, brut: 19, cnas: 20, irg: 22, net: 30, ccp: 31, latin: 32 },
    folioName: '912TP'
  }
};

(async () => {
  const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
  console.log('Connected to DB');

  const excelPath = 'C:\\Users\\PC\\Downloads\\10 oct 2023-1.xlsx';
  console.log('Reading Excel File:', excelPath);
  const workbook = xlsx.readFile(excelPath);

  let totalEmployees = 0;
  let skipped = 0;

  for (const sheetName of Object.keys(config)) {
    if (!workbook.Sheets[sheetName]) {
      console.log(`Sheet ${sheetName} not found, skipping...`);
      continue;
    }

    const { start, cols, folioName } = config[sheetName];
    // Read raw 2D array
    const rawData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1 });
    
    let processedInSheet = 0;
    
    // Arrays are 0-indexed, so line `start` is `start - 1`
    for (let i = start - 1; i < rawData.length; i++) {
        const row = rawData[i];
        if (!row || !row.length) continue;
        
        let arabicName = row[cols.name];
        if (!arabicName || typeof arabicName !== 'string' || arabicName.trim() === '') {
            continue; // likely end of the table
        }
        
        // Handle "Total" or other footers
        if (arabicName.toLowerCase().includes('total') || arabicName.toLowerCase().includes('المجموع')) {
            continue;
        }

        let latinName = cols.latin ? row[cols.latin] : '';
        let lastName = '';
        let firstName = '';
        
        if (latinName && typeof latinName === 'string') {
            const parts = latinName.trim().split(' ');
            lastName = parts[0] || '';
            firstName = parts.slice(1).join(' ') || '';
        }

        let grade = row[cols.grade] || '';
        let ccp = row[cols.ccp] || '';
        
        let sb = parseFloat(row[cols.sb]) || 0;
        let coef = cols.coef ? parseFloat(row[cols.coef]) || 1 : 1;
        if (folioName === '912TP') {
            // "Attention au coefficient en colonne 9" 
        }
        
        let brut = parseFloat(row[cols.brut]) || 0;
        let cnas = parseFloat(row[cols.cnas]) || 0;
        let irg = parseFloat(row[cols.irg]) || 0;
        let net = parseFloat(row[cols.net]) || 0;
        
        if (net === 0 && brut === 0) continue; // empty valid rows

        const matricule = folioName + '_' + (processedInSheet + 1).toString().padStart(4, '0');

        try {
            const encCcp = encrypt(ccp);
            // Insert Employee
            const res = await db.run(`INSERT INTO employees (
                matricule, last_name, first_name, full_name_ar, grade,
                folio, ccp_number, base_salary
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, 
            matricule, lastName, firstName, arabicName, grade,
            folioName, encCcp, sb);

            const empId = res.lastID;

            // Insert Payroll
            await db.run(`INSERT INTO payroll (
                employee_id, month, year, folio, status,
                sb, gross_salary, cnas, irg, net_salary
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            empId, 7, 2024, folioName, 'PAYE',
            sb, brut, cnas, irg, net);

            processedInSheet++;
            totalEmployees++;
        } catch (e) {
            console.error(`Error processing ${matricule}: ${e.message}`);
            skipped++;
        }
    }
    
    console.log(`Finished ${sheetName}: Imported ${processedInSheet} agents.`);
  }

  console.log(`Done! Total Imported: ${totalEmployees}, Skipped/Errors: ${skipped}`);
})();
