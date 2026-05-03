import { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  TrendingUp, Play, Download, Search, Check, AlertTriangle, 
  FileText, ShieldCheck, Calculator, Calendar, User, Hash, Info
} from 'lucide-react';
import { generateRendementPDF } from '../../utils/pdfExports';
import { useNotification } from '../../context/NotificationContext';
import { useTranslation } from 'react-i18next';
import { PAYROLL_REFERENCE_YEAR } from '../../utils/constants.paie';

const fmt = (n: number) => Math.round(n || 0).toLocaleString('fr-DZ');

export default function Rendement() {
  const { t } = useTranslation();

  const TRIMESTRES = [
    { id: 1, label: t('comptable.rendement.t1_label'), months: [t('comptable.rendement.month.oct'), t('comptable.rendement.month.nov'), t('comptable.rendement.month.dec')] },
    { id: 2, label: t('comptable.rendement.t2_label'), months: [t('comptable.rendement.month.jan'), t('comptable.rendement.month.feb'), t('comptable.rendement.month.mar')] },
    { id: 3, label: t('comptable.rendement.t3_label'), months: [t('comptable.rendement.month.apr'), t('comptable.rendement.month.may'), t('comptable.rendement.month.jun')] },
    { id: 4, label: t('comptable.rendement.t4_label'), months: [t('comptable.rendement.month.jul'), t('comptable.rendement.month.aug'), t('comptable.rendement.month.sep')] },
  ];

  const FOLIOS = [
    { id: '901', label: t('comptable.rendement.folio_901') },
    { id: '902', label: t('comptable.rendement.folio_902') },
    { id: '912TP', label: t('comptable.rendement.folio_912tp') },
  ];
  const { notify } = useNotification();
  const [loading, setLoading] = useState(false);
  const [trimester, setTrimester] = useState(1);
  const [year, setYear] = useState(PAYROLL_REFERENCE_YEAR);
  const [activeFolio, setActiveFolio] = useState('901');
  const [rendements, setRendements] = useState<any[]>([]);
  const [status, setStatus] = useState('BROUILLON');
  const [searchQuery, setSearchQuery] = useState('');

  const token = () => localStorage.getItem('token');
  const headers = () => ({ Authorization: `Bearer ${token()}` });

  const fetchRendements = async () => {
    try {
      const { data } = await axios.get(`/api/rendement?trimestre=${trimester}&annee=${year}&folio=${activeFolio}`, { headers: headers() });
      setRendements(data);
      if (data.length > 0) setStatus(data[0].statut);
      else setStatus('NON_CALCULE');
    } catch (err: any) {
      setRendements([]);
      console.error(err);
    }
  };

  useEffect(() => { fetchRendements(); }, [trimester, year, activeFolio]);

  const handleCalculate = async () => {
    setLoading(true);
    try {
      const { data } = await axios.post('/api/rendement/calculate', { trimestre: trimester, annee: year, folio: activeFolio }, { headers: headers() });
      notify(`Succès: ${data.processed} rendements calculés pour le Folio ${activeFolio} !`, 'success');
      fetchRendements();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Échec du calcul', 'error');
    } finally { setLoading(false); }
  };

  const handleValidate = async () => {
    try {
      await axios.post('/api/rendement/validate-bulk', { trimestre: trimester, annee: year, folio: activeFolio }, { headers: headers() });
      notify(`La période pour le Folio ${activeFolio} a été validée avec succès.`, 'success');
      fetchRendements();
    } catch (err: any) {
      notify(err.response?.data?.error || 'Erreur lors de la validation', 'error');
    }
  };

  const handleExportPDF = () => {
    if (rendements.length === 0) return notify('Aucune donnée à exporter', 'warning');
    try {
      generateRendementPDF(rendements, trimester, year, activeFolio);
      notify('Export PDF réussi', 'success');
    } catch { notify('Erreur Export PDF', 'error'); }
  };

  const filteredRendements = rendements.filter(r => 
    r.last_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    r.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.matricule.includes(searchQuery)
  );

  const totals = rendements.reduce((acc, r) => ({
    brut: acc.brut + (r.brut_rendement || 0),
    cnas: acc.cnas + (r.cnas || 0),
    irg: acc.irg + (r.irg || 0),
    net: acc.net + (r.net_rendement || 0),
  }), { brut: 0, cnas: 0, irg: 0, net: 0 });

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-1000 p-2 lg:p-6 pb-20">
      {/* Header Section */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="text-primary-500" size={24} />
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{t('comptable.rendement.local_accounting')}</span>
          </div>
          <h1 className="text-5xl lg:text-6xl font-black text-slate-900 tracking-tight">
            Rendement <span className="text-primary-600">{t('comptable.rendement.trimestrial')}</span>
          </h1>
          <p className="text-slate-500 font-medium text-xl">{t('comptable.rendement.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 bg-white/70 backdrop-blur-3xl p-4 rounded-[3rem] shadow-2xl shadow-slate-200/40 border border-white">
          <div className="flex items-center gap-2 px-4 border-r border-slate-100">
            <Calendar size={18} className="text-slate-400" />
            <select 
              className="bg-transparent py-2 font-black text-slate-700 outline-none cursor-pointer"
              value={trimester} 
              onChange={e => setTrimester(+e.target.value)}
            >
              {TRIMESTRES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2 px-4 border-r border-slate-100">
            <Hash size={18} className="text-slate-400" />
            <select 
              className="bg-transparent py-2 font-black text-slate-700 outline-none cursor-pointer"
              value={year} 
              onChange={e => setYear(+e.target.value)}
            >
              {[PAYROLL_REFERENCE_YEAR - 2, PAYROLL_REFERENCE_YEAR - 1, PAYROLL_REFERENCE_YEAR, PAYROLL_REFERENCE_YEAR + 1].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <button 
            onClick={handleCalculate}
            disabled={loading}
            className="flex items-center gap-3 px-8 py-4 bg-primary-600 text-white rounded-[2rem] font-black hover:bg-primary-700 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-primary-500/20 disabled:opacity-50"
          >
            <Play size={18} strokeWidth={3} />
            {loading ? t('comptable.rendement.calculating') : t('comptable.rendement.calculate')}
          </button>
        </div>
      </div>

      {/* Folio Tabs */}
      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-none">
        {FOLIOS.map(f => (
          <button 
            key={f.id} 
            onClick={() => setActiveFolio(f.id)}
            className={`px-8 py-4 rounded-[2rem] font-black text-xs transition-all border-2 whitespace-nowrap ${activeFolio === f.id ? 'bg-slate-900 text-white border-slate-900 shadow-2xl shadow-slate-900/40' : 'bg-white text-slate-400 border-white shadow-sm hover:border-primary-200'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        {/* Table Area */}
        <div className="xl:col-span-3 bg-white/80 backdrop-blur-2xl rounded-[4rem] shadow-2xl shadow-slate-200/40 border border-white overflow-hidden flex flex-col">
          <div className="p-10 flex flex-col md:flex-row items-center justify-between gap-6 bg-white border-b border-slate-50">
            <div className="flex items-center gap-6">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text" 
                  placeholder={t('common.search')}
                  className="pl-12 pr-6 py-3 bg-slate-50 border-none rounded-2xl w-64 focus:ring-2 focus:ring-primary-500 outline-none font-bold text-sm"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="hidden md:block w-px h-8 bg-slate-100"></div>
              <div className="text-slate-400 font-bold text-sm">
                {filteredRendements.length} {t('comptable.rendement.agents_found')}
              </div>
            </div>

            <div className="flex items-center gap-4">
               <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${status === 'VALIDÉ' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                 {t('comptable.rendement.period')}: {status}
               </div>
               {status === 'BROUILLON' && rendements.length > 0 && (
                 <button 
                  onClick={handleValidate}
                  className="px-6 py-3 bg-emerald-500 text-white rounded-2xl font-black text-xs shadow-lg shadow-emerald-500/20 hover:scale-105 transition-all flex items-center gap-2"
                 >
                   <Check size={16} /> {t('comptable.rendement.validate_period')}
                 </button>
               )}
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 border-b border-slate-100">
                  <th className="px-10 py-6">{t('comptable.rendement.col.agent')}</th>
                  <th className="px-6 py-6 text-right">{t('comptable.rendement.col.base_point')}</th>
                  <th className="px-6 py-6 text-center">{t('comptable.rendement.col.absences')}</th>
                  <th className="px-6 py-6 text-right">{t('comptable.rendement.col.brut')}</th>
                  <th className="px-6 py-6 text-right">{t('comptable.rendement.col.net')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredRendements.map((r, idx) => (
                  <tr key={r.id} className={`group hover:bg-slate-50/50 transition-all ${idx % 2 === 0 ? 'bg-white/40' : 'bg-transparent'}`}>
                    <td className="px-10 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-primary-50 group-hover:text-primary-600 transition-colors">
                          <User size={20} />
                        </div>
                        <div>
                          <div className="font-black text-slate-900 group-hover:text-primary-600 transition-colors">
                            {r.last_name_ar || r.last_name} {r.first_name_ar || r.first_name}
                          </div>
                          <div className="text-[10px] text-slate-400 font-bold tracking-widest uppercase mt-1">
                            {r.matricule} • {r.grade} ({r.category}/{r.echelon})
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-right">
                      <div className="font-black text-slate-700 text-sm font-mono">{fmt(r.montant_mensuel)} DA</div>
                      <div className="text-[9px] text-slate-400 font-bold uppercase mt-1">{t('comptable.rendement.col.pt')}: {fmt(r.valeur_jour)} / {t('common.day')}</div>
                    </td>
                    <td className="px-6 py-6 text-center">
                      <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black ${r.total_absences > 0 ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-500'}`}>
                        {r.total_absences > 0 ? <AlertTriangle size={12} /> : <Check size={12} />}
                        {r.total_absences} {t('comptable.rendement.days_absence')}
                      </div>
                      <div className="text-[9px] text-slate-400 font-medium mt-1">
                        {r.absences_mois1} + {r.absences_mois2} + {r.absences_mois3}
                      </div>
                    </td>
                    <td className="px-6 py-6 text-right">
                      <div className="font-black text-slate-700 text-sm font-mono">{fmt(r.brut_rendement)}</div>
                      <div className="text-[9px] text-slate-400 font-bold uppercase mt-1">CNAS: {fmt(r.cnas)} DA</div>
                    </td>
                    <td className="px-6 py-6 text-right">
                      <div className="text-lg font-black text-slate-900 font-mono leading-none">{fmt(r.net_rendement)}</div>
                      <div className="text-[9px] text-slate-400 font-bold uppercase mt-1">IRG: {fmt(r.irg)} DA</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {rendements.length === 0 && (
              <div className="p-32 text-center">
                <ShieldCheck size={80} className="mx-auto text-slate-100 mb-6" />
                <h4 className="text-2xl font-black text-slate-300 uppercase tracking-tighter">{t('comptable.rendement.no_data')}</h4>
                <p className="text-slate-400 font-bold mt-2">{t('comptable.rendement.click_to_calc')}</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Summary */}
        <div className="space-y-8">
          <div className="bg-slate-900 p-10 rounded-[4rem] text-white shadow-2xl relative overflow-hidden group">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary-500/20 blur-[80px] rounded-full pointer-events-none group-hover:scale-150 transition-all duration-1000"></div>
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary-400 mb-10 flex items-center gap-3">
              <TrendingUp size={16} /> {t('comptable.rendement.totals')}
            </h3>

            <div className="space-y-6">
              {[
                { label: t('comptable.rendement.total_brut'), val: totals.brut, color: 'text-white' },
                { label: t('comptable.rendement.total_cnas'), val: totals.cnas, color: 'text-slate-400' },
                { label: t('comptable.rendement.total_irg'), val: totals.irg, color: 'text-slate-400' },
              ].map(item => (
                <div key={item.label} className="border-b border-white/10 pb-4">
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-widest mb-1">{item.label}</p>
                  <p className={`text-xl font-black font-mono ${item.color}`}>{fmt(item.val)} <span className="text-xs">DA</span></p>
                </div>
              ))}
              <div className="pt-6">
                <p className="text-[10px] font-black text-primary-400 uppercase tracking-widest mb-1">{t('comptable.rendement.net_to_pay')}</p>
                <p className="text-5xl font-black text-white font-mono tracking-tighter break-all">{fmt(totals.net)}</p>
                <p className="text-xs font-black text-white/20 uppercase mt-4">{t('comptable.rendement.sum_due_for')} {TRIMESTRES.find(t2 => t2.id === trimester)?.label}</p>
              </div>
            </div>

            <button 
              onClick={handleExportPDF}
              className="w-full mt-12 py-5 bg-primary-500 hover:bg-primary-400 rounded-3xl font-black text-xs shadow-xl shadow-primary-600/30 transition-all flex items-center justify-center gap-3"
            >
              <Download size={16} /> {t('comptable.rendement.download_btn')}
            </button>
          </div>

          <div className="bg-white/80 backdrop-blur-2xl p-10 rounded-[4rem] shadow-xl border border-white">
             <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-8 flex items-center gap-2">
               <Info size={14} /> {t('comptable.rendement.important_note_title')}
             </h3>
             <p className="text-slate-500 text-sm font-medium leading-relaxed">
               {t('comptable.rendement.important_note_text')}
             </p>
             <div className="mt-8 pt-8 border-t border-slate-100">
               <div className="flex items-center justify-between text-xs font-black">
                 <span className="text-slate-400">{t('comptable.rendement.period_concerned')}</span>
                 <span className="text-slate-900">{TRIMESTRES.find(t => t.id === trimester)?.months.join(' - ')}</span>
               </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
