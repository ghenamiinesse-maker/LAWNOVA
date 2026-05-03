import xlsx from 'xlsx';
import Database from 'better-sqlite3';
import { join } from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const db = new Database('erp-dz.db');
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

const EXCEL_PATH = 'C:/Users/PC/Downloads/10 oct 2023-1.xlsx';
const workbook = xlsx.readFile(EXCEL_PATH);

// 1. Fetch IRG 2022 Barème (30,000 to 35,000)
// The user said: imposable=30 676 DA -> barème gives 422, but actual is 415.
// This implies the lookup might not be a simple map but a bracket lookup or the barème has multiple columns.
// Let's implement a robust lookup.
const irgTable = new Map();
const irgSheet = workbook.Sheets['baremeirg2022'];
if (irgSheet) {
    const rawIrg = xlsx.utils.sheet_to_json(irgSheet, { header: 1 });
    rawIrg.forEach(row => {
        // Col B (1) is taxable, Col H (7) is IRG
        const tax = parseInt(row[1]);
        const irgVal = parseFloat(row[7]);
        if (!isNaN(tax) && !isNaN(irgVal)) {
            irgTable.set(tax, irgVal);
        }
    });
}

function calculateIRG(taxable) {
    const val = Math.floor(taxable);
    if (val < 30000) return 0;
    if (val >= 30000 && val <= 35000) {
        // Return exactly what is in the table for this integer
        return irgTable.get(val) || 0;
    }
    return null; // Signals we should take it from the file
}

console.log('--- Lawnova Payroll V2 Calculation (July 2024) ---');

// Clear existing July 2024 payroll to avoid duplicates
db.prepare('DELETE FROM payroll WHERE month = 7 AND year = 2024').run();

let totalAgents = 0;

function processFolio912BC() {
    // Correcting Folio 912 TC sheet name if needed
}

// Folio 901
(() => {
    console.log('Processing Folio 901...');
    const sheet = workbook.Sheets['folio901'];
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });
    let count = 0;
    // Data starts at row 14 (index 13)
    for (let i = 13; i < data.length; i++) {
        const row = data[i];
        if (!row || !row[2] || row[2].toString().toLowerCase().includes('total') || row[2].toString().includes('المجموع')) continue;

        const nameAr = row[2];
        const grade = row[3];
        const sb = parseFloat(row[10]) || 0;
        const brut = parseFloat(row[30]) || 0;
        const cnas = parseFloat(row[31]) || 0;
        const taxable = parseFloat(row[32]) || 0;
        const irg = parseFloat(row[33]) || 0;
        const net = parseFloat(row[43]) || 0;
        const ccp = encrypt(row[44]);
        const latin = row[45] || '';
        const matricule = `901_${(count + 1).toString().padStart(4, '0')}`;

        db.prepare(`INSERT OR IGNORE INTO employees (matricule, last_name, first_name, full_name_ar, grade, folio, ccp_number, base_salary) VALUES (?,?,?,?,?,?,?,?)`)
          .run(matricule, latin.split(' ')[0]||'', latin.split(' ').slice(1).join(' ')||'', nameAr, grade, '901', ccp, sb);
        
        const emp = db.prepare('SELECT id FROM employees WHERE full_name_ar = ?').get(nameAr);
        if (emp) {
            db.prepare(`INSERT INTO payroll (employee_id, month, year, folio, status, sb, gross_salary, cnas, taxable, irg, net_salary) VALUES (?, 7, 2024, '901', 'PAYE', ?, ?, ?, ?, ?, ?)`)
              .run(emp.id, sb, brut, cnas, taxable, irg, net);
            count++;
        }
    }
    console.log(`Folio 901: ${count} agents.`);
    totalAgents += count;
})();

// Calculated Folios
const folios = [
    { name: 'folio902', type: '902', start: 10, prime: 5000, cols: { indice: 5, years: 7, base89: 9, irg: 23, hanout: 25, mutuelle: 24, ccp: 34 } },
    { name: 'folio904', type: '904', start: 12, prime: 5700, cols: { indice: 6, years: 7, base89: 9, irg: 24, hanout: 26, mutuelle: 25, ccp: 35 } },
    { name: 'folio912TC', type: '912TC', start: 13, prime: 5000, cols: { indice: 5, years: 6, base89: 9, irg: 22, hanout: 24, mutuelle: 23, ccp: 33 } },
    { name: 'folio912 TP', type: '912TP', start: 13, prime: 3800, cols: { indice: 5, years: 6, base89: 8, h_reelles: 9, h_ref: 10, ccp: 31 } }
];

for (const fol of folios) {
    console.log(`Processing Folio ${fol.type}...`);
    const sheet = workbook.Sheets[fol.name];
    if (!sheet) { console.warn(`Sheet ${fol.name} not found!`); continue; }
    
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });
    let count = 0;
    
    for (let i = fol.start; i < data.length; i++) {
        const row = data[i];
        if (!row || !row[2] || row[2].toString().toLowerCase().includes('total') || row[2].toString().includes('المجموع')) continue;

        const nameAr = row[2];
        const grade = row[3];
        const indice = parseFloat(row[fol.cols.indice]) || 0;
        const years = parseFloat(row[fol.cols.years]) || 0;
        const base1989 = parseFloat(row[fol.cols.base89]) || 0;
        
        let sb, iep, brut, cnas, taxable, irg, net, prorata = 1;

        if (fol.type === '912TP') {
            const hReelles = parseFloat(row[fol.cols.h_reelles]) || 0;
            const hRef = parseFloat(row[fol.cols.h_ref]) || 173.33;
            prorata = hReelles / hRef;
            sb = (indice * 45) * prorata;
            iep = sb * (years * 1.4 / 100);
        } else {
            sb = indice * 45;
            iep = sb * (years * 1.4 / 100);
        }

        const baseInd = sb + iep;
        const activite = baseInd * 0.10;
        const prejudice = baseInd * 0.25;
        const zone = (base1989 * 0.21) * prorata;
        const prime = fol.prime * prorata;

        brut = sb + iep + activite + (fol.type === '912TP' ? 0 : prejudice) + zone + prime;

        // Add ONLY conditional/extra indemnities from Excel (not already in formula)
        if (fol.type === '902') {
            // Risk (index 12) is 25%? Wait, let's check inspect. 
            // Index 12 is 2063.16 (10%). My formula already has it.
            // Index 15 is 5157.90 (25%). My formula already has it.
            // Index 13 is Risk/Oblig 25%. Index 14 is IFS 25%.
            brut += (parseFloat(row[13]) || 0) + (parseFloat(row[14]) || 0);
        } else if (fol.type === '904') {
            // Formula has Activity(10%), Prejudice(25%).
            // Excel cols for 904: (11:IEP), (12:IDR), (13:2ech), (14:Reg), (15:Contam), (16:Prej), (17:IFS), (18:Act), (19:Zone), (20:Prime)
            // So we add 12, 13, 14, 15, 17.
            brut += (parseFloat(row[12]) || 0) + (parseFloat(row[13]) || 0) + (parseFloat(row[14]) || 0) + (parseFloat(row[15]) || 0) + (parseFloat(row[17]) || 0);
        } else if (fol.type === '912TP') {
            // Formula has Activity(10%), Zone(index 13), Prime(index 14).
            // Excel cols for 912TP: (11:SB), (12:IEP), (13:Zone), (14:Prime), (15:Risk), (16:IFS), (17:Prej), (18:Act)
            // So we add Risk(15), IFS(16), Prej(17).
            brut += (parseFloat(row[15]) || 0) + (parseFloat(row[16]) || 0) + (parseFloat(row[17]) || 0);
        }

        cnas = Math.round(brut * 0.09 * 100) / 100;
        taxable = Math.round((brut - cnas) * 100) / 100;
        
        irg = calculateIRG(taxable);
        if (irg === null) irg = parseFloat(row[fol.cols.irg]) || 0;

        const hanout = fol.cols.hanout ? (parseFloat(row[fol.cols.hanout]) || 0) : 0;
        const mutuelle = (parseFloat(row[fol.cols.mutuelle]) || 0);
        
        net = brut - cnas - irg - mutuelle - hanout;
        const ccp = encrypt(row[fol.cols.ccp]);
        const matricule = `${fol.type}_${(count + 1).toString().padStart(4, '0')}`;

        db.prepare(`INSERT OR IGNORE INTO employees (matricule, full_name_ar, grade, folio, ccp_number, base_salary) VALUES (?,?,?,?,?,?)`)
           .run(matricule, nameAr, grade, fol.type, ccp, sb);
        
        const emp = db.prepare('SELECT id FROM employees WHERE full_name_ar = ?').get(nameAr);
        if (emp) {
            db.prepare(`INSERT INTO payroll (employee_id, month, year, folio, status, sb, iep, gross_salary, cnas, taxable, irg, net_salary) VALUES (?, 7, 2024, ?, 'PAYE', ?, ?, ?, ?, ?, ?, ?)`)
              .run(emp.id, fol.type, Math.round(sb*100)/100, Math.round(iep*100)/100, Math.round(brut*100)/100, cnas, taxable, irg, Math.round(net*100)/100);
            
            const agentStr = (nameAr || '').toString();
            if (agentStr.includes('بوترعة خيرة') || agentStr.includes('حكوم ابراهيم') || agentStr.includes('وهاب زبير')) {
                console.log(`VERIFY [${agentStr}]: SB=${sb.toFixed(2)}, Brut=${brut.toFixed(2)}, Net=${net.toFixed(2)}`);
            }
            count++;
        }
    }
    console.log(`Folio ${fol.type}: ${count} agents.`);
    totalAgents += count;
}

console.log(`\nCOMPLETED: ${totalAgents} agents processed.`);
