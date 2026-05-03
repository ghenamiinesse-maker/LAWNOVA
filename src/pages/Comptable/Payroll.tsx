import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Wallet, Play, Info, Download, AlertTriangle,
  Eye, FileSpreadsheet, Check, Plus, Trash2, ToggleLeft, ToggleRight, X,
  FileText, Receipt, Banknote, ShieldCheck, TrendingUp, Calendar, ArrowRight
} from 'lucide-react';
import {
  generatePayslipPDF,
  generatePayrollStatePDF,
  generateMandatPDF,
  generateCNASPDF,
  generateVirementPDF,
} from '../../utils/pdfExports';
import { generateBulletinPaie } from '../../services/bulletinPaieGenerator';
import { useNotification } from '../../context/NotificationContext';
import { INDEMNITES_LABELS, PAYROLL_REFERENCE_YEAR } from '../../utils/constants.paie';

const FOLIOS = [
  { id: '901', label: '901 - Fonctionnaires' },
  { id: '902', label: '902 - Contractuels TC' },
  { id: '904', label: '904 - Temporaires' },
  { id: '912TC', label: '912 - TC' },
  { id: '912TP', label: '912 - TP' },
  { id: 'ILU', label: 'ILU - Élus' },
];

const fmt = (n: number) => Math.round(n || 0).toLocaleString('fr-DZ');

export default function Payroll({ user }: { user: any }) {
  const { notify } = useNotification();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [month, setMonth] = useState(1);
  const [year, setYear] = useState(PAYROLL_REFERENCE_YEAR);
  const [activeFolio, setActiveFolio] = useState('901');
  const [reports, setReports] = useState<any[]>([]);
  const [payrollStatus, setPayrollStatus] = useState('NON_CALCULE');
  const [selectedAgent, setSelectedAgent] = useState<any>(null);
  const [indemnityTab, setIndemnityTab] = useState<'detail' | 'indemnities'>('detail');
  const [company, setCompany] = useState<any>(null);

  const [indemnities, setIndemnities] = useState<any[]>([]);
  const [indForm, setIndForm] = useState({ name: '', code: '', type: 'FIXED', value: 0 });
  const [indLoading, setIndLoading] = useState(false);

  const token = () => localStorage.getItem('token');
  const headers = () => ({ Authorization: `Bearer ${token()}` });

  const fetchReports = async () => {
    try {
      const { data } = await axios.get(`/api/payroll/reports?month=${month}&year=${year}&folio=${activeFolio}`, { headers: headers() });
      setReports(data.map((r: any) => ({
        ...r,
        alerts: (() => { try { return r.alerts ? JSON.parse(r.alerts) : []; } catch { return []; } })(),
        indemnitiesDetail: (() => { try { return r.indemnities_json ? JSON.parse(r.indemnities_json) : {}; } catch { return {}; } })(),
        customDetail: (() => { try { return r.custom_indemnities_detail ? JSON.parse(r.custom_indemnities_detail) : []; } catch { return []; } })(),
      })));
      setPayrollStatus(data.length > 0 ? data[0].status : 'NON_CALCULE');
    } catch (err: any) { 
      setReports([]); 
      setPayrollStatus('NON_CALCULE');
      const msg = err.response?.data?.error || 'Erreur de chargement';
      if (err.response?.status !== 404) notify(msg, 'error');
    }
  };

  const fetchIndemnities = async (empId: number) => {
    try {
      const { data } = await axios.get(`/api/indemnities/${empId}`, { headers: headers() });
      setIndemnities(data);
    } catch { setIndemnities([]); }
  };

  useEffect(() => { 
    fetchReports(); 
    const fetchCompany = async () => {
      try {
        const { data } = await axios.get('/api/company-settings', { headers: headers() });
        setCompany(data);
      } catch (e) {
        console.error("Erreur chargement paramètres entreprise", e);
      }
    };
    fetchCompany();
  }, [month, year, activeFolio]);
  useEffect(() => {
    if (selectedAgent) {
      fetchIndemnities(selectedAgent.employee_id || selectedAgent.id);
      setIndemnityTab('detail');
    }
  }, [selectedAgent]);

  const handleCalculate = async () => {
    setLoading(true);
    try {
      const { data } = await axios.post('/api/payroll/calculate', { month, year, folio: activeFolio }, { headers: headers() });
      await fetchReports();
      if (data.processed > 0) {
        notify(`Succès: ${data.processed} agents calculés pour le Folio ${activeFolio} !`, 'success');
      } else {
        notify(`Avertissement: Aucun agent trouvé pour le Folio ${activeFolio}.`, 'warning');
      }
    } catch (err: any) {
      notify(err.response?.data?.error || 'Échec du calcul', 'error');
    } finally { setLoading(false); }
  };

  const updateStatus = async (s: string) => {
    try {
      await axios.patch('/api/payroll/status', { month, year, folio: activeFolio, status: s }, { headers: headers() });
      setPayrollStatus(s);
      fetchReports();
      const statusLabels: Record<string, string> = {
        'en_attente_RH': 'En attente RH',
        'validé_RH': 'Validé par RH',
        'validé_comptable': 'Validé par Comptable',
        'prêt_virement': 'Prêt pour virement',
        'PAYÉ': 'Payé'
      };
      notify(`Statut mis à jour : ${statusLabels[s] || s}`, 'info');
    } catch (err: any) { notify(err.response?.data?.error || 'Erreur statut', 'error'); }
  };

  const addIndemnity = async () => {
    if (!indForm.name || !selectedAgent) return;
    setIndLoading(true);
    try {
      await axios.post('/api/indemnities', {
        employee_id: selectedAgent.employee_id || selectedAgent.id,
        ...indForm,
      }, { headers: headers() });
      setIndForm({ name: '', code: '', type: 'FIXED', value: 0 });
      await fetchIndemnities(selectedAgent.employee_id || selectedAgent.id);
      notify("Indemnité ajoutée. Recalcul en cours...", "success");
      await axios.post('/api/payroll/calculate', { month, year, folio: activeFolio }, { headers: headers() });
      fetchReports();
    } catch { notify("Erreur ajout", "error"); }
    finally { setIndLoading(false); }
  };

  const toggleIndemnity = async (id: number, current: number) => {
    await axios.patch(`/api/indemnities/${id}`, { is_active: current ? 0 : 1 }, { headers: headers() });
    fetchIndemnities(selectedAgent.employee_id || selectedAgent.id);
    notify("Indemnité mise à jour", "info");
  };

  const deleteIndemnity = async (id: number) => {
    if (!confirm('Supprimer cette indemnité ?')) return;
    await axios.delete(`/api/indemnities/${id}`, { headers: headers() });
    fetchIndemnities(selectedAgent.employee_id || selectedAgent.id);
    await axios.post('/api/payroll/calculate', { month, year, folio: activeFolio }, { headers: headers() });
    fetchReports();
    notify("Indemnité supprimée", "warning");
  };

  const exportPDF = async (type: string, data?: any) => {
    try {
      if (type === 'Bulletin') {
        const success = await generateBulletinPaie(data, data, company);
        if (success) notify(`Bulletin de paie généré`, 'success');
      }
      else if (type === 'EtatPaie') generatePayrollStatePDF(reports, month, year, activeFolio);
      else if (type === 'Mandat') generateMandatPDF(reports, month, year, activeFolio);
      else if (type === 'CNAS') generateCNASPDF(reports, month, year);
      else if (type === 'Virement') generateVirementPDF(reports, month, year, 'CCP');
      if (type !== 'Bulletin') notify(`Export ${type} réussi`, 'success');
    } catch { notify('Erreur Export PDF', 'error'); }
  };

  const totals = {
    brut: reports.reduce((a,r)=>a+(r.gross_salary||0),0),
    cnas: reports.reduce((a,r)=>a+(r.cnas||0),0),
    irg:  reports.reduce((a,r)=>a+(r.irg||0),0),
    net:  reports.reduce((a,r)=>a+(r.net_salary||0),0),
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-1000 p-2 lg:p-6" dir="ltr">
      {/* Premium Header */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-8">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 bg-primary-500 rounded-full animate-bounce"></span>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Gestion Financière</span>
          </div>
          <h1 className="text-5xl lg:text-6xl font-black text-slate-900 tracking-tight">Moteur de <span className="text-primary-600">Paie</span></h1>
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <p className="text-slate-500 font-medium text-xl mr-4 uppercase tracking-tighter">Conformité Algérienne</p>
            <button 
              onClick={() => navigate(`/legal-watch?query=قانون المالية ${PAYROLL_REFERENCE_YEAR}`)}
              className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full text-[9px] font-black uppercase border border-slate-200 transition-all flex items-center gap-1">
              📖 LF {PAYROLL_REFERENCE_YEAR}
            </button>
            <button 
              onClick={() => navigate('/legal-watch?query=IRG')}
              className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full text-[9px] font-black uppercase border border-slate-200 transition-all flex items-center gap-1">
              📖 Barème IRG
            </button>
            <button 
              onClick={() => navigate('/legal-watch?query=CNAS')}
              className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full text-[9px] font-black uppercase border border-slate-200 transition-all flex items-center gap-1">
              📖 Taux CNAS
            </button>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-4 bg-white/70 backdrop-blur-3xl p-4 rounded-[3rem] shadow-2xl shadow-slate-200/40 border border-white">
          <select className="bg-slate-50 px-6 py-4 rounded-[2rem] font-black text-slate-700 outline-none hover:bg-white transition-colors cursor-pointer" value={month} onChange={e=>setMonth(+e.target.value)}>
            {Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{new Date(0,i).toLocaleString('fr',{month:'long'})}</option>)}
          </select>
          <select className="bg-slate-50 px-6 py-4 rounded-[2rem] font-black text-slate-700 outline-none hover:bg-white transition-colors cursor-pointer" value={year} onChange={e=>setYear(+e.target.value)}>
            {[PAYROLL_REFERENCE_YEAR - 2, PAYROLL_REFERENCE_YEAR - 1, PAYROLL_REFERENCE_YEAR, PAYROLL_REFERENCE_YEAR + 1].map(y=><option key={y} value={y}>{y}</option>)}
          </select>
          {(user?.role === 'Admin' || user?.role === 'Administrateur' || user?.role === 'RH') && (
            <button onClick={handleCalculate} disabled={loading}
              className="flex items-center gap-3 px-10 py-5 bg-primary-500 text-white rounded-[2.5rem] font-black hover:bg-primary-600 hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-primary-500/40 disabled:opacity-50">
              <Play size={20} strokeWidth={3}/> {loading ? 'Calcul…' : 'Calculer le Folio'}
            </button>
          )}
        </div>
      </div>

      {/* Modern Tabs */}
      <div className="flex overflow-x-auto gap-4 pb-2 scrollbar-none px-4">
        {FOLIOS.map(f=>(
          <button key={f.id} onClick={()=>setActiveFolio(f.id)}
            className={`px-8 py-4 rounded-[2rem] font-black text-xs transition-all border-2 whitespace-nowrap ${activeFolio===f.id?'bg-slate-900 text-white border-slate-900 shadow-2xl shadow-slate-900/40':'bg-white text-slate-400 border-white hover:border-primary-200 shadow-sm'}`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        {/* Table Area */}
        <div className="xl:col-span-3 bg-white/80 backdrop-blur-2xl rounded-[4rem] shadow-2xl shadow-slate-200/40 border border-white overflow-hidden flex flex-col">
          <div className="p-10 flex items-center justify-between bg-white border-b border-slate-50">
            <div className="flex items-center gap-4">
              <div className="w-1.5 h-8 bg-primary-500 rounded-full"></div>
              <div>
                <h3 className="text-xl font-black text-slate-900">Registre du Folio {activeFolio}</h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{reports.length} agents calculés</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end mr-4">
                 <span className={`px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest ${
                   payrollStatus === 'PAYÉ' ? 'bg-emerald-100 text-emerald-700' : 
                   payrollStatus === 'validé_comptable' ? 'bg-blue-100 text-blue-700' : 
                   payrollStatus === 'validé_RH' ? 'bg-indigo-100 text-indigo-700' : 
                   'bg-amber-100 text-amber-700'
                 }`}>
                   {payrollStatus.replace(/_/g, ' ')}
                 </span>
              </div>
              
              {/* Actions de validation selon le statut et le rôle */}
              {payrollStatus === 'en_attente_RH' && (user?.role === 'Admin' || user?.role === 'Administrateur' || user?.role === 'RH') && (
                <button onClick={() => updateStatus('validé_RH')} className="px-6 py-2.5 bg-indigo-500 text-white rounded-xl font-black text-[11px] shadow-lg shadow-indigo-500/20 hover:scale-105 transition-all">Valider les Entrées (RH)</button>
              )}
              
              {payrollStatus === 'validé_RH' && (user?.role === 'Admin' || user?.role === 'Administrateur' || user?.role === 'Comptable') && (
                <button onClick={() => updateStatus('validé_comptable')} className="px-6 py-2.5 bg-blue-500 text-white rounded-xl font-black text-[11px] shadow-lg shadow-blue-500/20 hover:scale-105 transition-all">Valider les Calculs (Comptable)</button>
              )}
              
              {payrollStatus === 'validé_comptable' && (user?.role === 'Admin' || user?.role === 'Administrateur' || user?.role === 'Trésorier') && (
                <button onClick={() => updateStatus('prêt_virement')} className="px-6 py-2.5 bg-emerald-500 text-white rounded-xl font-black text-[11px] flex items-center gap-2 shadow-lg shadow-emerald-500/20 hover:scale-105 transition-all"><Check size={14}/> Prêt pour Virement</button>
              )}

              {payrollStatus === 'prêt_virement' && (user?.role === 'Admin' || user?.role === 'Administrateur' || user?.role === 'Trésorier') && (
                <button onClick={() => updateStatus('PAYÉ')} className="px-6 py-2.5 bg-slate-900 text-white rounded-xl font-black text-[11px] flex items-center gap-2 shadow-lg shadow-slate-900/20 hover:scale-105 transition-all"><Check size={14}/> Clôturer (Payé)</button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 border-b border-slate-100">
                  <th className="px-10 py-6 text-center w-24">Profil</th>
                  <th className="px-6 py-6">Identité / Matricule</th>
                  <th className="px-6 py-6 text-right">Brut (DZD)</th>
                  <th className="px-6 py-6 text-right">Retenues</th>
                  <th className="px-6 py-6 text-right">Net à Payer</th>
                  <th className="px-10 py-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {reports.map((r, idx)=>(
                  <tr key={r.id} className={`group hover:bg-slate-50/50 transition-all cursor-pointer ${idx % 2 === 0 ? 'bg-white/40' : 'bg-transparent'}`}>
                    <td className="px-10 py-5">
                       <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black text-xs group-hover:bg-primary-50 group-hover:text-primary-600 transition-colors">
                          {(r.last_name || '?')[0]}{(r.first_name || '?')[0]}
                       </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="font-black text-slate-900 group-hover:text-primary-600 transition-colors">{r.last_name} {r.first_name}</div>
                      <div className="text-[10px] text-slate-400 font-bold tracking-widest uppercase mt-1">Mat: {r.matricule} • Grade: {r.grade}</div>
                    </td>
                    <td className="px-6 py-5 text-right font-black text-emerald-600 font-mono text-sm">{fmt(r.gross_salary)}</td>
                    <td className="px-6 py-5 text-right">
                       <div className="text-[10px] font-bold text-red-500">IRG: {fmt(r.irg)}</div>
                       <div className="text-[10px] font-bold text-red-500">CNAS: {fmt(r.cnas)}</div>
                    </td>
                    <td className="px-6 py-5 text-right">
                       <div className="text-base font-black text-slate-900 font-mono leading-none">{fmt(r.net_salary)}</div>
                       <p className="text-[9px] text-slate-400 uppercase tracking-widest mt-1">Net de Paie</p>
                    </td>
                    <td className="px-10 py-5 text-center">
                       <div className="flex items-center justify-center gap-2">
                          <button onClick={()=>setSelectedAgent(r)} className="p-3 bg-slate-100 text-slate-400 rounded-2xl hover:bg-slate-900 hover:text-white transition-all"><Eye size={18}/></button>
                          <button onClick={()=>exportPDF('Bulletin', r)} className="p-3 bg-slate-100 text-slate-400 rounded-2xl hover:bg-primary-500 hover:text-white transition-all"><Download size={18}/></button>
                       </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {reports.length === 0 && (
              <div className="p-32 text-center">
                <ShieldCheck size={80} className="mx-auto text-slate-100 mb-6" />
                <h4 className="text-2xl font-black text-slate-300">Aucun calcul détecté</h4>
                <p className="text-slate-400 font-bold mt-2">Initialisez le calcul pour générer les registres.</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Totals */}
        <div className="space-y-8">
          <div className="bg-slate-900 p-10 rounded-[4rem] text-white shadow-2xl relative overflow-hidden group">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary-500/20 blur-[80px] rounded-full pointer-events-none"></div>
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary-400 mb-10 flex items-center gap-3">
              <TrendingUp size={16}/> Masse Salariale Folio
            </h3>
            
            <div className="space-y-6">
              {[
                { label: 'Brut Global', val: totals.brut, color: 'text-white' },
                { label: 'CNAS (Part Salaire)', val: totals.cnas, color: 'text-white/60' },
                { label: 'Retenues IRG', val: totals.irg, color: 'text-white/60' },
              ].map(item => (
                <div key={item.label} className="border-b border-white/10 pb-4">
                   <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1">{item.label}</p>
                   <p className={`text-xl font-black font-mono ${item.color}`}>{fmt(item.val)} <span className="text-xs">DA</span></p>
                </div>
              ))}
              <div className="pt-6">
                 <p className="text-[10px] font-black text-primary-400 uppercase tracking-widest mb-1">Net à décaisser</p>
                 <p className="text-4xl font-black text-white font-mono tracking-tighter">{fmt(totals.net)}</p>
                 <p className="text-xs font-black text-white/30 uppercase mt-2">Trésorerie d'Algérie</p>
              </div>
            </div>
            
            <button onClick={()=>exportPDF('EtatPaie')} className="w-full mt-12 py-5 bg-primary-500 hover:bg-primary-400 rounded-3xl font-black text-xs shadow-xl shadow-primary-600/30 transition-all flex items-center justify-center gap-3">
              <FileSpreadsheet size={16}/> Exporter l'État Global
            </button>
          </div>

          <div className="bg-white/80 backdrop-blur-2xl p-10 rounded-[4rem] shadow-xl border border-white">
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-8">Documents Comptables</h3>
            <div className="space-y-3">
               {[
                 { label: 'Mandat de Paiement', icon: Receipt, type: 'Mandat', color: 'bg-amber-50 text-amber-600' },
                 { label: 'Déclaration CNAS', icon: Banknote, type: 'CNAS', color: 'bg-blue-50 text-blue-600' },
                 { label: 'État Virement CCP', icon: Download, type: 'Virement', color: 'bg-emerald-50 text-emerald-600' },
               ].map(doc => (
                 <button key={doc.type} onClick={()=>exportPDF(doc.type)} className={`w-full flex items-center justify-between p-5 rounded-3xl font-black text-xs hover:scale-[1.03] transition-all ${doc.color}`}>
                   <span className="flex items-center gap-3"><doc.icon size={16}/> {doc.label}</span>
                   <ArrowRight size={14} />
                 </button>
               ))}
            </div>
          </div>
        </div>
      </div>

      {/* --- PREMIUM DETAIL MODAL --- */}
      {selectedAgent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xl z-[300] flex items-center justify-center p-4">
           <div className="bg-slate-50 w-full max-w-6xl h-[92vh] rounded-[5rem] shadow-[0_0_150px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden animate-in zoom-in-95 duration-500">
              {/* Header */}
              <div className="p-16 pb-12 bg-white flex items-center justify-between border-b border-slate-100">
                 <div className="flex items-center gap-10">
                    <div className="w-24 h-24 bg-primary-500 rounded-[2.5rem] flex items-center justify-center text-white text-4xl font-black shadow-2xl shadow-primary-500/30 uppercase">
                       {(selectedAgent.last_name || '?')[0]}{(selectedAgent.first_name || '?')[0]}
                    </div>
                    <div>
                       <h2 className="text-5xl font-black text-slate-900 uppercase tracking-tight leading-none mb-3">{selectedAgent.last_name} {selectedAgent.first_name}</h2>
                       <div className="flex items-center gap-3 text-slate-400 font-bold">
                          <span className="bg-slate-100 px-4 py-1.5 rounded-full text-[10px] uppercase tracking-widest">Matricule: {selectedAgent.matricule}</span>
                          <span className="bg-slate-100 px-4 py-1.5 rounded-full text-[10px] uppercase tracking-widest">{selectedAgent.grade}</span>
                          <span className="bg-primary-50 text-primary-600 px-4 py-1.5 rounded-full text-[10px] uppercase tracking-widest font-black">Folio {selectedAgent.folio}</span>
                       </div>
                    </div>
                 </div>
                 <button onClick={()=>setSelectedAgent(null)} className="w-16 h-16 bg-slate-100 rounded-[2.5rem] flex items-center justify-center text-slate-400 hover:bg-red-500 hover:text-white transition-all shadow-inner"><X size={32}/></button>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-slate-100 bg-white px-16">
                 {[
                   { key: 'detail', label: '📊 Détail du Calcul' },
                   { key: 'indemnities', label: '💼 Indemnités & Primes' }
                 ].map(tab => (
                   <button key={tab.key} onClick={()=>setIndemnityTab(tab.key as any)}
                     className={`px-10 py-8 text-xs font-black uppercase tracking-widest border-b-4 transition-all ${indemnityTab===tab.key?'border-primary-500 text-primary-600':'border-transparent text-slate-300 hover:text-slate-600'}`}>
                     {tab.label}
                   </button>
                 ))}
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-16 bg-white/30 backdrop-blur-sm">
                 {indemnityTab === 'detail' ? (
                   <div className="space-y-12">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                         {/* Gains Section */}
                         <div className="space-y-6">
                            <h4 className="flex items-center gap-3 text-base font-black text-slate-900 border-l-4 border-emerald-500 pl-4 uppercase tracking-[0.1em]">Éléments de Rémunération (Gains)</h4>
                            <div className="bg-white rounded-[3rem] border border-slate-100 shadow-xl overflow-hidden divide-y divide-slate-50">
                               {[
                                  { l: 'Salaire de Base (SB)', f: `Indice ${selectedAgent.indice_minimal||'?'} × 45`, v: selectedAgent.sb },
                                  { l: 'Indemnité Expérience (IEP)', f: `Points ${selectedAgent.points_echelon||'?'} × 45`, v: selectedAgent.iep },
                                  // Indemnités standards (depuis indemnitiesDetail)
                                  ...Object.entries(selectedAgent.indemnitiesDetail || {})
                                    .filter(([_, value]) => Number(value) > 0)
                                    .map(([code, value]) => ({
                                      l: INDEMNITES_LABELS[code]?.fr || code,
                                      f: INDEMNITES_LABELS[code]?.hint || 'Réglementaire',
                                      v: value
                                    })),
                                  // Indemnités personnalisées (pour compatibilité)
                                  ...(selectedAgent.customDetail || []).map((ci:any) => ({ l: ci.name, f: ci.rate || 'Fixe', v: ci.amount })),
                                ].filter((g:any) => Number(g.v) > 0).map((g:any, i:number) => (
                                  <div key={i} className="p-6 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                                     <div>
                                        <p className="text-sm font-black text-slate-800">{g.l}</p>
                                        <p className="text-[10px] font-bold text-slate-400 tracking-widest mt-0.5">{g.f}</p>
                                     </div>
                                     <p className="text-base font-black text-emerald-600 font-mono">+{fmt(g.v)}</p>
                                  </div>
                                ))}
                               <div className="p-8 bg-slate-900 text-white flex items-center justify-between">
                                  <p className="text-[11px] font-black uppercase tracking-[0.3em] text-primary-400">Salaire Brut Global</p>
                                  <p className="text-2xl font-black font-mono">{fmt(selectedAgent.gross_salary)} DA</p>
                                </div>
                            </div>
                         </div>

                         {/* Deductions Section */}
                         <div className="space-y-6">
                            <h4 className="flex items-center gap-3 text-base font-black text-slate-900 border-l-4 border-red-500 pl-4 uppercase tracking-[0.1em]">Retenues & Charges Salariales</h4>
                            <div className="bg-white rounded-[3rem] border border-slate-100 shadow-xl overflow-hidden divide-y divide-slate-50">
                               {[
                                  { l: 'Cotisation Sociale (CNAS)', f: '9% du Brut — Loi de finances', v: selectedAgent.cnas },
                                  { l: 'IRG (Impôt sur le Revenu)', f: 'Barème LF 2022 / Abattement 40%', v: selectedAgent.irg },
                                  { l: 'Cotisation Mutuelle', f: 'Forfait mensuel conventionné', v: selectedAgent.mutuelle_ded || 0 },
                                  { l: 'Retenues pour Absences', f: `(Brut / 30) × ${selectedAgent.absence_days || 0} j`, v: (selectedAgent.absences_deduction || 0) + (selectedAgent.late_deduction || 0) },
                                ].filter((d:any) => d.v > 0).map((d:any, i:number) => (
                                  <div key={i} className="p-6 flex items-center justify-between hover:bg-red-50/30 transition-colors">
                                     <div>
                                        <p className="text-sm font-black text-slate-800">{d.l}</p>
                                        <p className="text-[10px] font-bold text-slate-400 tracking-widest mt-0.5">{d.f}</p>
                                     </div>
                                     <p className="text-base font-black text-red-600 font-mono">-{fmt(d.v)}</p>
                                  </div>
                                ))}
                               <div className="p-8 bg-red-50 text-red-700 border-t border-red-100 flex items-center justify-between">
                                   <p className="text-[11px] font-black uppercase tracking-[0.3em]">Total des Retenues</p>
                                   <p className="text-2xl font-black font-mono">-{fmt((selectedAgent.cnas||0) + (selectedAgent.irg||0) + (selectedAgent.absences_deduction||0) + (selectedAgent.late_deduction||0) + (selectedAgent.mutuelle_ded||0))} DA</p>
                                </div>
                            </div>
                         </div>
                      </div>

                      {/* Final Net Banner */}
                      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[4rem] p-16 text-white flex flex-col md:flex-row items-center justify-between gap-12 shadow-[0_40px_80px_rgba(0,0,0,0.3)] relative overflow-hidden">
                         <div className="absolute top-0 right-0 p-16 opacity-10"><TrendingUp size={160}/></div>
                         <div>
                            <p className="text-[11px] font-black uppercase tracking-[0.4em] text-primary-400 mb-6 flex items-center gap-3">
                               <div className="w-2 h-2 bg-primary-500 rounded-full animate-pulse"></div> Net à Payer ce Mois
                            </p>
                            <h3 className="text-8xl font-black tracking-tighter text-white font-mono">{fmt(selectedAgent.net_salary)} <span className="text-3xl text-primary-500">DA</span></h3>
                            <p className="text-sm font-medium text-white/40 mt-6 max-w-lg italic">Arrêté à la somme de : {selectedAgent.net_salary_words || '...'}</p>
                         </div>
                         <div className="flex flex-col gap-4 min-w-[300px]">
                            <button onClick={()=>generatePayslipPDF(selectedAgent, selectedAgent, 'APC Aïn Sefra')} className="w-full py-6 bg-white text-slate-900 rounded-3xl font-black flex items-center justify-center gap-3 hover:scale-105 transition-all">
                               <Download size={22}/> Télécharger le Bulletin
                            </button>
                            <p className="text-center text-[10px] uppercase font-black tracking-widest text-white/20">Signé par l'Ordonnateur Communal</p>
                         </div>
                      </div>
                   </div>
                 ) : (
                   <IndemnitiesTab 
                     r={selectedAgent} 
                     indemnities={indemnities} 
                     indForm={indForm} 
                     setIndForm={setIndForm} 
                     addIndemnity={addIndemnity} 
                     toggleIndemnity={toggleIndemnity} 
                     deleteIndemnity={deleteIndemnity} 
                     indLoading={indLoading} 
                   />
                 )}
              </div>
           </div>
        </div>
      )}
    </div>
  );
}

function IndemnitiesTab({ r, indemnities, indForm, setIndForm, addIndemnity, toggleIndemnity, deleteIndemnity, indLoading }: any) {
  return (
    <div className="space-y-12">
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* List */}
          <div className="space-y-6">
             <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 mb-6">Primes Actives pour l'Agent</h4>
             {indemnities.length === 0 ? (
               <div className="p-20 bg-white rounded-[3rem] border border-dashed border-slate-200 text-center">
                  <Plus size={40} className="mx-auto text-slate-200 mb-4" />
                  <p className="text-slate-400 font-bold">Aucune prime personnalisée</p>
               </div>
             ) : (
               <div className="space-y-4">
                  {indemnities.map((ind: any) => (
                    <div key={ind.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 flex items-center justify-between shadow-sm hover:shadow-xl transition-all group">
                       <div className="flex items-center gap-6">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${ind.is_active ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                             {ind.is_active ? <Check size={20}/> : <X size={20}/>}
                          </div>
                          <div>
                             <p className="font-black text-slate-900">{ind.name} <span className="text-[10px] text-slate-400 ml-2">({ind.code})</span></p>
                             <p className="text-xs font-bold text-slate-500">{ind.type === 'FIXED' ? `${fmt(ind.value)} DA` : `${ind.value}% du SB`}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-2">
                          <button onClick={()=>toggleIndemnity(ind.id, ind.is_active)} className="p-2 rounded-xl hover:bg-slate-50 transition-colors">
                             {ind.is_active ? <ToggleRight size={30} className="text-emerald-500"/> : <ToggleLeft size={30} className="text-slate-300"/>}
                          </button>
                          <button onClick={()=>deleteIndemnity(ind.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={20}/></button>
                       </div>
                    </div>
                  ))}
               </div>
             )}
          </div>

          {/* Form */}
          <div className="bg-primary-50/50 p-12 rounded-[4rem] border border-primary-200/50 space-y-8">
             <h4 className="text-xl font-black text-slate-900 flex items-center gap-3"><Plus size={24} className="text-primary-500"/> Nouvelle Prime Personnalisée</h4>
             <div className="space-y-6">
                <div>
                   <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Libellé de l'Indemnité</label>
                   <input className="w-full px-6 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold" value={indForm.name} onChange={e=>setIndForm({...indForm, name: e.target.value})} placeholder="Ex: Prime d'Expertise" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Code Interne</label>
                    <input className="w-full px-6 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold" value={indForm.code} onChange={e=>setIndForm({...indForm, code: e.target.value})} placeholder="PEXP" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Type de Calcul</label>
                    <select className="w-full px-6 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold appearance-none" value={indForm.type} onChange={e=>setIndForm({...indForm, type: e.target.value})}>
                       <option value="FIXED">Somme Fixe (DA)</option>
                       <option value="PERCENT_SB">% du Salaire de Base</option>
                    </select>
                  </div>
                </div>
                <div>
                   <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Montant ou Taux Appliqué</label>
                   <input type="number" className="w-full px-6 py-8 bg-slate-900 text-white rounded-[2.5rem] focus:ring-8 focus:ring-primary-500/20 outline-none font-black text-3xl text-center" value={indForm.value} onChange={e=>setIndForm({...indForm, value: +e.target.value})} />
                </div>
                <button onClick={addIndemnity} disabled={indLoading} className="w-full py-5 bg-[#0a5c45] text-white rounded-3xl font-black shadow-2xl hover:bg-[#0e7a5c] transition-all disabled:opacity-50">
                    {indLoading ? 'Calcul en cours...' : 'Ajouter à la Fiche de l\'Agent'}
                </button>
             </div>
          </div>
       </div>
    </div>
  );
}
