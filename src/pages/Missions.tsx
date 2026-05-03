import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  PlaneTakeoff, FilePlus, History, BarChart3, Scale, Download, 
  CheckCircle2, Clock, MapPin, AlertCircle, ShieldCheck, FileText, 
  Search, ArrowRight, UserCheck, Wallet, Lock
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { missionCalculator } from '../services/missionCalculator';
import { generateOrdreMission } from '../services/ordreMissionGenerator';
import { generateAvisVirement, type CompanySettings, type AvisVirementData } from '../services/avisVirementGenerator';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

const STEPS = [
  { id: 'BROUILLON',    label: 'Création',             role: 'Responsable RH',     roleKey: 'RH',         color: 'blue' },
  { id: 'VALIDÉ_RH',    label: 'Validation RH',        role: 'Service Comptable',  roleKey: 'Comptable',  color: 'purple' },
  { id: 'ESTIMATION',   label: 'Estimation Budgétaire', role: 'Service Comptable',  roleKey: 'Comptable',  color: 'amber' },
  { id: 'EN_COURS',     label: 'Exécution Mission',     role: 'Service Comptable',  roleKey: 'Comptable',  color: 'indigo' },
  { id: 'LIQUIDÉ',      label: 'Vérification Fonds',    role: 'Service Comptable',  roleKey: 'Comptable',  color: 'emerald' },
  { id: 'CONFORME',     label: 'Conformité Audit',      role: 'Terminé',            roleKey: 'Admin',      color: 'slate' },
];

export default function Missions({ user }: { user: any }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [missions, setMissions] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchAgent, setSearchAgent] = useState('');
  const [selectedAgent, setSelectedAgent] = useState<any>(null);
  
  // Create Mission Modal
  const [showCreate, setShowCreate] = useState(false);
  const [newMission, setNewMission] = useState({ destination: '', motif: '', date_start: '', date_end: '' });
  
  // Liquidation Modal
  const [showLiquidation, setShowLiquidation] = useState(false);
  const [liquidationMission, setLiquidationMission] = useState<any>(null);
  const [actuals, setActuals] = useState({ meals: 0, nights_in_wilaya: 0, nights_out_wilaya: 0, total_km: 0 });
  const [legs, setLegs] = useState([{ from: '', to: '', date_depart: '', heure_depart: '', date_arrivee: '', heure_arrivee: '', transport: 'Véhicule Service' }]);
  const [calculated, setCalculated] = useState({ total: 0, repas: 0, hotel_wilaya: 0, hotel_out: 0, transport: 0 });
  const [companySettings, setCompanySettings] = useState<CompanySettings>({
    wilaya: 'NAAMA', organisme_nom: '', ordonnateur_adresse: '', rib_emetteur: '',
  });

  const fetchCompanySettings = async () => {
    try {
      const { data } = await axios.get(`${API}/settings/company`, { headers: hdrs() });
      if (data) setCompanySettings(data);
    } catch {}
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Real-time calculation for liquidation
  useEffect(() => {
    if (showLiquidation && liquidationMission) {
      const runCalc = async () => {
        try {
           const legalRes = await axios.get(`${API}/legal/texts`, { params: { query: 'JO-11-2024' }, headers: hdrs() });
           const text = legalRes.data.find((t: any) => t.ref_decret === 'JO-11-2024' || t.text_number === '79-24');
           if (text) {
              const impact = JSON.parse(text.impact_fields || '{}');
              const cat = liquidationMission.categorie || 'C1_10';
              const rates = impact.rates?.[cat] || impact.rates?.['C1_10'];
              if (rates) {
                 const m = (actuals.meals || 0) * (rates.per_diem || rates.meal || 0);
                 const hw = (actuals.nights_in_wilaya || 0) * (rates.hotel_wilaya || rates.hotel || 0);
                 const ho = (actuals.nights_out_wilaya || 0) * (rates.hotel_hors_wilaya || rates.hotel || 0);
                 const tr = (actuals.total_km || 0) * (rates.transport_km || 0);
                 setCalculated({ total: m + hw + ho + tr, repas: m, hotel_wilaya: hw, hotel_out: ho, transport: tr });
                 return;
              }
           }
        } catch (e) {}
        
        // Fallback to old calculator
        const cat = liquidationMission.categorie || 'C1_10';
        const res = await missionCalculator.calculateLiquidation(cat, actuals.meals, actuals.nights_in_wilaya + actuals.nights_out_wilaya);
        setCalculated({ total: res.totalGeneral, repas: res.repasTotal, hotel_wilaya: res.hebergementTotal, hotel_out: 0, transport: 0 });
      };
      runCalc();
    }
  }, [actuals, showLiquidation, liquidationMission]);

  useEffect(() => {
    fetchCompanySettings();
  }, []);

  const fetchData = async () => {
    try {
      const [mRes, eRes] = await Promise.all([
        axios.get(`${API}/missions`, { headers: hdrs() }),
        axios.get(`${API}/employees/all`, { headers: hdrs() })
      ]);
      setEmployees(eRes.data);
      
      let filtered = mRes.data;
      if(user.role === 'Salarié') {
         // Find matching employee by name since we are nominative now
         const me = eRes.data.find((e: any) => 
            (e.email_pro && e.email_pro === user.username) || 
            (e.last_name === user.last_name && e.first_name === user.first_name && user.last_name) ||
            (`${e.first_name} ${e.last_name}`.toLowerCase() === (user.name || '').toLowerCase()) ||
            (`${e.last_name} ${e.first_name}`.toLowerCase() === (user.name || '').toLowerCase())
         );
         filtered = mRes.data.filter((m: any) => m.employee_id === me?.id);
      }
      setMissions(filtered.reverse());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const filteredEmployees = useMemo(() => {
    if (!searchAgent || searchAgent.trim().length < 1) return [];
    const q = searchAgent.toLowerCase().trim();
    return employees.filter(e => 
      (e.last_name || '').toLowerCase().includes(q) || 
      (e.first_name || '').toLowerCase().includes(q) ||
      (e.matricule || '').toString().includes(q)
    ).slice(0, 8);
  }, [searchAgent, employees]);

  const generateProofPDF = (m: any) => {
    const doc = new jsPDF();
    const step = STEPS.find(s => s.id === m.status);
    
    doc.setFontSize(18);
    doc.setTextColor(10, 92, 69);
    doc.text('DOCUMENT DE VALIDATION ADMINISTRATIVE', 105, 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`RÉFÉRENCE MISSION: #${m.id}`, 20, 35);
    doc.text(`ÉTAPE : ${step?.label}`, 20, 40);
    doc.text(`DATE : ${new Date().toLocaleString()}`, 20, 45);

    autoTable(doc, {
      startY: 55,
      head: [['Champ', 'Valeur']],
      body: [
        ['Agent', `${m.emp_last} ${m.emp_first}`],
        ['Destination', m.destination],
        ['Période', `${m.date_start} au ${m.date_end}`],
        ['Statut Actuel', m.status],
        ['Responsable de l\'Étape', step?.role || 'Admin'],
      ],
      headStyles: { fillColor: [10, 92, 69] }
    });

    const finalY = (doc as any).lastAutoTable.finalY + 20;
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text('Signature Électronique Certifiée', 140, finalY);
    doc.setFontSize(8);
    doc.text(`[VALIDÉ PAR : ${user.name}]`, 140, finalY + 5);
    doc.text(`[TIMESTAMP : ${Date.now()}]`, 140, finalY + 10);

    doc.save(`Preuve_Mission_${m.id}_Step_${m.status}.pdf`);
  };

  const handlePrintOM = async (m: any) => {
    const emp = employees.find(e => e.id === m.employee_id) || { last_name: m.emp_last, first_name: m.emp_first };
    await generateOrdreMission(m, emp, companySettings);
  };

  const handleAvisVirement = async (m: any) => {
    const avis: AvisVirementData = {
      type: 'SALAIRE_BANQUE',
      month: new Date(m.date_start).getMonth() + 1,
      year: new Date(m.date_start).getFullYear(),
      montant: m.actual_total || m.total_general || 0,
      beneficiaire_nom: `${m.emp_last} ${m.emp_first}`,
      beneficiaire_rib: employees.find(e => e.id === m.employee_id)?.bank_account || '',
      libelle_custom: `Remboursement Frais de Mission #${m.id} - ${m.destination}`
    };
    await generateAvisVirement('SALAIRE_BANQUE', avis, companySettings);
  };

  const updateStatus = async (m: any, nextStatus: string) => {
    try {
      await axios.patch(`${API}/missions/${m.id}`, { status: nextStatus }, { headers: hdrs() });
      generateProofPDF({ ...m, status: nextStatus });
      fetchData();
    } catch (e: any) {
      alert(e.response?.data?.error || t('common.transition_error'));
    }
  };

  const submitNewMission = async () => {
    if (!selectedAgent) return alert(t('missions.form.select_agent'));
    if (!newMission.destination.trim()) return alert(t('missions.form.dest_required'));
    if (!newMission.date_start) return alert(t('missions.form.start_required'));
    if (!newMission.date_end)   return alert(t('missions.form.end_required'));
    try {
      await axios.post(`${API}/missions`, {
        employee_id: selectedAgent.id,
        destination: newMission.destination,
        motif:       newMission.motif,
        date_start:  newMission.date_start,
        date_end:    newMission.date_end
      }, { headers: hdrs() });
      setShowCreate(false);
      setNewMission({ destination: '', motif: '', date_start: '', date_end: '' });
      setSelectedAgent(null);
      setSearchAgent('');
      fetchData();
    } catch (e: any) {
      alert(e.response?.data?.error || t('missions.form.create_error'));
    }
  };

  const isStuck = (createdAt: string) => {
    const diff = Date.now() - new Date(createdAt).getTime();
    return diff > 3 * 24 * 60 * 60 * 1000; // 3 days
  };

  if (loading) return <div className="p-20 text-center animate-pulse font-black text-[#0a5c45]">{t('common.loading')}</div>;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 font-['DM_Sans'] text-left pb-24">
      
      {/* Header section */}
      <div className="bg-[#0a5c45] rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-8">
         <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full translate-x-1/4 -translate-y-1/4 blur-3xl pointer-events-none"></div>
         <div className="relative z-10">
            <h1 className="text-4xl font-black font-['Playfair_Display'] tracking-tight">{t('missions.title')}</h1>
            <p className="mt-2 text-emerald-100/80 font-bold text-lg">{t('missions.subtitle')}</p>
            <div className="flex gap-3 mt-4 flex-wrap">
               <span className="px-4 py-1.5 bg-white/10 rounded-full text-[10px] uppercase font-black tracking-[0.2em]">{missions.length} {t('missions.active_files')}</span>
               <span className="px-4 py-1.5 bg-[#c8973a] rounded-full text-[10px] uppercase font-black tracking-[0.2em] shadow-lg">{t('missions.pdf_cert')}</span>
               <button 
                  onClick={() => navigate('/legal-watch?query=المرسوم التنفيذي 79-24')}
                  className="px-4 py-1.5 bg-emerald-500/40 hover:bg-emerald-500/60 rounded-full text-[10px] uppercase font-black tracking-[0.2em] flex items-center gap-2 transition-all border border-white/20">
                  <Scale size={12}/> 📖 {t('common.legal')} : 79-24
               </button>
            </div>
         </div>
         {(user.role === 'Manager' || user.role === 'Admin' || user.role === 'RH') && (
            <button onClick={() => setShowCreate(true)} className="relative z-10 px-8 py-4 bg-white text-[#0a5c45] rounded-2xl font-black shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center gap-3">
               <FilePlus size={20}/> {t('missions.create_btn')}
            </button>
         )}
      </div>

      {/* Main Mission List */}
      <div className="bg-white rounded-[3.5rem] shadow-2xl border border-slate-100 p-8">
         <div className="flex items-center gap-4 mb-8">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex-1 flex items-center gap-3">
               <Search className="text-slate-400" size={18}/>
               <input type="text" placeholder={t('missions.search_placeholder')} className="bg-transparent border-none outline-none w-full font-bold text-sm" />
            </div>
            <div className="flex gap-2">
               {['BROUILLON', 'VALIDÉ_RH', 'ESTIMATION', 'EN_COURS', 'LIQUIDÉ', 'CONFORME'].map(s => (
                  <button key={s} className="px-4 py-2 bg-slate-50 text-slate-400 font-black text-[10px] uppercase rounded-xl hover:bg-slate-100 transition-all border border-transparent hover:border-slate-200">{s}</button>
               ))}
            </div>
         </div>

         <div className="grid grid-cols-1 gap-6">
            {missions.map(m => {
               const currentStepIdx = STEPS.findIndex(s => s.id === m.status);
               const stuck = isStuck(m.created_at) && m.status !== 'CONFORME';
               
               return (
                  <div key={m.id} className={`p-8 bg-slate-50 border rounded-[3rem] transition-all group hover:shadow-2xl hover:bg-white ${stuck ? 'border-red-200 bg-red-50/20' : 'border-slate-100'}`}>
                     <div className="flex flex-col xl:flex-row justify-between gap-10">
                        
                        {/* Info Column */}
                        <div className="flex-1 space-y-6">
                           <div className="flex items-start justify-between">
                              <div className="flex items-center gap-4">
                                 <div className="w-16 h-16 bg-[#0a5c45] text-white rounded-[1.5rem] flex items-center justify-center font-black shadow-lg">#{m.id}</div>
                                 <div className="flex flex-col">
                                    <div className="flex items-center gap-3">
                                       <h3 className="text-2xl font-black text-slate-900 tracking-tight">{m.emp_last} {m.emp_first}</h3>
                                       <span className={`px-3 py-1 text-[10px] font-black rounded-full uppercase tracking-wider ${
                                          m.status === 'BROUILLON' ? 'bg-amber-50 text-amber-600 border border-amber-200' :
                                          m.status === 'VALIDÉ_RH' ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                                          m.status === 'ESTIMATION' ? 'bg-orange-50 text-orange-700 border border-orange-200' :
                                          m.status === 'EN_COURS' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                                          m.status === 'LIQUIDÉ' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                          m.status === 'CONFORME' ? 'bg-slate-900 text-white shadow-lg' :
                                          'bg-slate-200 text-slate-500'
                                       }`}>{m.status === 'BROUILLON' ? 'Attente Confirmation RH' : m.status}</span>
                                    </div>
                                    <p className="text-xs text-slate-400 font-black uppercase tracking-widest mt-1 flex items-center gap-2">
                                       <MapPin size={12} className="text-[#c8973a]"/> {m.destination} • {m.date_start}
                                    </p>
                                 </div>
                              </div>
                              {stuck && (
                                 <div className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-600 rounded-2xl animate-pulse">
                                    <AlertCircle size={16}/> <span className="text-[10px] font-black uppercase tracking-widest">ALERTE : Dossier Bloqué (3j+)</span>
                                 </div>
                              )}
                           </div>

                           <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                                 <p className="text-[10px] text-slate-400 uppercase font-black mb-1">Motif</p>
                                 <p className="font-bold text-slate-700 text-sm truncate">{m.motif}</p>
                              </div>
                              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                                 <p className="text-[10px] text-slate-400 uppercase font-black mb-1">Durée Prévue</p>
                                 <p className="font-bold text-slate-700 text-sm">{m.days_planned} Jours</p>
                              </div>
                              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                                 <p className="text-[10px] text-slate-400 uppercase font-black mb-1">Indemnités</p>
                                 <p className="font-bold text-emerald-600 text-sm">{m.indemnity_total?.toLocaleString() || 0} DA</p>
                              </div>
                              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                                 <p className="text-[10px] text-slate-400 uppercase font-black mb-1">Dernière Action</p>
                                 <p className="font-bold text-slate-700 text-xs uppercase">{new Date(m.created_at).toLocaleDateString()}</p>
                              </div>
                           </div>
                        </div>

                        {/* Workflow Column */}
                        <div className="xl:w-[450px] space-y-8">
                           <div className="relative">
                              <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden mb-4">
                                 <div className="h-full bg-emerald-500 transition-all duration-700" style={{ width: `${((currentStepIdx + 1) / STEPS.length) * 100}%` }}></div>
                              </div>
                              <div className="flex justify-between">
                                 {STEPS.map((s, idx) => (
                                    <div key={s.id} className="text-center group/dot relative">
                                       <div className={`w-3 h-3 rounded-full mx-auto transition-all ${idx <= currentStepIdx ? 'bg-emerald-500 scale-125 shadow-lg shadow-emerald-500/30' : 'bg-slate-300'}`}></div>
                                       {idx === currentStepIdx && (
                                          <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
                                             <span className="text-[9px] font-black uppercase text-emerald-600 tracking-tighter">{s.role}</span>
                                          </div>
                                       )}
                                    </div>
                                 ))}
                              </div>
                           </div>

                           <div className="bg-slate-900 rounded-3xl p-6 text-white relative overflow-hidden border-b-4 border-[#c8973a]">
                              <div className="relative z-10 flex items-center justify-between">
                                 <div>
                                    <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">Action Requise par :</p>
                                    <h4 className="text-xl font-black tracking-tight">{STEPS[currentStepIdx]?.role}</h4>
                                    <p className="text-[10px] text-white/50 font-bold uppercase mt-2 italic shadow-sm bg-white/5 px-3 py-1 rounded-lg">PROCHAIN STATUS : {STEPS[currentStepIdx + 1]?.id || 'COMPLÉTÉ'}</p>
                                 </div>
                                 <div className="flex flex-col gap-2">
                                    {/* Strict Role Control */}
                                    {STEPS[currentStepIdx + 1] && (
                                       <button 
                                          onClick={() => {
                                             if (m.status === 'EN_COURS' && (user.role === 'Comptable' || user.role === 'Admin')) {
                                                setLiquidationMission(m);
                                                setShowLiquidation(true);
                                             } else {
                                                updateStatus(m, STEPS[currentStepIdx + 1].id);
                                             }
                                          }}
                                          disabled={
                                             (user.role !== 'Admin' && user.role !== 'Administrateur') && (
                                                 (m.status === 'BROUILLON'  && user.role !== 'RH') ||
                                                 (m.status !== 'BROUILLON' && user.role !== 'Comptable')
                                              )
                                           }
                                          className="p-4 bg-[#c8973a] hover:bg-[#b08532] text-slate-900 rounded-2xl font-black transition-all shadow-xl hover:scale-105 active:scale-95 disabled:opacity-30 disabled:grayscale disabled:hover:scale-100">
                                          {m.status === 'EN_COURS' ? <Scale size={24}/> : <ArrowRight size={24}/>}
                                       </button>
                                    )}
                                    <button onClick={() => generateProofPDF(m)} className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-xl shadow-lg transition-all flex items-center justify-center" title="Preuve de validation">
                                       <ShieldCheck size={18}/>
                                    </button>
                                    <div className="flex gap-2">
                                       <button onClick={() => handlePrintOM(m)} className="flex-1 bg-white/20 hover:bg-white/30 text-white text-[9px] font-black uppercase py-2 rounded-lg flex items-center justify-center gap-1">
                                          <FileText size={12}/> Imprimer OM
                                       </button>
                                       {m.status === 'EN_COURS' && (
                                          <button 
                                             onClick={() => { setLiquidationMission(m); setShowLiquidation(true); }}
                                             className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white text-[9px] font-black uppercase py-2 rounded-lg">
                                             Liquider
                                          </button>
                                       )}
                                       {['LIQUIDÉ', 'CONFORME'].includes(m.status) && (
                                          <button onClick={() => handleAvisVirement(m)} className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-white text-[9px] font-black uppercase py-2 rounded-lg">
                                             Virement
                                          </button>
                                       )}
                                    </div>
                                 </div>
                              </div>
                           </div>
                        </div>

                     </div>
                  </div>
               );
            })}
         </div>
      </div>

      {/* CREATE MODAL */}
      {showCreate && (
         <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[1000] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl p-10 animate-in zoom-in duration-300 relative overflow-hidden">
               <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none rotate-12"><PlaneTakeoff size={150}/></div>
               
               <div className="flex justify-between items-center mb-8">
                  <h2 className="text-3xl font-black text-slate-900 tracking-tight">Nouvel Ordre de Mission</h2>
                  <button onClick={() => setShowCreate(false)} className="w-12 h-12 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition-all font-black">X</button>
               </div>

               <div className="space-y-6">
                  {/* Search Agent */}
                  <div className="relative">
                     <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 ml-1">Sélection de l'Agent</label>
                     <div className="relative">
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
                        <input 
                           type="text" 
                           value={searchAgent}
                           onChange={(e) => { setSearchAgent(e.target.value); setSelectedAgent(null); }}
                           placeholder="Taper le nom ou matricule (1566 agents disponibles)..."
                           className="w-full pl-14 pr-6 py-5 bg-slate-50 border border-slate-100 rounded-3xl font-bold text-slate-700 outline-none focus:ring-4 focus:ring-[#0a5c45]/10 transition-all"
                        />
                     </div>
                     {filteredEmployees.length > 0 && !selectedAgent && (
                        <div className="absolute top-full left-0 w-full mt-2 bg-white border border-slate-100 rounded-[2rem] shadow-2xl z-[9999] overflow-hidden">
                           {filteredEmployees.map(e => (
                              <button key={e.id} onClick={() => { setSelectedAgent(e); setSearchAgent(`${e.last_name || ''} ${e.first_name || ''}`); }} className="w-full p-6 text-left hover:bg-slate-50 flex items-center gap-4 transition-colors">
                                 <div className="w-12 h-12 bg-emerald-100 text-[#0a5c45] rounded-xl flex items-center justify-center font-black">{(e.last_name || '?')[0]}{(e.first_name || '?')[0]}</div>
                                 <div>
                                    <p className="font-black text-slate-800">{e.last_name} {e.first_name}</p>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase">{e.matricule} • {e.grade}</p>
                                 </div>
                              </button>
                           ))}
                        </div>
                     )}
                  </div>

                  {selectedAgent && (
                     <div className="p-6 bg-emerald-50 border border-emerald-100 rounded-3xl flex items-center gap-4 animate-in slide-in-from-top-2">
                        <UserCheck className="text-[#0a5c45]" size={24}/>
                        <div>
                           <p className="text-xs font-black text-emerald-800 uppercase tracking-widest">Agent Identifié</p>
                           <p className="text-emerald-700 font-bold">{selectedAgent.last_name} {selectedAgent.first_name} ({selectedAgent.post})</p>
                        </div>
                     </div>
                  )}

                  <div className="grid grid-cols-2 gap-6">
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Destination</label>
                        <input type="text" value={newMission.destination} onChange={e => setNewMission({...newMission, destination: e.target.value})} className="w-full p-4 bg-slate-50 border rounded-2xl font-bold outline-none" placeholder="Lieu de déplacement" />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Motif Officiel</label>
                        <input type="text" value={newMission.motif} onChange={e => setNewMission({...newMission, motif: e.target.value})} className="w-full p-4 bg-slate-50 border rounded-2xl font-bold outline-none" placeholder="Objet de la mission" />
                     </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Date de Départ</label>
                        <input type="date" value={newMission.date_start} onChange={e => setNewMission({...newMission, date_start: e.target.value})} className="w-full p-4 bg-slate-50 border rounded-2xl font-bold outline-none" />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Date de Fin Prévue</label>
                        <input type="date" value={newMission.date_end} onChange={e => setNewMission({...newMission, date_end: e.target.value})} className="w-full p-4 bg-slate-50 border rounded-2xl font-bold outline-none" />
                     </div>
                  </div>

                  <button 
                     onClick={submitNewMission}
                     className="w-full py-6 mt-4 bg-slate-900 text-white rounded-[2rem] font-black shadow-2xl hover:bg-[#0a5c45] transition-all flex items-center justify-center gap-3">
                     <CheckCircle2 size={24}/> Enregistrer & Envoyer pour Validation RH
                  </button>
               </div>
            </div>
         </div>
      )}

      {/* LIQUIDATION MODAL (PILIER CONFORMITÉ 2026) */}
      {showLiquidation && liquidationMission && (
         <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xl z-[2000] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-2xl rounded-[4rem] shadow-2xl p-12 animate-in zoom-in duration-300 relative overflow-hidden border border-emerald-100">
               <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none -rotate-12"><Scale size={200}/></div>
               
               <div className="flex justify-between items-center mb-10">
                  <div>
                     <h2 className="text-3xl font-black text-slate-900 tracking-tight">Liquidation Fin de Mission</h2>
                     <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Dossier #{liquidationMission.id} • {liquidationMission.emp_last}</p>
                  </div>
                  <button onClick={() => setShowLiquidation(false)} className="w-14 h-14 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition-all font-black shadow-sm">X</button>
               </div>

               <div className="space-y-8">
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-4">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Repas (Unité)</label>
                        <input type="number" value={actuals.meals} onChange={e => setActuals({...actuals, meals: parseInt(e.target.value) || 0})} className="w-full p-4 bg-slate-50 border rounded-2xl font-bold" />
                     </div>
                     <div className="space-y-4">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Distance (KM)</label>
                        <input type="number" value={actuals.total_km} onChange={e => setActuals({...actuals, total_km: parseInt(e.target.value) || 0})} className="w-full p-4 bg-slate-50 border rounded-2xl font-bold" />
                     </div>
                     <div className="space-y-4">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Nuits Wilaya</label>
                        <input type="number" value={actuals.nights_in_wilaya} onChange={e => setActuals({...actuals, nights_in_wilaya: parseInt(e.target.value) || 0})} className="w-full p-4 bg-slate-50 border rounded-2xl font-bold" />
                     </div>
                     <div className="space-y-4">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Nuits Hors Wilaya</label>
                        <input type="number" value={actuals.nights_out_wilaya} onChange={e => setActuals({...actuals, nights_out_wilaya: parseInt(e.target.value) || 0})} className="w-full p-4 bg-slate-50 border rounded-2xl font-bold" />
                     </div>
                  </div>

                  {/* Travel Legs (Verso Table) */}
                  <div className="space-y-4">
                     <div className="flex justify-between items-center">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Étapes du Déplacement (Verso)</label>
                        <button onClick={() => setLegs([...legs, { from: '', to: '', date_depart: '', heure_depart: '', date_arrivee: '', heure_arrivee: '', transport: 'Véhicule Service' }])} className="text-[10px] bg-slate-100 px-3 py-1 rounded-full font-bold">+ Ajouter une étape</button>
                     </div>
                     <div className="max-h-40 overflow-y-auto space-y-3 pr-2">
                        {legs.map((l, i) => (
                           <div key={i} className="p-4 bg-slate-50 border rounded-2xl grid grid-cols-2 gap-3 relative group">
                              <input placeholder="De..." value={l.from} onChange={e => { const nl = [...legs]; nl[i].from = e.target.value; setLegs(nl); }} className="p-2 border rounded-lg text-xs font-bold" />
                              <input placeholder="À..." value={l.to} onChange={e => { const nl = [...legs]; nl[i].to = e.target.value; setLegs(nl); }} className="p-2 border rounded-lg text-xs font-bold" />
                              <div className="flex gap-2">
                                 <input type="date" value={l.date_depart} onChange={e => { const nl = [...legs]; nl[i].date_depart = e.target.value; setLegs(nl); }} className="flex-1 p-2 border rounded-lg text-[10px]" />
                                 <input type="time" value={l.heure_depart} onChange={e => { const nl = [...legs]; nl[i].heure_depart = e.target.value; setLegs(nl); }} className="w-16 p-2 border rounded-lg text-[10px]" />
                              </div>
                              <div className="flex gap-2">
                                 <input type="date" value={l.date_arrivee} onChange={e => { const nl = [...legs]; nl[i].date_arrivee = e.target.value; setLegs(nl); }} className="flex-1 p-2 border rounded-lg text-[10px]" />
                                 <input type="time" value={l.heure_arrivee} onChange={e => { const nl = [...legs]; nl[i].heure_arrivee = e.target.value; setLegs(nl); }} className="w-16 p-2 border rounded-lg text-[10px]" />
                              </div>
                              <button onClick={() => setLegs(legs.filter((_, idx) => idx !== i))} className="absolute -right-2 -top-2 w-6 h-6 bg-red-100 text-red-500 rounded-full hidden group-hover:flex items-center justify-center text-[10px]">X</button>
                           </div>
                        ))}
                     </div>
                  </div>

                  <div className="p-8 bg-slate-900 rounded-[3rem] text-white shadow-2xl relative overflow-hidden border-b-8 border-[#c8973a]">
                     <div className="relative z-10 flex justify-between items-end">
                        <div>
                           <p className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.3em] mb-4">Décompte Final (JO-11-2024)</p>
                           <div className="grid grid-cols-2 gap-x-8 gap-y-1">
                              <p className="text-[10px] font-bold text-white/50">Repas: <span className="text-white">{calculated.repas.toLocaleString()} DA</span></p>
                              <p className="text-[10px] font-bold text-white/50">Transport: <span className="text-white">{calculated.transport.toLocaleString()} DA</span></p>
                              <p className="text-[10px] font-bold text-white/50">Hôtel Wilaya: <span className="text-white">{calculated.hotel_wilaya.toLocaleString()} DA</span></p>
                              <p className="text-[10px] font-bold text-white/50">Hôtel Hors: <span className="text-white">{calculated.hotel_out.toLocaleString()} DA</span></p>
                           </div>
                        </div>
                        <div className="text-right">
                           <p className="text-[10px] font-black text-white/30 uppercase mb-1 tracking-widest">Total Liquidation</p>
                           <p className="text-4xl font-black text-[#c8973a]">{calculated.total.toLocaleString()} <span className="text-sm opacity-50">DA</span></p>
                        </div>
                     </div>
                  </div>

                  <button 
                     onClick={async () => {
                        try {
                           await axios.post(`${API}/ordres-mission/${liquidationMission.id}/liquidation`, { 
                              legs,
                              actuals
                           }, { headers: hdrs() });
                           setShowLiquidation(false);
                           fetchData();
                        } catch (e: any) { alert("Erreur lors de la liquidation"); }
                     }}
                     className="w-full py-6 bg-[#0a5c45] text-white rounded-[2rem] font-black shadow-2xl hover:scale-105 transition-all flex items-center justify-center gap-4">
                     <ShieldCheck size={24}/> Confirmer la Liquidation Administrative
                  </button>
               </div>
            </div>
         </div>
      )}
    </div>
  );
}
