import fs from 'fs';

const content = `import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  PlaneTakeoff, FilePlus, History, BarChart3, Scale, Download, 
  CheckCircle2, Clock, AlertTriangle, MapPin, Globe, Filter,
  FileText, Search, CreditCard, Landmark, Send, Info, Sparkles, 
  AlertCircle, ChevronRight, UploadCloud, Receipt, Wallet, 
  ArrowLeft, ArrowRight, UserCheck, ShieldCheck, Banknote, Archive, Folder,
  Printer, PenTool, ClipboardList, CheckSquare, X, User
} from 'lucide-react';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: \`Bearer \${localStorage.getItem('token')}\` });

const BAREME_NATIONAL_2024: any = {
  NORD: { C1_10: { repas: 600, hotel: 2400, label: 'Catégorie 1-10 (Nord)' }, C11_PLUS: { repas: 800, hotel: 3200, label: 'Catégorie 11+ (Nord)' }, SUP: { repas: 1600, hotel: 6400, label: 'Fonctions Supérieures (Nord)' } },
  SUD: { C1_PLUS: { repas: 1000, hotel: 4000, label: 'Catégorie 1+ (Sud)' }, SUP: { repas: 1600, hotel: 6400, label: 'Fonctions Supérieures (Sud)' } }
};
const BAREME_ETRANGER_2024: any = {
  GROUPE_1: { journaliere: 32000, complementaire: 3000, label: 'Groupe 1 (Cadres Sup.)' },
  GROUPE_2: { journaliere: 24000, complementaire: 2500, label: 'Groupe 2 (Administrateurs/Eq.)' },
  GROUPE_3: { journaliere: 20000, complementaire: 2000, label: 'Groupe 3 (Autres agents)' }
};
const BAREME_KILOMETRIQUE_2024 = 8;

const WORKFLOW_STEPS = [
  { id: 'BROUILLON', label: 'Brouillon' },
  { id: 'VALIDÉ', label: 'Validé' },
  { id: 'EN COURS', label: 'En Cours' },
  { id: 'EXÉCUTÉ', label: 'Exécuté' },
  { id: 'LIQUIDÉ', label: 'Liquidé' },
  { id: 'PAYÉ', label: 'Payé' },
  { id: 'ARCHIVÉ', label: 'Archivé' }
];

export default function Missions({ user }: { user: any }) {
  const [activeTab, setActiveTab] = useState<'demande' | 'suivi' | 'baremes' | 'officiel'>('suivi');
  const [employee, setEmployee] = useState<any>(null);
  const [employeesData, setEmployeesData] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [missions, setMissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMission, setSelectedMission] = useState<any>(null);
  const [missionStep, setMissionStep] = useState<any>('BROUILLON');

  const [plannedOM, setPlannedOM] = useState({
    institution: 'Administration Publique Algérienne',
    service: 'Direction des Ressources Humaines',
    refNum: \`OM/\${new Date().getFullYear()}/\${Math.floor(Math.random() * 900) + 100}\`,
    authorizer: 'Monsieur le Directeur',
    agentName: '',
    grade: '12',
    categorie: 'C1_10',
    destination: '',
    subject: '',
    transport: 'Véhicule de Service',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    idDoc: '',
    zone: 'NORD',
    wilaya: 'Alger',
    kmDistance: 0
  });

  const [actualExecution, setActualExecution] = useState({
    departure: '', return: '', totalDays: 0, hotelNights: 0, repasCount: 0,
    rows: [{ from: '', depDate: '', depTime: '', arrDate: '', arrTime: '', transport: '' }]
  });

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => { fetchData(); }, [user]);

  const fetchData = async () => {
    try {
      const eRes = await axios.get(\`\${API}/employees\`, { headers: hdrs() });
      setEmployeesData(eRes.data);
      const myEmp = eRes.data.find((e: any) => e.email_pro === user.username || e.email_pro === user.email) || eRes.data[0];
      setEmployee(myEmp);

      const catNum = parseInt(myEmp?.category || '10');
      let autoCat = 'C1_10';
      if (catNum >= 18) autoCat = 'SUP';
      else if (catNum >= 11) autoCat = 'C11_PLUS';

      setPlannedOM(prev => ({
        ...prev,
        agentName: \`\${myEmp?.last_name || ''} \${myEmp?.first_name || ''}\`,
        grade: myEmp?.category?.toString() || '10',
        categorie: autoCat
      }));

      const mRes = await axios.get(\`\${API}/missions\`, { headers: hdrs() });
      if(user.role === 'Salarié') {
         setMissions(mRes.data.filter((m: any) => m.employee_id === myEmp?.id));
      } else {
         setMissions(mRes.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filteredEmployees = useMemo(() => {
     if (!searchQuery) return [];
     const q = searchQuery.toLowerCase();
     return employeesData.filter((e: any) => 
        (e.last_name || '').toLowerCase().includes(q) || 
        (e.first_name || '').toLowerCase().includes(q) || 
        (e.matricule || '').toLowerCase().includes(q)
     ).slice(0, 10);
  }, [searchQuery, employeesData]);

  const updateMissionStatus = async (id: number, newStatus: string) => {
    try {
      if(!window.confirm('Confirmer le passage à ' + newStatus + ' ?')) return;
      await axios.patch(\`\${API}/missions/\${id}\`, { status: newStatus }, { headers: hdrs() });
      alert('Statut mis à jour avec succès.');
      fetchData();
    } catch (e: any) {
      alert(e.response?.data?.error || e.message);
    }
  };

  const submitNewMission = async () => {
     try {
         const est = getEstimation();
         await axios.post(\`\${API}/missions\`, {
            employee_id: employee?.id,
            ref_num: plannedOM.refNum,
            institution: plannedOM.institution,
            service: plannedOM.service,
            subject: plannedOM.subject,
            transport: plannedOM.transport,
            start_date: plannedOM.startDate,
            end_date: plannedOM.endDate,
            zone: plannedOM.zone,
            wilaya: plannedOM.wilaya,
            km_distance: plannedOM.kmDistance,
            categorie: plannedOM.categorie,
            estimated_repas: est.repas,
            estimated_hotel: est.hotel,
            estimated_total: est.total
         }, { headers: hdrs() });
         alert("Ordre de mission créé !");
         setActiveTab('suivi');
         fetchData();
     } catch (e:any) {
         alert("Erreur de création: " + (e.response?.data?.error || e.message));
     }
  };

  const getEstimation = () => {
    const cat = plannedOM.categorie;
    const zone = plannedOM.zone;
    let rate: any = { repas: 0, hotel: 0 };
    if (zone === 'NORD') {
      rate = BAREME_NATIONAL_2024.NORD[cat] || BAREME_NATIONAL_2024.NORD.C1_10;
    } else if (zone === 'SUD') {
      rate = (cat === 'SUP') ? BAREME_NATIONAL_2024.SUD.SUP : BAREME_NATIONAL_2024.SUD.C1_PLUS;
    } else {
      rate = { repas: 10000, hotel: 10000 }; 
    }
    const start = new Date(plannedOM.startDate);
    const end = new Date(plannedOM.endDate);
    const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) || 1;
    let total = (rate.repas + rate.hotel) * diff;
    if (plannedOM.transport.includes('Personnel')) total += plannedOM.kmDistance * BAREME_KILOMETRIQUE_2024;
    return { total, repas: rate.repas * diff, hotel: rate.hotel * diff, days: diff, repasRate: rate.repas, hotelRate: rate.hotel };
  };

  const exportFullMission = async () => {
    const doc = new jsPDF();
    const primaryColor = [0, 92, 69];
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 20, 'F');
    doc.setTextColor(255,255,255);
    doc.setFontSize(14); doc.text('ORDRE DE MISSION OFFICIEL', 105, 12, { align: 'center' });
    doc.setTextColor(50,50,50); doc.setFontSize(10);
    doc.text(\`Référence : \${plannedOM.refNum}\`, 10, 30);
    doc.text(\`Agent : \${plannedOM.agentName}\`, 10, 40);
    doc.text(\`Objet : \${plannedOM.subject}\`, 10, 50, { maxWidth: 190 });
    doc.text(\`Destination : \${plannedOM.wilaya} (\${plannedOM.zone})\`, 10, 60);
    doc.text(\`Période : \${plannedOM.startDate} au \${plannedOM.endDate}\`, 10, 70);
    const blob = doc.output('blob');
    setPreviewUrl(URL.createObjectURL(blob));
  };

  const validateAndSubmitLiquidation = async () => {
    const est = getEstimation();
    const liqTotal = (actualExecution.repasCount * (est.repas / est.days)) + (actualExecution.hotelNights * (est.hotel / est.days));
    try {
      await axios.patch(\`\${API}/missions/\${selectedMission.id}\`, { 
        actual_repas_count: actualExecution.repasCount, actual_hotel_nights: actualExecution.hotelNights, 
        actual_total: liqTotal, status: 'LIQUIDÉ' 
      }, { headers: hdrs() });
      alert("Mission Liquidée !");
      setActiveTab('suivi');
      fetchData();
    } catch (e:any) {
      alert("Erreur");
    }
  };

  const injectMissionData = (m: any) => {
     setSelectedMission(m); setMissionStep(m.status);
     setPlannedOM({ ...plannedOM, refNum: m.ref_num, subject: m.subject, wilaya: m.wilaya, startDate: m.start_date, endDate: m.end_date, transport: m.transport, kmDistance: m.km_distance, zone: m.zone, categorie: m.categorie || 'C1_10', agentName: \`\${m.emp_last || ''} \${m.emp_first || ''}\` });
     setActualExecution({ ...actualExecution, repasCount: m.actual_repas_count || 0, hotelNights: m.actual_hotel_nights || 0 });
     setActiveTab('demande');
  };

  if (loading) return <div className="p-20 text-center text-[#0a5c45] font-bold text-xl">Calcul du Workflow...</div>;

  return (
    <div className="min-h-screen bg-[#f8fafc] p-4 md:p-8 font-['DM_Sans'] text-left">
      <div className="flex gap-4 mb-4">
         {(user?.role === 'Manager' || user?.role === 'Admin') && (
            <button onClick={() => { setSelectedMission(null); setActiveTab('demande'); }} className={\`px-6 py-3 rounded-xl font-bold transition-all \${activeTab === 'demande' && !selectedMission ? 'bg-[#0a5c45] text-white shadow-lg' : 'bg-white text-slate-500 border'}\`}>Créer une Mission</button>
         )}
         <button onClick={() => { setSelectedMission(null); setActiveTab('suivi'); }} className={\`px-6 py-3 rounded-xl font-bold transition-all \${activeTab === 'suivi' ? 'bg-[#0a5c45] text-white shadow-lg' : 'bg-white text-slate-500 border'}\`}>Tableau de Suivi</button>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm mb-8 border overflow-x-auto">
         <div className="flex justify-between items-center min-w-[800px] relative px-10">
            <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-100 -translate-y-1/2"></div>
            <div className="absolute top-1/2 left-0 h-0.5 bg-[#0a5c45] -translate-y-1/2 transition-all duration-500" style={{ width: \`\${(WORKFLOW_STEPS.findIndex(s => s.id === (selectedMission?.status || missionStep)) / (WORKFLOW_STEPS.length - 1)) * 100}%\` }}></div>
            {WORKFLOW_STEPS.map((step, idx) => {
               const isActive = WORKFLOW_STEPS.findIndex(s => s.id === (selectedMission?.status || missionStep)) >= idx;
               const isCurrent = (selectedMission?.status || missionStep) === step.id;
               return (
                  <div key={step.id} className="relative z-10 flex flex-col items-center gap-2">
                     <div className={\`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all \${isCurrent ? 'bg-[#c8973a] border-white' : isActive ? 'bg-[#0a5c45] border-white' : 'bg-white border-slate-200'}\`}>
                        {isActive && !isCurrent ? <CheckCircle2 size={18} className="text-white"/> : <span className={\`text-xs font-bold \${isCurrent ? 'text-white' : 'text-slate-400'}\`}>{idx + 1}</span>}
                     </div>
                     <p className={\`text-[10px] font-bold uppercase \${isCurrent ? 'text-slate-900' : 'text-slate-400'}\`}>{step.label}</p>
                  </div>
               );
            })}
         </div>
      </div>

      {activeTab === 'suivi' ? (
          <div className="bg-white rounded-[2rem] p-8 shadow-sm border mb-8 overflow-x-auto">
             <h3 className="text-2xl font-black text-slate-800 mb-6">Missions ({missions.length})</h3>
             <table className="w-full text-left text-sm text-slate-600">
               <thead className="bg-[#0a5c45]/5 text-[#0a5c45] uppercase text-[10px] font-black">
                 <tr>
                   <th className="p-4 rounded-l-xl">Réf / Agent</th>
                   <th className="p-4">Destination</th>
                   <th className="p-4">Statut</th>
                   <th className="p-4">Alerte</th>
                   <th className="p-4 rounded-r-xl text-right">Actions</th>
                 </tr>
               </thead>
               <tbody>
                  {missions.map((m: any) => {
                     let nxt = ''; let btnLabel = ''; let canAction = false; let role = user?.role;
                     if (m.status === 'BROUILLON') { nxt = 'VALIDÉ'; btnLabel = 'Valider (RH)'; if(role === 'RH' || role === 'Admin') canAction = true; }
                     else if (m.status === 'VALIDÉ') { nxt = 'EN COURS'; btnLabel = 'Débuter'; if(role === 'Salarié' || role === 'Admin') canAction = true; }
                     else if (m.status === 'EN COURS') { nxt = 'EXÉCUTÉ'; btnLabel = 'Rapport Retour'; if(role === 'Manager' || role === 'Admin') canAction = true; }
                     else if (m.status === 'EXÉCUTÉ') { nxt = 'LIQUIDÉ'; btnLabel = 'Liquider'; if(role === 'Comptable' || role === 'Admin') canAction = true; }
                     else if (m.status === 'LIQUIDÉ') { nxt = 'PAYÉ'; btnLabel = 'Payer'; if(role === 'Trésorier' || role === 'Admin') canAction = true; }
                     else if (m.status === 'PAYÉ') { nxt = 'ARCHIVÉ'; btnLabel = 'Archiver'; if(role === 'RH' || role === 'Admin') canAction = true; }

                     return (
                       <tr key={m.id} className="border-b hover:bg-slate-50 transition-colors">
                         <td className="p-4 font-bold text-slate-800">
                           <p>{m.ref_num}</p>
                           <p className="text-xs text-[#0a5c45] font-black">
                              {(m.emp_last || m.emp_first) ? \`\${m.emp_last} \${m.emp_first}\` : \`Agent #\${m.matricule || '?'}\`}
                           </p>
                         </td>
                         <td className="p-4">{m.wilaya}</td>
                         <td className="p-4">
                           <span className={\`px-3 py-1 text-xs font-bold rounded-full \${m.status==='ARCHIVÉ'?'bg-slate-900 text-white':'bg-blue-50 text-blue-700'}\`}>{m.status}</span>
                         </td>
                         <td className="p-4">
                            {m.alert_blocked && <span className="p-1 px-2 bg-amber-100 text-amber-700 rounded-md text-[10px] font-bold">Retard >3j</span>}
                            {m.alert_liquidation && <span className="p-1 px-2 bg-red-100 text-red-700 rounded-md text-[10px] font-bold ml-1">Liquidation</span>}
                         </td>
                         <td className="p-4 text-right flex justify-end gap-2">
                           <button onClick={() => injectMissionData(m)} className="px-3 py-1.5 bg-slate-100 rounded-lg text-xs font-bold">Détails</button>
                           {canAction && <button onClick={() => updateMissionStatus(m.id, nxt)} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold shadow-md">{btnLabel} →</button>}
                         </td>
                       </tr>
                     );
                  })}
               </tbody>
             </table>
          </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white rounded-[2rem] p-10 shadow-sm border">
             <div className="flex items-center justify-between mb-8 border-b pb-6">
                <div><h3 className="text-2xl font-black text-slate-800">Ordre de Mission : {selectedMission?.status || 'Nouveau'}</h3></div>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="space-y-4">
                    {!selectedMission && (
                    <div className="relative">
                       <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Rechercher Agent (Nom/Matricule) *</label>
                       <div className="flex gap-2">
                          <div className="relative flex-1">
                             <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/>
                             <input 
                                type="text" 
                                placeholder="Taper le nom..." 
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="w-full pl-10 p-3 rounded-xl border border-slate-200 focus:border-[#0a5c45] outline-none font-bold"
                             />
                          </div>
                       </div>
                       
                       {searchQuery && filteredEmployees.length > 0 && (
                          <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-in slide-in-from-top-2">
                             {filteredEmployees.map((e: any) => (
                                <button 
                                   key={e.id}
                                   onClick={() => {
                                      setEmployee(e);
                                      setPlannedOM({...plannedOM, agentName: \`\${e.last_name} \${e.first_name}\`, grade: e.category?.toString() || '12'});
                                      setSearchQuery('');
                                   }}
                                   className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-colors border-b last:border-0"
                                >
                                   <div className="flex items-center gap-3">
                                      <div className="bg-slate-100 p-2 rounded-lg text-slate-500"><User size={18}/></div>
                                      <div className="text-left">
                                         <p className="font-black text-slate-800">{e.last_name} {e.first_name}</p>
                                         <p className="text-[10px] text-slate-400 font-bold uppercase">Matricule: {e.matricule} • {e.job_title}</p>
                                      </div>
                                   </div>
                                   <ArrowRight size={16} className="text-slate-300"/>
                                </button>
                             ))}
                          </div>
                       )}
                       
                       {employee && (
                          <div className="mt-4 p-4 bg-[#0a5c45]/5 rounded-2xl border border-[#0a5c45]/20 flex items-center gap-3">
                             <div className="bg-[#0a5c45] p-2 rounded-lg text-white"><CheckCircle2 size={18}/></div>
                             <div>
                                <p className="text-[10px] font-bold text-[#0a5c45] uppercase">Agent Sélectionné</p>
                                <p className="font-black text-slate-800">{employee.last_name} {employee.first_name}</p>
                             </div>
                             <button onClick={() => setEmployee(null)} className="ml-auto text-slate-400 hover:text-red-500"><X size={20}/></button>
                          </div>
                       )}
                    </div>
                    )}
                   <div><label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Sujet de Mission</label><textarea value={plannedOM.subject} onChange={e => setPlannedOM({...plannedOM, subject: e.target.value})} className="w-full p-4 rounded-xl border h-32"></textarea></div>
                </div>
                <div className="space-y-4">
                   <div className="grid grid-cols-2 gap-4">
                      <div><label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Zone Géo.</label><select value={plannedOM.zone} onChange={e => setPlannedOM({...plannedOM, zone: e.target.value})} className="w-full p-4 rounded-xl border"><option value="NORD">Nord</option><option value="SUD">Sud</option><option value="ETRANGER">International</option></select></div>
                      <div><label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Ville</label><input type="text" value={plannedOM.wilaya} onChange={e => setPlannedOM({...plannedOM, wilaya: e.target.value})} className="w-full p-4 rounded-xl border"/></div>
                   </div>
                   <div className="grid grid-cols-2 gap-4">
                      <div><label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Début</label><input type="date" value={plannedOM.startDate} onChange={e => setPlannedOM({...plannedOM, startDate: e.target.value})} className="w-full p-4 rounded-xl border"/></div>
                      <div><label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Fin</label><input type="date" value={plannedOM.endDate} onChange={e => setPlannedOM({...plannedOM, endDate: e.target.value})} className="w-full p-4 rounded-xl border"/></div>
                   </div>
                   <div><label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Transport</label><select value={plannedOM.transport} onChange={e => setPlannedOM({...plannedOM, transport: e.target.value})} className="w-full p-4 rounded-xl border font-bold"><option>Véhicule Service</option><option>Véhicule Perso (8 DA/km)</option><option>Transport Public</option></select></div>
                </div>
             </div>
             <div className="flex gap-4">
                <button onClick={exportFullMission} className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-bold">Générer PDF</button>
                {(user?.role === 'Manager' || user?.role === 'Admin') && !selectedMission && (
                   <button onClick={submitNewMission} className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-lg shadow-emerald-600/20">Initialiser la Mission ✓</button>
                )}
             </div>
          </div>
          
          <div className="bg-white rounded-[2rem] p-8 shadow-sm border h-fit">
              <h4 className="font-black text-slate-800 mb-6 flex items-center gap-2"><Scale size={18} className="text-[#c8973a]"/> Estimation Budgétaire</h4>
              <div className="space-y-4">
                <div className="flex justify-between border-b pb-2"><span className="text-slate-400 font-bold text-xs uppercase">Restauration</span><span className="font-black">{getEstimation().repas.toLocaleString()} DA</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-slate-400 font-bold text-xs uppercase">Hébergement</span><span className="font-black">{getEstimation().hotel.toLocaleString()} DA</span></div>
                <div className="bg-slate-900 p-4 rounded-2xl text-white flex justify-between items-center"><span className="font-bold text-xs uppercase text-emerald-400">Total</span><span className="text-xl font-black">{getEstimation().total.toLocaleString()} DA</span></div>
              </div>
          </div>
      </div>
      )}

      {previewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
           <div className="bg-white w-full max-w-5xl h-[90vh] rounded-[2rem] overflow-hidden flex flex-col shadow-2xl">
              <div className="p-6 border-b flex justify-between items-center"><h3 className="font-black text-xl">Aperçu PDF</h3><button onClick={() => setPreviewUrl(null)} className="p-2 border rounded-full"><X/></button></div>
              <iframe src={previewUrl} className="flex-1 w-full border-none"></iframe>
           </div>
        </div>
      )}
    </div>
  );
}
`;

fs.writeFileSync('src/pages/Missions.tsx', content);
console.log('Missions.tsx rebuilt with search and aliased names');
