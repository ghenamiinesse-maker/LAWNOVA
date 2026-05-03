import xlsx from 'xlsx';
import fs from 'fs';
const workbook = xlsx.readFile('C:/Users/PC/Downloads/10 oct 2023-1.xlsx');
const rawData = xlsx.utils.sheet_to_json(workbook.Sheets['folio901'], { header: 1 });
fs.writeFileSync('debug.json', JSON.stringify(rawData.slice(13, 16), null, 2));
