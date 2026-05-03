import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { 
  Wallet, Send, CheckCircle2, Clock, Landmark, CreditCard, 
  ArrowRightLeft, FileText, Download, ShieldCheck, Search, 
  AlertCircle, ChevronRight, CheckSquare, Square, RefreshCw, FileDown
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../context/NotificationContext';
import { PAYROLL_REFERENCE_YEAR } from '../../utils/constants.paie';
import { generateAvisVirement, generateGlobalAvisZIP, type CompanySettings, type AvisVirementData } from '../../services/avisVirementGenerator';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

export default function Virements() {
  const { t } = useTranslation();
  const { notify } = useNotification();
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(PAYROLL_REFERENCE_YEAR);
  const [folio, setFolio] = useState('901');
  
  const [virements, setVirements] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [companySettings, setCompanySettings] = useState<CompanySettings>({
    wilaya: 'NAAMA', organisme_nom: '', ordonnateur_adresse: '', rib_emetteur: '',
  });

  const fetchVirements = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/payroll/reports?month=${month}&year=${year}&folio=${folio}`, { headers: hdrs() });
      setVirements(res.data);
      setSelectedIds([]);
    } catch (e: any) {
      notify(e.response?.data?.error || "Erreur de chargement des virements", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVirements();
    fetchCompanySettings();
  }, [month, year, folio]);

  const fetchCompanySettings = async () => {
    try {
      const { data } = await axios.get(`${API}/settings/company`, { headers: hdrs() });
      if (data) setCompanySettings(data);
    } catch {}
  };

  const generateAvisForSelected = () => {
    const selectedData = virements.filter(v => selectedIds.includes(v.id));
    if (selectedData.length === 0) {
      return notify("Veuillez sélectionner au moins un agent", "warning");
    }
    // Determine payment method type — use CCP if rib looks like CCP, otherwise Banque
    const ccpAgents = selectedData.filter(v => (v.payment_method || '').toUpperCase() === 'CCP');
    const bankAgents = selectedData.filter(v => (v.payment_method || '').toUpperCase() !== 'CCP');

    if (ccpAgents.length > 0) {
      const totalCCP = ccpAgents.reduce((s: number, v: any) => s + (v.net_salary || 0), 0);
      generateAvisVirement('SALAIRE_CCP', {
        type: 'SALAIRE_CCP', month, year, montant: totalCCP,
        nombre_agents: ccpAgents.length,
        beneficiaire_nom: `${ccpAgents.length} agent(s) — CCP`,
      }, companySettings);
    }
    if (bankAgents.length > 0) {
      const totalBank = bankAgents.reduce((s: number, v: any) => s + (v.net_salary || 0), 0);
      generateAvisVirement('SALAIRE_BANQUE', {
        type: 'SALAIRE_BANQUE', month, year, montant: totalBank,
        nombre_agents: bankAgents.length,
        beneficiaire_nom: `${bankAgents.length} agent(s) — Banque`,
      }, companySettings);
    }
    notify(`Avis de virement généré(s) avec succès`, "success");
  };

  const filteredVirements = useMemo(() => {
    return virements.filter(v => {
      const fullName = `${v.last_name} ${v.first_name}`.toLowerCase();
      const matchesSearch = fullName.includes(searchTerm.toLowerCase()) || 
                            v.matricule?.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesSearch;
    });
  }, [virements, searchTerm]);

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredVirements.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredVirements.map(v => v.id));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const downloadCSV = () => {
    const selectedData = virements.filter(v => selectedIds.includes(v.id));
    if (selectedData.length === 0) {
      return notify("Veuillez sélectionner au moins un agent pour l'export", "warning");
    }

    // Formatage Algérien Standard (CPA, BNA, BEA)
    // Séparateur: ;
    // Date: JJ/MM/AAAA
    const dateStr = new Date().toLocaleDateString('fr-FR');
    const headers = ["NOM_PRENOM", "RIB_CCP", "MONTANT_NET_DA", "DATE_OPERATION"];
    
    const rows = selectedData.map(v => [
      `${v.last_name.toUpperCase()} ${v.first_name.toUpperCase()}`,
      v.rib || 'N/A',
      v.net_salary.toFixed(2).replace('.', ','), // Virgule pour le montant si excel
      dateStr
    ]);

    const csvContent = [headers.join(";"), ...rows.map(r => r.join(";"))].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `EXPORT_BANQUE_${folio}_${month}_${year}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    notify(`${selectedData.length} agents exportés. N'oubliez pas de confirmer l'envoi banque une fois le virement transmis.`, "info");
  };

  const confirmVirements = async () => {
    if (selectedIds.length === 0) return;
    
    // Vérification des RIB manquants
    const selectedData = virements.filter(v => selectedIds.includes(v.id));
    const missingRIB = selectedData.filter(v => !v.num_compte || v.num_compte === '---');
    
    if (missingRIB.length > 0) {
      return notify(`Impossible de confirmer : ${missingRIB.length} agent(s) n'ont pas de RIB renseigné.`, "error");
    }

    const total = selectedData.reduce((acc, v) => acc + v.net_a_payer, 0);
    const dateStr = new Date().toLocaleDateString('fr-FR');
    
    const confirmMsg = `RÉCAPITULATIF D'ORDONNANCEMENT :\n\n` +
                       `• Nombre d'agents : ${selectedIds.length}\n` +
                       `• Montant Total : ${total.toLocaleString('fr-DZ')} DA\n` +
                       `• Date du virement : ${dateStr}\n\n` +
                       `Confirmer l'envoi à la banque et la synchronisation comptable ?`;

    if (!window.confirm(confirmMsg)) return;
    
    setLoading(true);
    try {
      await axios.post(`${API}/tresorerie/confirm-virement`, { 
        ids: selectedIds, 
        month, 
        year, 
        folio 
      }, { headers: hdrs() });
      
      notify("Virements confirmés et synchronisés avec succès", "success");
      fetchVirements();
    } catch (e: any) {
      if (e.response?.status === 409) {
        notify("Ce virement a déjà été enregistré pour cette période.", "warning");
      } else {
        notify(e.response?.data?.error || "Erreur lors de la confirmation", "error");
      }
    } finally {
      setLoading(false);
    }
  };

  const totalValue = filteredVirements.reduce((acc, v) => acc + v.net_salary, 0);
  const selectedTotal = virements.filter(v => selectedIds.includes(v.id)).reduce((acc, v) => acc + v.net_salary, 0);

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 font-['DM_Sans'] text-left pb-24">
      
      {/* Header Premium Trésorerie */}
      <div className="bg-[#064e3b] rounded-[3.5rem] p-12 text-white shadow-2xl relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-10">
         <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-400/10 rounded-full translate-x-1/3 -translate-y-1/3 blur-3xl pointer-events-none"></div>
         <div className="relative z-10 max-w-2xl">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20">
                <Landmark size={32} className="text-emerald-300" />
              </div>
              <h1 className="text-4xl font-black font-['Playfair_Display'] tracking-tight">Virements Bancaires</h1>
            </div>
            <p className="text-emerald-100/70 font-bold text-lg leading-relaxed">
              Gestionnaire d'ordonnancement des salaires. Exportation des fichiers de virement pour les banques primaires (CCP, BNA, BEA, CPA).
            </p>
            <div className="flex gap-4 mt-8">
              <span className="px-5 py-2 bg-emerald-500/20 rounded-full text-[10px] uppercase font-black tracking-[0.2em] border border-emerald-400/20">Protocole Interbancaire</span>
              <span className="px-5 py-2 bg-[#d4a853] rounded-full text-[10px] uppercase font-black tracking-[0.2em] shadow-lg">Calcul Certifié</span>
            </div>
         </div>
         <div className="relative z-10 flex flex-col gap-4">
            <div className="bg-white/10 backdrop-blur-xl p-8 rounded-[3rem] border border-white/20 flex gap-12 shadow-2xl">
               <div className="text-center">
                  <p className="text-[10px] text-emerald-200 uppercase font-black mb-2 tracking-widest">Masse Salariale</p>
                  <p className="text-3xl font-black font-mono">{(totalValue/1000).toFixed(1)}k <span className="text-sm">DA</span></p>
               </div>
               <div className="w-px bg-white/20"></div>
               <div className="text-center">
                  <p className="text-[10px] text-emerald-200 uppercase font-black mb-2 tracking-widest">Sélectionné</p>
                  <p className="text-3xl font-black font-mono text-[#d4a853]">{(selectedTotal/1000).toFixed(1)}k <span className="text-sm">DA</span></p>
               </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={downloadCSV}
                disabled={selectedIds.length === 0}
                className={`flex-1 py-5 rounded-3xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-4 border-2 transition-all ${
                  selectedIds.length > 0 
                  ? 'bg-white/10 text-white hover:bg-white/20 border-white/20 shadow-xl' 
                  : 'bg-transparent text-white/30 border-white/10 cursor-not-allowed'
                }`}
              >
                <Download size={20} /> Exporter (.csv)
              </button>
              <button 
                onClick={generateAvisForSelected}
                disabled={selectedIds.length === 0}
                className={`flex-1 py-5 rounded-3xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-4 border-2 transition-all ${
                  selectedIds.length > 0 
                  ? 'bg-white/10 text-white hover:bg-white/20 border-white/20 shadow-xl' 
                  : 'bg-transparent text-white/30 border-white/10 cursor-not-allowed'
                }`}
              >
                <FileDown size={20} /> Avis de Virement (PDF)
              </button>
              <button 
                onClick={confirmVirements}
                disabled={selectedIds.length === 0 || virements.filter(v => selectedIds.includes(v.id)).some(v => !v.num_compte || v.num_compte === '---')}
                className={`flex-1 py-5 rounded-3xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-4 border-2 transition-all ${
                  selectedIds.length > 0 && !virements.filter(v => selectedIds.includes(v.id)).some(v => !v.num_compte || v.num_compte === '---')
                  ? 'bg-[#d4a853] text-slate-900 hover:bg-[#c19742] border-[#d4a853] shadow-xl hover:scale-105' 
                  : 'bg-transparent text-white/30 border-white/10 cursor-not-allowed opacity-50'
                }`}
              >
                <ShieldCheck size={20} /> 
                {virements.filter(v => selectedIds.includes(v.id)).some(v => !v.num_compte || v.num_compte === '---') 
                  ? `${virements.filter(v => selectedIds.includes(v.id) && (!v.num_compte || v.num_compte === '---')).length} RIB Manquant(s)` 
                  : 'Confirmer Envoi Banque'}
              </button>
            </div>
         </div>
      </div>

      {/* Control Bar */}
      <div className="bg-white p-6 rounded-[3rem] shadow-xl border border-slate-100 flex flex-col lg:flex-row items-center justify-between gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <select value={folio} onChange={e => setFolio(e.target.value)} className="bg-slate-50 px-6 py-4 rounded-2xl font-black text-sm text-slate-700 border border-slate-100 outline-none focus:border-emerald-500 transition-all">
            <option value="901">Folio 901</option>
            <option value="902">Folio 902</option>
            <option value="904">Folio 904</option>
            <option value="912TC">Folio 912-TC</option>
            <option value="912TP">Folio 912-TP</option>
          </select>
          <select value={month} onChange={e => setMonth(parseInt(e.target.value))} className="bg-slate-50 px-6 py-4 rounded-2xl font-black text-sm text-slate-700 border border-slate-100 outline-none focus:border-emerald-500 transition-all">
            {Array.from({length: 12}, (_, i) => <option key={i+1} value={i+1}>{new Date(0, i).toLocaleString('fr', {month: 'long'})}</option>)}
          </select>
          <select value={year} onChange={e => setYear(parseInt(e.target.value))} className="bg-slate-50 px-6 py-4 rounded-2xl font-black text-sm text-slate-700 border border-slate-100 outline-none focus:border-emerald-500 transition-all">
            {[PAYROLL_REFERENCE_YEAR - 1, PAYROLL_REFERENCE_YEAR, PAYROLL_REFERENCE_YEAR + 1].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button onClick={fetchVirements} className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl hover:bg-emerald-600 hover:text-white transition-all shadow-inner">
            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        <div className="relative flex-1 max-w-md group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-emerald-500 transition-colors" size={20} />
          <input 
            type="text" 
            placeholder="Rechercher un agent ou matricule..." 
            className="w-full pl-16 pr-8 py-4 bg-slate-50 rounded-2xl border border-slate-100 font-bold text-slate-600 focus:bg-white focus:border-emerald-500 outline-none transition-all"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Database Table Selection */}
      <div className="bg-white rounded-[4rem] shadow-2xl border border-slate-100 p-12 overflow-hidden relative">
        {loading && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-30 flex items-center justify-center rounded-[4rem]">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#064e3b] border-t-transparent"></div>
          </div>
        )}

        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Liste d'Ordonnancement</h2>
            <p className="text-slate-400 font-bold text-[10px] uppercase tracking-[0.2em] mt-1">Sélectionnez les comptes à créditer</p>
          </div>
          <button 
            onClick={toggleSelectAll}
            className="flex items-center gap-3 px-6 py-3 bg-slate-50 text-slate-500 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-50 hover:text-emerald-600 transition-all"
          >
            {selectedIds.length === filteredVirements.length ? <CheckSquare size={16} /> : <Square size={16} />}
            Tout Sélectionner
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-separate border-spacing-y-4">
            <thead>
              <tr className="text-slate-400 font-black text-[10px] uppercase tracking-[0.2em]">
                <th className="px-8 py-2">Agent</th>
                <th className="px-8 py-2">Coordonnées Bancaires (RIB/CCP)</th>
                <th className="px-8 py-2 text-right">Net à Payer</th>
                <th className="px-8 py-2 text-center">Statut Paie</th>
                <th className="px-8 py-2 text-right">Sélection</th>
              </tr>
            </thead>
            <tbody>
              {filteredVirements.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-24 text-center bg-slate-50 rounded-[3rem] border border-dashed border-slate-200">
                    <AlertCircle size={48} className="mx-auto text-slate-200 mb-4" />
                    <p className="font-bold text-slate-400 uppercase tracking-widest text-xs">Aucune donnée pour cette période</p>
                  </td>
                </tr>
              ) : (
                filteredVirements.map(v => (
                  <tr key={v.id} className={`transition-all group ${selectedIds.includes(v.id) ? 'bg-emerald-50/50' : 'bg-slate-50/30 hover:bg-white border-slate-100'}`}>
                    <td className="px-8 py-6 rounded-l-[2rem]">
                      <h3 className="font-black text-slate-900 uppercase text-sm">{v.last_name} {v.first_name}</h3>
                      <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-tighter">Matricule: {v.matricule}</p>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-300 border border-slate-100">
                          <CreditCard size={18} />
                        </div>
                        <p className="font-mono text-xs font-bold text-slate-600 tracking-wider">
                          {v.rib || <span className="text-rose-400 font-black">RIB NON DÉFINI</span>}
                        </p>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right font-black text-slate-900 font-mono text-lg">
                      {v.net_salary.toLocaleString()} <span className="text-[10px] text-slate-400 uppercase">da</span>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        v.status === 'virement_effectue' ? 'bg-emerald-100 text-emerald-700' :
                        v.status === 'validé_comptable' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {v.status === 'virement_effectue' ? <CheckCircle2 size={12} /> : <ShieldCheck size={12} />}
                        {v.status === 'virement_effectue' ? 'Viré' : v.status === 'validé_comptable' ? 'Certifié' : 'En attente'}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right rounded-r-[2rem]">
                      <button 
                        onClick={() => toggleSelect(v.id)}
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
                          selectedIds.includes(v.id) 
                          ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/30' 
                          : 'bg-white border border-slate-200 text-slate-300 hover:border-emerald-300'
                        }`}
                      >
                        <CheckCircle2 size={24} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
