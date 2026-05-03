import xlsx from 'xlsx';
const workbook = xlsx.readFile('C:/Users/PC/Downloads/10 oct 2023-1.xlsx');
const rawData = xlsx.utils.sheet_to_json(workbook.Sheets['folio901'], { header: 1 });
for(let i = 13; i < 16; i++) {
  console.log('Row ' + i);
  console.log(rawData[i]);
}
