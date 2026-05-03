import { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { 
  FileText, Download, CheckCircle, XCircle, Calendar, 
  TrendingUp, Users, AlertCircle, Info, ChevronRight,
  ShieldCheck, Banknote, Landmark, CreditCard, Wallet, RefreshCw, PlaneTakeoff,
  FileStack, FileDown, History, Search, ArrowUpRight
} from 'lucide-react';
import { useNotification } from '../../context/NotificationContext';
import { PAYROLL_REFERENCE_YEAR } from '../../utils/constants.paie';
import { g50Service, G50Data } from '../../services/g50Declaration';
import { dasService } from '../../services/dasDeclaration';
import { generateG50PDF } from '../../services/g50Generator';
import { generateDASPDF } from '../../services/dasGenerator';
import { generateAvisVirement, type CompanySettings } from '../../services/avisVirementGenerator';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

export default function TresorerieDashboard() {
  const { t } = useTranslation();
  const { notify } = useNotification();
  const [rapports, setRapports] = useState<any[]>([]);
  const [avisList, setAvisList] = useState<any[]>([]);
  const [journal, setJournal] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'declarations' | 'journal'>('overview');
  
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(PAYROLL_REFERENCE_YEAR);
  
  const [selectedRapport, setSelectedRapport] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");

  const [g50History, setG50History] = useState<any[]>([]);
  const [g50Current, setG50Current] = useState<G50Data | null>(null);
  const [dasFolio, setDasFolio] = useState('901');
  const [dasRecords, setDasRecords] = useState<any[]>([]);
  const [dasMonthlyData, setDasMonthlyData] = useState<any[]>([]);
  const [companySettings, setCompanySettings] = useState<CompanySettings>({
    wilaya: 'NAAMA', organisme_nom: '', ordonnateur_adresse: '', rib_emetteur: '',
  });

  useEffect(() => {
    fetchData();
  }, [selectedMonth, selectedYear]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [rapRes, avisRes, jourRes, g50Hist, g50Curr, settingsRes] = await Promise.all([
        axios.get(`${API}/tresorerie/rapports?mois=${selectedMonth}&annee=${selectedYear}`, { headers: hdrs() }),
        axios.get(`${API}/tresorerie/avis`, { headers: hdrs() }),
        axios.get(`${API}/tresorerie/journal`, { headers: hdrs() }),
        g50Service.getG50History(),
        g50Service.calculateMonthlyG50(selectedMonth, selectedYear),
        axios.get(`${API}/settings/company`, { headers: hdrs() })
      ]);
      
      setRapports(rapRes.data);
      setAvisList((avisRes.data || []).filter((a: any) => a.mois === selectedMonth && a.annee === selectedYear));
      setJournal(jourRes.data || []);
      setG50History(g50Hist);
      setG50Current(g50Curr);
      if (settingsRes.data) setCompanySettings(settingsRes.data);

      const das = await dasService.aggregateAnnualSalaries(selectedYear, dasFolio);
      setDasRecords(das);
      const { data: monthlyDas } = await axios.get(`${API}/das/monthly-aggregation/${selectedYear}`, { headers: hdrs() });
      setDasMonthlyData(monthlyDas);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const verifyRapport = async (id: number, statut: string) => {
    try {
      await axios.post(`${API}/tresorerie/rapports/${id}/verify`, { statut, motif: rejectReason }, { headers: hdrs() });
      notify("Opération réussie", "success");
      setSelectedRapport(null);
      fetchData();
    } catch (e: any) {
      notify(e.response?.data?.error || "Erreur lors de l'opération", "error");
    }
  };

  const handleSync = async () => {
    setLoading(true);
    try {
      await axios.post(`${API}/tresorerie/recalculate`, { mois: selectedMonth, annee: selectedYear }, { headers: hdrs() });
      notify("Synchronisation effectuée", "success");
      fetchData();
    } catch (e: any) {
      notify("Erreur synchronisation", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateIRGAvis = (item: any) => {
    if (!item) return;
    generateAvisVirement('IRG', {
      type: 'IRG', 
      month: item.mois || item.month || selectedMonth, 
      year: item.annee || item.year || selectedYear,
      montant: item.totalIRG || item.total_irg || 0,
      beneficiaire_nom: 'Direction des Impôts - Recette de Circonscription',
    }, companySettings);
  };

  const handleGenerateCNASAvis = (item: any) => {
    if (!item) return;
    const brut = item.salaireBrut || item.total_brut || 0;
    const montantSalarial = brut * 0.09;
    const montantPatronal = brut * 0.25;
    generateAvisVirement('CNAS', {
      type: 'CNAS', 
      month: item.mois || item.month || selectedMonth, 
      year: item.annee || item.year || selectedYear,
      montant: montantSalarial + montantPatronal,
      montant_salarial: montantSalarial,
      montant_patronal: montantPatronal,
      beneficiaire_nom: 'CNAS - Caisse Nationale des Assurances Sociales',
    }, companySettings);
  };

  const getBadgeColor = (statut: string) => {
    switch (statut) {
      case 'en_attente': return 'bg-orange-50 text-orange-600 border-orange-100';
      case 'verifie': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'rejete': return 'bg-red-50 text-red-600 border-red-100';
      case 'vire': return 'bg-blue-50 text-blue-600 border-blue-100';
      default: return 'bg-slate-50 text-slate-500 border-slate-100';
    }
  };

  const getStatusLabel = (statut: string) => {
    switch (statut) {
      case 'en_attente': return 'En attente';
      case 'verifie': return 'Vérifié';
      case 'rejete': return 'Rejeté';
      case 'vire': return 'Viré';
      default: return statut;
    }
  };

  const totalAVirer = rapports.filter(r => r.statut !== 'rejete').reduce((acc, r) => acc + r.montant_total, 0);
  const countVerified = rapports.filter(r => r.statut === 'verifie' || r.statut === 'vire').length;
  const progress = rapports.length > 0 ? (countVerified / rapports.length) * 100 : 0;

  return (
    <div className="space-y-10 pb-40 text-left animate-in fade-in duration-700">
      
      {/* HEADER SECTION - RE-RE-FIXED */}
      <div className="bg-[#064e3b] p-12 rounded-[4rem] text-white shadow-2xl relative overflow-hidden border-b-8 border-[#d4a853]">
        <div className="flex flex-col lg:flex-row justify-between items-center gap-8 relative z-10">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase mb-2">Trésorerie Lawnova V3</h1>
            <p className="text-emerald-100/60 font-bold uppercase tracking-widest text-xs">Pilotage des flux et déclarations</p>
          </div>
          <div className="flex items-center gap-6 bg-white/10 p-4 rounded-[2rem] backdrop-blur-xl border border-white/20 shadow-inner">
             <div className="flex items-center gap-3">
                <Calendar size={18} className="text-[#d4a853]" />
                <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))} className="bg-transparent text-white font-black uppercase text-xs border-none focus:ring-0 cursor-pointer">
                  {[...Array(12)].map((_, i) => <option key={i} value={i+1} className="text-slate-900">{new Date(0, i).toLocaleString('fr', {month: 'long'}).toUpperCase()}</option>)}
                </select>
             </div>
             <div className="w-px h-6 bg-white/20"></div>
             <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} className="bg-transparent text-white font-black text-xs border-none focus:ring-0 cursor-pointer">
               {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y} className="text-slate-900">{y}</option>)}
             </select>
             <button onClick={handleSync} className="p-3 bg-white/10 hover:bg-[#d4a853] rounded-xl transition-all"><RefreshCw size={16} /></button>
          </div>
        </div>
      </div>

      {/* TABS - RE-RE-FIXED */}
      <div className="flex flex-wrap gap-4 p-2 bg-slate-100/50 rounded-[2.5rem] border border-slate-200/50 w-fit">
        {[
          {id: 'overview', label: 'Dashboard', icon: TrendingUp},
          {id: 'declarations', label: 'Déclarations Fiscales', icon: FileStack},
          {id: 'journal', label: 'Journal & Audit', icon: History}
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-3 px-8 py-4 rounded-[2rem] text-[11px] font-black uppercase tracking-widest transition-all ${activeTab === tab.id ? 'bg-white text-slate-900 shadow-xl' : 'text-slate-400 hover:text-slate-600 hover:bg-white/50'}`}
          >
            <tab.icon size={18} /> {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-10 animate-in slide-in-from-bottom-10 duration-700">
          <div className="bg-white rounded-[4rem] shadow-sm border border-slate-100 p-12">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-12 gap-8">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Flux de Trésorerie</h2>
                <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2">Suivi des virements du mois</p>
              </div>
              <div className="bg-slate-50 p-8 rounded-[3rem] border border-slate-100 flex items-center gap-10">
                <div className="text-right">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">À Verser ce mois</p>
                  <p className="text-3xl font-black text-slate-900 font-mono">{totalAVirer.toLocaleString()} DA</p>
                </div>
                <div className="w-px h-12 bg-slate-200"></div>
                <div className="space-y-2">
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Progression</p>
                   <div className="w-32 h-3 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full transition-all duration-1000" style={{width: `${progress}%`}}></div>
                   </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {['BANQUE', 'CCP', 'CNAS', 'IRG'].map(type => {
                const r = rapports.find(rap => rap.type_rapport === type);
                return (
                  <div key={type} className="p-8 rounded-[3rem] border border-slate-100 bg-slate-50/50 hover:bg-white hover:shadow-2xl transition-all group">
                    <div className="flex justify-between items-start mb-6">
                       <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm text-slate-400 group-hover:text-emerald-600 transition-colors">
                          {type === 'CCP' ? <Wallet size={24}/> : type === 'BANQUE' ? <Landmark size={24}/> : <ShieldCheck size={24}/>}
                       </div>
                       {r && <span className={`text-[9px] font-black uppercase px-3 py-1 rounded-full border ${getBadgeColor(r.statut)}`}>{getStatusLabel(r.statut)}</span>}
                    </div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{type}</p>
                    <p className="text-2xl font-black text-slate-900 font-mono tracking-tighter">{r ? r.montant_total.toLocaleString() : '0'} DA</p>
                  </div>
                )
              })}
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
             <div className="lg:col-span-2 bg-[#fffbeb] rounded-[4rem] p-12 border border-amber-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-amber-200/20 blur-[100px] rounded-full"></div>
                <h3 className="text-xl font-black text-amber-900 mb-4 flex items-center gap-3"><AlertCircle className="text-amber-500" /> Note de Vigilance</h3>
                <p className="text-amber-800/80 font-bold leading-relaxed uppercase text-[11px] tracking-widest">
                  La clôture des opérations bancaires doit être effectuée avant le 20 du mois M+1 pour l'IRG et la CNAS. Toute validation tardive peut entraîner des pénalités Automatiques.
                </p>
             </div>
             <div className="bg-slate-900 rounded-[4rem] p-12 text-white shadow-2xl flex flex-col justify-center items-center text-center">
                <CheckCircle size={48} className="text-emerald-400 mb-6" />
                <h3 className="text-lg font-black uppercase tracking-widest mb-2">Audit Système</h3>
                <p className="text-white/40 text-xs font-bold uppercase tracking-widest">Toutes les transactions sont tracées et cryptées via le journal de trésorerie.</p>
             </div>
          </div>
        </div>
      )}

      {activeTab === 'declarations' && (
        <div className="space-y-12 animate-in slide-in-from-right-10 duration-700">
           {/* G50 SECTION */}
           <div className="bg-white rounded-[4rem] p-12 shadow-sm border border-slate-100">
              <div className="flex justify-between items-center mb-10">
                 <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-primary-50 rounded-3xl flex items-center justify-center text-primary-600"><FileStack size={32}/></div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">Déclaration G50 (Mensuelle)</h2>
                 </div>
                 <button onClick={() => generateG50PDF(g50Current!, companySettings)} className="px-8 py-4 bg-primary-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-primary-700 transition-all flex items-center gap-2">
                    <Download size={18}/> Générer G50
                 </button>
              </div>
              
              <div className="overflow-hidden rounded-[2.5rem] border border-slate-100">
                 <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50">
                       <tr>
                          <th className="p-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Période</th>
                          <th className="p-6 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Montant IRG</th>
                          <th className="p-6 text-[10px] font-black uppercase text-slate-400 tracking-widest text-center">Actions</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                       {g50History.slice(0, 6).map((h, i) => (
                          <tr key={i} className="hover:bg-slate-50 transition-colors">
                             <td className="p-6 font-black text-slate-900">{new Date(0, h.month-1).toLocaleString('fr', {month: 'long'}).toUpperCase()} {h.year}</td>
                             <td className="p-6 font-black text-slate-900 text-right font-mono">{h.total_irg.toLocaleString()} DA</td>
                             <td className="p-6 flex justify-center gap-4">
                                <button onClick={() => handleGenerateIRGAvis(h)} className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-100 transition-all">
                                   <Landmark size={14}/> Avis Virement
                                </button>
                             </td>
                          </tr>
                       ))}
                    </tbody>
                 </table>
              </div>
           </div>

           {/* DAS SECTION */}
           <div className="bg-white rounded-[4rem] p-12 shadow-sm border border-slate-100">
              <div className="flex justify-between items-center mb-10">
                 <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-amber-50 rounded-3xl flex items-center justify-center text-amber-600"><ShieldCheck size={32}/></div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">DAS & CNAS (Sociale)</h2>
                 </div>
                 <div className="flex gap-4">
                    <select value={dasFolio} onChange={e => setDasFolio(e.target.value)} className="bg-slate-50 border-none rounded-2xl px-6 font-black text-xs uppercase tracking-widest">
                       <option value="901">Folio 901 (Permanent)</option>
                       <option value="902">Folio 902 (Contractuel)</option>
                    </select>
                    <button onClick={() => generateDASPDF(selectedYear, dasMonthlyData, companySettings)} className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all">
                       Télécharger DAS
                    </button>
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 {dasMonthlyData.slice(0, 4).map((m, i) => (
                    <div key={i} className="p-8 bg-slate-50 rounded-[3rem] border border-slate-100 flex items-center justify-between">
                       <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{new Date(0, m.month-1).toLocaleString('fr', {month: 'long'}).toUpperCase()}</p>
                          <p className="text-xl font-black text-slate-900 font-mono">{(m.total_brut || 0).toLocaleString()} DA</p>
                       </div>
                       <button onClick={() => handleGenerateCNASAvis(m)} className="p-4 bg-white rounded-2xl text-emerald-600 shadow-sm hover:scale-110 transition-all border border-emerald-50">
                          <Landmark size={20}/>
                       </button>
                    </div>
                 ))}
              </div>
           </div>
        </div>
      )}

      {activeTab === 'journal' && (
        <div className="animate-in slide-in-from-left-10 duration-700">
           <div className="bg-white rounded-[4rem] p-12 shadow-sm border border-slate-100">
              <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase mb-10">Journal de Trésorerie</h2>
              <div className="space-y-4">
                 {journal.slice(0, 15).map((j, i) => (
                    <div key={i} className="p-6 bg-slate-50/50 hover:bg-white hover:shadow-xl transition-all border border-slate-100 rounded-3xl flex items-center justify-between group">
                       <div className="flex items-center gap-6">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${j.montant > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                             {j.operation.includes('Virement') ? <Landmark size={24}/> : <FileText size={24}/>}
                          </div>
                          <div>
                             <p className="font-black text-slate-900 uppercase tracking-widest text-xs">{j.operation}</p>
                             <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.15em] mt-1">{new Date(j.date).toLocaleDateString()} • {j.reference}</p>
                          </div>
                       </div>
                       <p className={`text-xl font-black font-mono ${j.montant > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                          {j.montant > 0 ? '+' : ''}{j.montant.toLocaleString()} DA
                       </p>
                    </div>
                 ))}
              </div>
           </div>
        </div>
      )}
      
      {/* MODAL VIEW */}
      {selectedRapport && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xl z-[100] flex items-center justify-center p-8 animate-in fade-in duration-300">
           <div className="bg-white rounded-[4rem] w-full max-w-2xl shadow-2xl p-12 relative overflow-hidden">
              <button onClick={() => setSelectedRapport(null)} className="absolute top-8 right-8 p-3 hover:bg-slate-100 rounded-full transition-all text-slate-400"><XCircle size={24}/></button>
              <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase mb-8">Détails de la Validation</h3>
              <div className="space-y-8">
                 <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Rapport de {selectedRapport.type_rapport}</p>
                    <p className="text-3xl font-black text-slate-900 font-mono">{selectedRapport.montant_total.toLocaleString()} DA</p>
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <button onClick={() => verifyRapport(selectedRapport.id, 'verifie')} className="py-6 bg-[#064e3b] text-white rounded-[2rem] font-black text-xs uppercase tracking-widest hover:scale-105 transition-all">Valider & Confirmer</button>
                    <button onClick={() => verifyRapport(selectedRapport.id, 'rejete')} className="py-6 bg-red-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest hover:scale-105 transition-all">Rejeter</button>
                 </div>
              </div>
           </div>
        </div>
      )}

    </div>
  );
}
