import xlsx from 'xlsx';
import fs from 'fs';
const workbook = xlsx.readFile('C:/Users/PC/Downloads/10 oct 2023-1.xlsx');
let out = {};
const sheets = {
  'folio901': 13,
  'folio902': 10,
  'folio904': 12,
  'folio912 TC': 13, // Maybe check sheet name 912TC vs 912 TC
  'folio912 TP': 13
};

for (const name of Object.keys(sheets)) {
  if (workbook.Sheets[name]) {
     const rawData = xlsx.utils.sheet_to_json(workbook.Sheets[name], { header: 1 });
     const row = rawData[sheets[name]];
     out[name] = Object.fromEntries(row.map((val, idx) => [idx, val]).filter(x => x[1] !== undefined));
  } else {
     out[name] = 'NOT FOUND';
  }
}
fs.writeFileSync('inspect.json', JSON.stringify(out, null, 2));
