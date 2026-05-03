const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'pages', 'Missions.tsx');
let content = fs.readFileSync(filePath, 'utf8');

const BAREME_BLOCK = `
                    {/* Catégorie de l'agent — OBLIGATOIRE */}
                    <div className={\`p-4 rounded-xl border-2 transition-all \${!plannedOM.categorie ? 'border-red-300 bg-red-50' : 'border-[#0a5c45]/20 bg-[#0a5c45]/5'}\`}>
                      <label className='block text-[10px] font-bold uppercase mb-2' style={{color: !plannedOM.categorie ? '#dc2626' : '#0a5c45'}}>
                        Catégorie de l'Agent * <span className='normal-case font-normal text-slate-400'>(auto-détectée depuis la fiche RH)</span>
                      </label>
                      <div className='flex gap-2'>
                        {[{key:'C1_10',label:'Catég. 1–10'},{key:'C11_PLUS',label:'Catég. 11+'},{key:'SUP',label:'Fonctions Sup.'}].map(opt => (
                          <button key={opt.key} type='button'
                            onClick={() => setPlannedOM({...plannedOM, categorie: opt.key})}
                            className={\`flex-1 py-3 rounded-xl font-bold text-sm transition-all border-2 \${plannedOM.categorie === opt.key ? 'bg-[#0a5c45] text-white border-[#0a5c45] shadow-md' : 'bg-white text-slate-600 border-slate-200 hover:border-[#0a5c45]/40'}\`}
                          >{opt.label}</button>
                        ))}
                      </div>
                      {!plannedOM.categorie && <p className='text-[10px] text-red-500 font-bold mt-2'>Champ obligatoire - La liquidation sera bloquee si vide.</p>}
                    </div>
`;

// Find the line with "type="date" value={plannedOM.startDate}" and insert before its parent grid
const insertBefore = "type=\"date\" value={plannedOM.startDate}";
const idx = content.indexOf(insertBefore);
if (idx === -1) {
  console.error('ANCHOR NOT FOUND: ' + insertBefore);
  process.exit(1);
}

// Walk back to the start of the grid div (two divs back)
// Find the last occurrence of '<div className="grid' before idx
const sub = content.substring(0, idx);
const gridIdx = sub.lastIndexOf('<div className="grid');
if (gridIdx === -1) {
  console.error('GRID DIV NOT FOUND');
  process.exit(1);
}

content = content.substring(0, gridIdx) + BAREME_BLOCK + '\n' + content.substring(gridIdx);
fs.writeFileSync(filePath, content, 'utf8');
console.log('SUCCESS: Categorie block inserted before date grid');
