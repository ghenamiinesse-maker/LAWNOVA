import fs from 'fs';

const file = fs.readFileSync('src/pages/Missions.tsx', 'utf8');

let newFile = file.replace(
  /const WORKFLOW_STEPS = \[\s*\{ id: 'REQUEST'.*?\}\s*\];/s,
`const WORKFLOW_STEPS = [
  { id: 'BROUILLON', label: 'Brouillon' },
  { id: 'VALIDÉ', label: 'Validé' },
  { id: 'EN COURS', label: 'En Cours' },
  { id: 'EXÉCUTÉ', label: 'Exécuté' },
  { id: 'LIQUIDÉ', label: 'Liquidé' },
  { id: 'PAYÉ', label: 'Payé' }
];`
);

newFile = newFile.replace(
  /const \[missionStep, setMissionStep\] = useState<.*?>\(.*\);/,
`const [missionStep, setMissionStep] = useState<any>('BROUILLON');

  const updateMissionStatus = async (id, newStatus) => {
    try {
      if(!window.confirm('Confirmer le passage à ' + newStatus + ' ?')) return;
      await axios.patch('http://localhost:3001/api/missions/'+id, { status: newStatus }, { headers: { Authorization: \`Bearer \${localStorage.getItem('token')}\` }});
      alert('Statut mis à jour avec succès.');
      fetchData();
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    }
  };`
);

// We want to add the Tab navigation and the Suivi view.
const suiviView = `
        {/* Navigation Onglets */}
        <div className="flex gap-4 mb-8">
           <button onClick={() => setActiveTab('demande')} className={\`px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all \${activeTab === 'demande' ? 'bg-[#0a5c45] text-white shadow-lg' : 'bg-white text-slate-500 border border-slate-200'}\`}>Nouvelle Mission / Formul.</button>
           <button onClick={() => setActiveTab('suivi')} className={\`px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all \${activeTab === 'suivi' ? 'bg-[#0a5c45] text-white shadow-lg' : 'bg-white text-slate-500 border border-slate-200'}\`}>Tableau de Suivi & Validation</button>
        </div>

        {activeTab === 'suivi' ? (
          <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-100 mb-8 overflow-x-auto">
             <h3 className="text-2xl font-black text-slate-800 mb-6">Missions ({missions.length})</h3>
             <table className="w-full text-left text-sm text-slate-600">
               <thead className="bg-[#0a5c45]/5 text-[#0a5c45] uppercase text-[10px] font-black">
                 <tr>
                   <th className="p-4 rounded-l-xl rounded-r-none border-b-0">Réf / Agent</th>
                   <th className="p-4 border-b-0">Destination</th>
                   <th className="p-4 border-b-0">Dates</th>
                   <th className="p-4 border-b-0">Statut Workflow</th>
                   <th className="p-4 border-b-0">Alertes</th>
                   <th className="p-4 rounded-r-xl rounded-l-none border-b-0 text-right">Actions Actionnables</th>
                 </tr>
               </thead>
               <tbody>
                  {missions.map((m: any) => {
                     let nxt = '';
                     let btnLabel = '';
                     let canAction = false;
                     let role = user.role;
                     if (m.status === 'BROUILLON') { nxt = 'VALIDÉ'; btnLabel = 'Valider (RH)'; if(role === 'RH' || role === 'Admin') canAction = true; }
                     else if (m.status === 'VALIDÉ') { nxt = 'EN COURS'; btnLabel = 'Débuter Mission'; if(role === 'Salarié' || role === 'Admin') canAction = true; }
                     else if (m.status === 'EN COURS') { nxt = 'EXÉCUTÉ'; btnLabel = 'Confirmer Exécution'; if(role === 'Manager' || role === 'Admin') canAction = true; }
                     else if (m.status === 'EXÉCUTÉ') { nxt = 'LIQUIDÉ'; btnLabel = 'Liquider Frais'; if(role === 'Comptable' || role === 'Admin') canAction = true; }
                     else if (m.status === 'LIQUIDÉ') { nxt = 'PAYÉ'; btnLabel = 'Procéder Paiement'; if(role === 'Trésorier' || role === 'Comptable' || role === 'Admin') canAction = true; }

                     return (
                       <tr key={m.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors">
                         <td className="p-4 font-bold text-slate-800"><p>{m.ref_num}</p><p className="text-xs text-slate-400 font-normal">{m.last_name} {m.first_name}</p></td>
                         <td className="p-4">{m.wilaya} <span className="px-2 py-0.5 bg-slate-100 rounded-md text-[10px] ml-2 font-bold">{m.zone}</span></td>
                         <td className="p-4 text-xs">{m.start_date} <br/> au {m.end_date}</td>
                         <td className="p-4">
                           <span className={\`px-3 py-1 text-xs font-bold rounded-full \${m.status==='PAYÉ'?'bg-emerald-100 text-emerald-700': m.status==='BROUILLON'?'bg-slate-100 text-slate-600': 'bg-blue-100 text-blue-700'}\`}>{m.status}</span>
                         </td>
                         <td className="p-4">
                            {m.alert_blocked && <span className="px-2 py-1 bg-amber-100 text-amber-700 font-bold text-[10px] rounded-md mr-2 flex items-center gap-1 w-max"><Clock size={12}/> Retard (>3j)</span>}
                            {m.alert_liquidation && <span className="px-2 py-1 bg-red-100 text-red-700 font-bold text-[10px] rounded-md flex items-center gap-1 w-max"><AlertTriangle size={12}/> Alerte Liquidation</span>}
                         </td>
                         <td className="p-4 text-right flex justify-end gap-2">
                           <button onClick={() => { setSelectedMission(m); setMissionStep(m.status); setActiveTab('demande'); }} className="px-3 py-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg text-xs font-bold transition-colors">Détails</button>
                           {canAction && nxt && (
                              <button onClick={() => updateMissionStatus(m.id, nxt)} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold shadow-md hover:bg-emerald-700 transition-colors">{btnLabel} →</button>
                           )}
                         </td>
                       </tr>
                     );
                  })}
               </tbody>
             </table>
          </div>
        ) : (
`;

newFile = newFile.replace(
  /<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">/s,
  suiviView + '\n<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">'
);

// We need to close the `) : (` for the conditional tab renderer.
newFile = newFile.replace(
  /<\/div>\s*\{previewUrl && \(/s,
  `</div>\n        )}\n      {previewUrl && (`
);

// We also need to map the step in the Workflow Tracker
newFile = newFile.replace(
  /const isActive = WORKFLOW_STEPS.findIndex.*?;\s*const isCurrent = .*/g,
  `const isActive = WORKFLOW_STEPS.findIndex(s => s.id === (selectedMission?.status || missionStep)) >= idx;
   const isCurrent = (selectedMission?.status || missionStep) === step.id;`
);
newFile = newFile.replace(
  /style={{ width:.*\s*<div/s,
  `style={{ width: \`\${(WORKFLOW_STEPS.findIndex(s => s.id === (selectedMission?.status || missionStep)) / (WORKFLOW_STEPS.length - 1)) * 100}%\` }}></div>
            <div`
);

// Add the Submit button update for POST create mission (BROUILLON)
newFile = newFile.replace(
  /status: 'LIQUIDATION'/g,
  `status: 'LIQUIDÉ'` // Just in case
);

newFile = newFile.replace(
  /setMissionStep\('LIQUIDATION'\)/g,
  `setMissionStep('LIQUIDÉ')`
);

fs.writeFileSync('src/pages/Missions.tsx', newFile);
console.log('Missions.tsx Rewritten successfully');
