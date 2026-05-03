import { useState, useEffect } from 'react';
import axios from 'axios';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { calculerPaieComplete } from '../utils/calculPaie';
import { 
  Building2, UserCheck, Scale, FileText, Wallet, Clock, CheckCircle2, ChevronDown, MonitorPlay, Search, Download, Calculator, ShieldCheck, FolderOpen 
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

export default function LawnovaSystem() {
  const { t } = useTranslation();
  const [employees, setEmployees] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmp, setSelectedEmp] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // States for tabs or modes
  const [activeTab, setActiveTab] = useState<'paie'|'docs'|'jordap'|'cnr'>('paie');

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const resp = await axios.get(`${API}/employees/all`, { headers: hdrs() });
      const activeEmps = resp.data.filter((e: any) => e.status !== 'INACTIF');
      setEmployees(activeEmps);
      if (activeEmps.length > 0) setSelectedEmp(activeEmps[0]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filteredEmps = employees.filter(e => 
    e.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    e.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.matricule?.includes(searchTerm)
  );

  // Simulation de Retraite (Côté Client pour le Dashboard Visuel)
  const getSimulationCNR = (emp: any) => {
    const today = new Date();
    const bd = new Date(emp.birth_date);
    const rd = new Date(emp.recruitment_date || today);
    const sen = (today.getTime() - rd.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    const age = (today.getTime() - bd.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    const legalAge = emp.gender.includes('F') ? 55 : 60;
    
    return {
      age: Math.floor(age),
      seniority: Math.floor(sen),
      legalAge,
      taux: Math.min(80, Math.max(0, sen) * 2.5),
      eligible: age >= legalAge
    };
  };

  const generateGlobalPDF = () => {
    if (!selectedEmp) return;
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.setTextColor(0, 98, 51);
    doc.text(t('lawnova.pdf.title'), 105, 20, { align: 'center' });
    
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text(t('lawnova.pdf.identity'), 20, 40);
    autoTable(doc, {
      startY: 45,
      head: [[t('common.matricule'), t('rh.employees.form.last_name'), t('rh.employees.form.first_name'), t('rh.employees.table.post'), t('lawnova.folio')]],
      body: [[selectedEmp.matricule, selectedEmp.last_name, selectedEmp.first_name, selectedEmp.post, selectedEmp.folio]]
    });

    const cnr = getSimulationCNR(selectedEmp);
    let finalY = (doc as any).lastAutoTable.finalY + 15;
    
    doc.text(t('lawnova.pdf.cnr_summary'), 20, finalY);
    autoTable(doc, {
      startY: finalY + 5,
      head: [[t('lawnova.cnr.current_age'), t('lawnova.cnr.seniority'), t('lawnova.pdf.acquired_rate'), t('lawnova.pdf.legal_status')]],
      body: [[`${cnr.age} ans`, `${cnr.seniority} ans`, `${cnr.taux.toFixed(2)}%`, cnr.eligible ? t('lawnova.pdf.retireable') : t('lawnova.pdf.active')]]
    });

    finalY = (doc as any).lastAutoTable.finalY + 15;
    doc.text(t('lawnova.pdf.paie_sim'), 20, finalY);
    
    const simPaie = calculerPaieComplete({
      agentId: selectedEmp.id,
      nom: `${selectedEmp.first_name} ${selectedEmp.last_name}`,
      folio: selectedEmp.folio || '901',
      categorie: selectedEmp.category || 10,
      indice: selectedEmp.indice_minimal || 453,
      points: selectedEmp.points_echelon || 0,
      tauxJournalier1989: 2500,
      joursBase: 7.12,
      anneesAnciennete: cnr.seniority,
      heuresTravaillees: 108.33,
      indemnitesActives: { TNP: true, IZG: true }
    });

    autoTable(doc, {
      startY: finalY + 5,
      head: [[t('lawnova.paie.base_salary'), t('monespace.iep'), t('lawnova.pdf.indemnities'), t('lawnova.pdf.brut'), 'IRG', t('lawnova.pdf.net')]],
      body: [[
        Math.round(simPaie.gains.salaireBase).toLocaleString() + ' DA',
        Math.round(simPaie.gains.IEP).toLocaleString() + ' DA',
        Math.round(simPaie.gains.totalIndemnites).toLocaleString() + ' DA',
        Math.round(simPaie.gains.brut).toLocaleString() + ' DA',
        Math.round(simPaie.deductions.IRG).toLocaleString() + ' DA',
        Math.round(simPaie.netAPayer).toLocaleString() + ' DA'
      ]]
    });

    doc.save(`SystemFiche_${selectedEmp.matricule}.pdf`);
  };

  if (loading) return <div className="p-8 text-center font-bold text-[#006233]">{t('lawnova.loading')}</div>;

  const simPaie = selectedEmp ? calculerPaieComplete({
    agentId: selectedEmp.id,
    nom: `${selectedEmp.first_name} ${selectedEmp.last_name}`,
    folio: selectedEmp.folio || '901',
    categorie: selectedEmp.category || 10,
    indice: selectedEmp.indice_minimal || 453,
    points: selectedEmp.points_echelon || 0,
    tauxJournalier1989: 2500,
    joursBase: 7.12,
    anneesAnciennete: getSimulationCNR(selectedEmp).seniority,
    heuresTravaillees: 108.33,
    indemnitesActives: { TNP: true, IZG: true } // Simulation standard
  }) : null;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 min-h-[90vh] flex flex-col">
      
      {/* HEADER TACTIQUE */}
      <div className="bg-[#006233] rounded-[2rem] p-8 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6 shrink-0">
         <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full translate-x-1/3 -translate-y-1/2 blur-2xl pointer-events-none"></div>
         <div className="relative z-10 w-full md:w-auto">
            <h1 className="text-4xl font-black font-['Playfair_Display'] tracking-tight flex items-center gap-4">
              <MonitorPlay size={36} className="text-[#c8973a]"/>
              {t('lawnova.title')}
            </h1>
            <p className="mt-2 text-emerald-100/80 font-medium">{t('lawnova.subtitle')}</p>
         </div>
         <button onClick={generateGlobalPDF} className="px-6 py-4 bg-[#c8973a] text-white rounded-2xl font-black flex items-center gap-3 hover:bg-[#b08532] shadow-lg shadow-gold/20 transition hover:-translate-y-0.5 shrink-0 relative z-10">
            <Download size={20}/> {t('lawnova.export_pdf')}
         </button>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-6">
        
        {/* COLONNE GAUCHE SÉLECTION AGENT */}
        <div className="w-full lg:w-1/3 bg-white rounded-[2rem] shadow-sm border border-slate-200 p-6 flex flex-col h-full shrink-0">
           <h2 className="font-black text-slate-800 flex items-center gap-2 mb-4 text-lg"><UserCheck className="text-[#006233]"/> {t('lawnova.agent_file')}</h2>
           
           <div className="relative mb-6">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder={t('lawnova.search_placeholder')} 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-12 pr-4 py-3 outline-[#006233] text-sm font-bold"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
           </div>

           <div className="flex-1 overflow-y-auto space-y-2 pr-2" style={{ maxHeight: '60vh' }}>
              {filteredEmps.map(emp => (
                <div 
                  key={emp.id} 
                  onClick={() => setSelectedEmp(emp)}
                  className={`p-4 rounded-xl cursor-pointer border transition-all ${selectedEmp?.id === emp.id ? 'bg-[#006233]/5 border-[#006233] shadow-sm scale-100' : 'bg-white border-transparent hover:border-slate-200 hover:bg-slate-50 scale-95 origin-left'}`}
                >
                   <p className="font-black text-slate-800 text-sm">{emp.first_name} {emp.last_name}</p>
                   <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">{emp.matricule}</span>
                      <span className="text-[10px] font-bold uppercase text-white bg-[#c8973a] px-2 py-0.5 rounded-md">{t('lawnova.folio')} {emp.folio}</span>
                   </div>
                </div>
              ))}
           </div>
        </div>

        {/* DETAILS DYNAMIQUES DROITE */}
        {selectedEmp && simPaie && (
          <div className="w-full lg:w-2/3 flex flex-col gap-6">
             
             {/* MENU MODULES */}
             <div className="bg-white p-2 rounded-2xl shadow-sm border border-slate-200 flex gap-2 overflow-x-auto shrink-0">
               {[
                 { id: 'paie', icon: Calculator, label: t('lawnova.tabs.paie') },
                 { id: 'cnr', icon: Clock, label: t('lawnova.tabs.cnr') },
                 { id: 'docs', icon: FolderOpen, label: t('lawnova.tabs.docs') },
                 { id: 'jordap', icon: Scale, label: t('lawnova.tabs.jordap') }
               ].map(tab => (
                 <button 
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold text-xs transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-[#006233] text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>
                   <tab.icon size={16}/> {tab.label}
                 </button>
               ))}
             </div>

             {/* CONTENU DÉTAILLÉ */}
             <div className="flex-1 bg-white rounded-[2rem] shadow-sm border border-slate-200 p-8 overflow-y-auto">
               
               {activeTab === 'paie' && (
                 <div className="space-y-8 animate-in fade-in">
                    <div className="flex items-center gap-3 border-b pb-4">
                       <Wallet className="text-[#006233]" size={32}/>
                       <div>
                         <h3 className="text-xl font-black text-slate-800">{t('lawnova.paie.title')}</h3>
                         <p className="text-sm font-bold text-slate-500">{t('lawnova.paie.subtitle')} {selectedEmp.matricule}</p>
                       </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* TABLE 901 */}
                      <div className={`p-6 rounded-3xl border-2 transition-all ${selectedEmp.folio === '901' ? 'border-[#006233] bg-emerald-50/30 shadow-md' : 'border-slate-100 bg-slate-50/50 opacity-60'}`}>
                         <h4 className="font-black text-slate-800 mb-4 flex items-center gap-2"><div className="w-2 h-2 bg-[#006233] rounded-full"></div> {t('lawnova.paie.t901')}</h4>
                         <div className="space-y-3 text-sm">
                           <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('lawnova.paie.indice')}</span><span className="font-black">{selectedEmp.indice_minimal}</span></div>
                           <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('lawnova.paie.point_val')}</span><span className="font-black">45 DA</span></div>
                           <div className="h-px bg-slate-200 w-full my-2"></div>
                           <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('lawnova.paie.base_salary')}</span><span className="font-black text-[#006233]">{Math.round(selectedEmp.indice_minimal * 45).toLocaleString()} DA</span></div>
                         </div>
                      </div>

                      {/* TABLE 902/904 */}
                      <div className={`p-6 rounded-3xl border-2 transition-all ${selectedEmp.folio === '902' || selectedEmp.folio === '904' ? 'border-[#006233] bg-emerald-50/30 shadow-md' : 'border-slate-100 bg-slate-50/50 opacity-60'}`}>
                         <h4 className="font-black text-slate-800 mb-4 flex items-center gap-2"><div className="w-2 h-2 bg-blue-500 rounded-full"></div> {t('lawnova.paie.t902')}</h4>
                         <div className="space-y-3 text-sm">
                           <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('lawnova.paie.base_1989')}</span><span className="font-black">2 500 DA/j</span></div>
                           <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('lawnova.paie.iep')}</span><span className="font-black">{Math.round(simPaie.gains.IEP).toLocaleString()} DA</span></div>
                           <div className="h-px bg-slate-200 w-full my-2"></div>
                           <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('lawnova.paie.total_brut')}</span><span className="font-black text-blue-600">{Math.round(simPaie.gains.brut).toLocaleString()} DA</span></div>
                         </div>
                      </div>

                      {/* TABLE 912 TP */}
                      <div className={`p-6 rounded-3xl border-2 transition-all ${selectedEmp.folio === '912TP' ? 'border-[#006233] bg-emerald-50/30 shadow-md' : 'border-slate-100 bg-slate-50/50 opacity-60'}`}>
                         <h4 className="font-black text-slate-800 mb-4 flex items-center gap-2"><div className="w-2 h-2 bg-purple-500 rounded-full"></div> {t('lawnova.paie.t912')}</h4>
                         <div className="space-y-3 text-sm">
                           <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('lawnova.paie.hours_worked')}</span><span className="font-black">108.33h</span></div>
                           <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('lawnova.paie.coef')}</span><span className="font-black">108.33 / 173.33</span></div>
                           <div className="h-px bg-slate-200 w-full my-2"></div>
                           <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('lawnova.paie.base_prorated')}</span><span className="font-black text-purple-600">{t('lawnova.paie.calculated_104')}</span></div>
                         </div>
                      </div>

                      {/* TABLE IRG 2022 */}
                      <div className={`p-6 rounded-3xl border-2 border-[#c8973a]/50 bg-amber-50/20 shadow-md`}>
                         <h4 className="font-black text-slate-800 mb-4 flex items-center gap-2"><div className="w-2 h-2 bg-[#c8973a] rounded-full"></div> {t('lawnova.paie.irg_2022')}</h4>
                         <div className="space-y-3 text-sm">
                           <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('lawnova.paie.abattement_cidta')}</span><span className="font-black text-emerald-600">{t('lawnova.paie.active_thresholds')}</span></div>
                           <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('lawnova.paie.taxable_base')}</span><span className="font-black">{Math.round(simPaie.deductions.imposable).toLocaleString()} DA</span></div>
                           <div className="h-px bg-slate-200 w-full my-2"></div>
                           <div className="flex justify-between"><span className="text-slate-500 font-bold">{t('lawnova.paie.irg_deduction')}</span><span className="font-black text-red-500">{Math.round(simPaie.deductions.IRG).toLocaleString()} DA</span></div>
                         </div>
                      </div>
                    </div>
                 </div>
               )}

               {activeTab === 'cnr' && (
                  <div className="space-y-8 animate-in fade-in">
                    <div className="flex items-center gap-3 border-b pb-4">
                       <Clock className="text-[#006233]" size={32}/>
                       <div>
                         <h3 className="text-xl font-black text-slate-800">{t('lawnova.cnr.title')}</h3>
                         <p className="text-sm font-bold text-slate-500">{t('lawnova.cnr.subtitle')} {selectedEmp.last_name}</p>
                       </div>
                    </div>
                    {(() => {
                      const cnr = getSimulationCNR(selectedEmp);
                      return (
                        <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-100 space-y-6">
                           <div className="grid grid-cols-3 gap-6">
                              <div className="bg-white p-4 rounded-xl border border-slate-200 text-center"><p className="text-[10px] uppercase font-bold text-slate-400">{t('lawnova.cnr.current_age')}</p><p className="text-3xl font-black text-slate-800">{cnr.age}</p></div>
                              <div className="bg-white p-4 rounded-xl border border-slate-200 text-center"><p className="text-[10px] uppercase font-bold text-slate-400">{t('lawnova.cnr.seniority')}</p><p className="text-3xl font-black text-[#006233]">{cnr.seniority}</p></div>
                              <div className="bg-white p-4 rounded-xl border border-slate-200 text-center"><p className="text-[10px] uppercase font-bold text-slate-400">{t('lawnova.cnr.cumulative_rate')}</p><p className="text-3xl font-black text-[#c8973a]">{cnr.taux.toFixed(1)}%</p></div>
                           </div>
                           <div className="p-6 bg-[#006233] text-white rounded-2xl flex items-center justify-between">
                             <div>
                               <p className="text-sm font-bold opacity-80 uppercase tracking-widest">{t('lawnova.cnr.decision')}</p>
                               <p className="text-2xl font-black">{cnr.eligible ? t('lawnova.cnr.authorized') : t('lawnova.cnr.not_reached')}</p>
                             </div>
                             {cnr.eligible ? <ShieldCheck size={48} className="opacity-80"/> : <Clock size={48} className="opacity-40"/>}
                           </div>
                        </div>
                      );
                    })()}
                  </div>
               )}

               {activeTab === 'docs' && (
                 <div className="space-y-8 animate-in fade-in">
                    <div className="flex items-center gap-3 border-b pb-4">
                       <FolderOpen className="text-[#006233]" size={32}/>
                       <div>
                         <h3 className="text-xl font-black text-slate-800">{t('lawnova.docs.title')}</h3>
                         <p className="text-sm font-bold text-slate-500">{t('lawnova.docs.subtitle')}</p>
                       </div>
                    </div>
                    
                    <div className="space-y-3">
                       {[
                         { id: 'id1', name: 'Contrat_Recrutement_Initial.pdf', date: selectedEmp.recruitment_date || 'N/A', type: t('lawnova.docs.types.contract') },
                         { id: 'id2', name: 'Arrete_Titularisation.pdf', date: t('lawnova.docs.status.updated'), type: t('lawnova.docs.types.titularization') },
                         { id: 'id3', name: 'Fiche_Paie_Mensuelle_Actuelle.pdf', date: t('lawnova.docs.status.generated'), type: t('lawnova.docs.types.payslip') },
                         { id: 'id4', name: 'Dossier_CNR_Pieces.zip', date: t('lawnova.docs.status.preparation'), type: t('lawnova.docs.types.legal_archive') }
                       ].map(doc => (
                         <div key={doc.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition border border-slate-200 group">
                            <div className="flex items-center gap-4">
                               <FileText className="text-slate-400 group-hover:text-[#006233]"/>
                               <div>
                                 <p className="font-bold text-slate-700 text-sm">{doc.name}</p>
                                 <p className="text-xs text-slate-400">{doc.type} • {doc.date}</p>
                               </div>
                            </div>
                            <button className="px-4 py-2 text-[#006233] text-xs font-black rounded-lg hover:bg-emerald-100 transition">{t('lawnova.docs.download')}</button>
                         </div>
                       ))}
                    </div>
                 </div>
               )}

               {activeTab === 'jordap' && (
                 <div className="space-y-8 animate-in fade-in">
                    <div className="flex items-center gap-3 border-b pb-4">
                       <Scale className="text-[#006233]" size={32}/>
                       <div>
                         <h3 className="text-xl font-black text-slate-800">{t('lawnova.jordap.title')}</h3>
                         <p className="text-sm font-bold text-slate-500">{t('lawnova.jordap.subtitle')}</p>
                       </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6">
                       <div className="bg-amber-50 p-6 rounded-2xl border border-amber-200 flex gap-4">
                          <div className="shrink-0"><Scale className="text-amber-600" size={32}/></div>
                          <div>
                            <h4 className="font-black text-amber-900 text-lg">{t('lawnova.jordap.point_update')}</h4>
                            <p className="text-amber-800 text-sm mt-2">{t('lawnova.jordap.point_desc_1')} <strong className="bg-amber-200 px-2 rounded">{t('lawnova.jordap.point_desc_2')}</strong>{t('lawnova.jordap.point_desc_3')} {selectedEmp.matricule}.</p>
                          </div>
                       </div>

                       <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-200 flex gap-4">
                          <div className="shrink-0"><ShieldCheck className="text-emerald-600" size={32}/></div>
                          <div>
                            <h4 className="font-black text-emerald-900 text-lg">{t('lawnova.jordap.irg_2022')}</h4>
                            <p className="text-emerald-800 text-sm mt-2">{t('lawnova.jordap.irg_desc')}</p>
                          </div>
                       </div>
                    </div>
                 </div>
               )}

             </div>
          </div>
        )}
      </div>
    </div>
  );
}
