import { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  AlertTriangle, Search, Download, UserCheck, BarChart3, TrendingUp, X, ListFilter, 
  Settings2, Calendar as CalendarIcon, FileCheck, CheckSquare, Briefcase, ChevronRight,
  CheckCircle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid
} from 'recharts';
import { retirementCalculator } from '../../services/retirementCalculator';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

export default function Retirements() {
  const { t } = useTranslation();
  const [data, setData] = useState<{ employees: any[], stats: any }>({ employees: [], stats: {} });
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedEmp, setSelectedEmp] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('list'); // list, calendar, stats, simulator

  // Simulator
  const [simDate, setSimDate] = useState('');
  const [simResults, setSimResults] = useState<any>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/retirements`, { headers: hdrs() });
      setData(res.data);
    } catch (error) {
      console.error('Erreur chargement retraites:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportCNRReport = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.setTextColor(10, 92, 69); // Dark Emerald
    doc.text('RÉPUBLIQUE ALGÉRIENNE DÉMOCRATIQUE ET POPULAIRE', 105, 20, { align: 'center' });
    
    doc.setFontSize(14);
    doc.setTextColor(50, 50, 50);
    doc.text('RAPPORT PRÉVISIONNEL DES DÉPARTS EN RETRAITE (CNR)', 105, 30, { align: 'center' });
    
    doc.setFontSize(10);
    doc.text(`Édité le: ${new Date().toLocaleDateString()}`, 20, 45);

    const concernes = data.employees.filter((e: any) => ['URGENT', 'PROCHE', 'NORMAL'].includes(e.alert_status));
    const massTotal = concernes.reduce((acc: number, e: any) => acc + e.retirement_pension, 0);

    doc.text(`Total des agents concernés (< 5 ans) : ${concernes.length}`, 20, 55);
    doc.text(`Masse mensuelle prévisionnelle des pensions : ${Math.round(massTotal).toLocaleString()} DA`, 20, 62);

    autoTable(doc, {
      startY: 70,
      head: [['Matricule', 'Nom & Prénom', 'Date Départ Prévue', 'Ancienneté', 'Pension Estimée']],
      body: concernes.map((r: any) => [
        r.matricule, 
        `${r.first_name} ${r.last_name}`, 
        new Date(r.retirement_date).toLocaleDateString(), 
        `${Math.floor(r.seniority_years)} ans`,
        `${Math.round(r.retirement_pension).toLocaleString()} DA`
      ]),
      headStyles: { fillColor: [10, 92, 69] },
      alternateRowStyles: { fillColor: [245, 245, 245] }
    });

    const finalY = (doc as any).lastAutoTable.finalY || 70;
    doc.setFontSize(12);
    doc.text('Le Directeur des Ressources Humaines', 140, finalY + 30);
    
    doc.save(`Rapport_CNR_${new Date().getFullYear()}.pdf`);
  };

  const runSimulation = () => {
    if (!selectedEmp || !simDate) return;
    
    // Utilisation du calculateur centralisé
    // Note: Pour une simulation RH, on peut considérer qu'on projette sans absences futures connues
    const results = retirementCalculator.calculateRetirementData(selectedEmp, 0);

    setSimResults({
      simSeniority: results.seniority,
      simAge: results.age,
      simRate: results.tauxAcquis,
      simPension: results.estimatedPension,
      canRetire: results.isEligible
    });
  };

  const filtered = data.employees.filter((e: any) => {
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      if (!e.last_name?.toLowerCase().includes(term) && 
          !e.first_name?.toLowerCase().includes(term) &&
          !e.matricule?.includes(term)) {
        return false;
      }
    }
    return true;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'URGENT': return 'bg-red-500 text-white border-red-600';
      case 'PROCHE': return 'bg-orange-500 text-white border-orange-600';
      case 'NORMAL': return 'bg-yellow-400 text-slate-900 border-yellow-500';
      case 'LOIN': return 'bg-[#0a5c45] text-white border-emerald-800';
      case 'RETRAITE': return 'bg-slate-500 text-white border-slate-600';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'URGENT': return t('rh.retirements.statuses.urgent');
      case 'PROCHE': return t('rh.retirements.statuses.close');
      case 'NORMAL': return t('rh.retirements.statuses.normal');
      case 'LOIN': return t('rh.retirements.statuses.far');
      case 'RETRAITE': return t('rh.retirements.statuses.retired');
      default: return status;
    }
  };

  const chartStatusData = data.stats.chart_status ? [
    { name: 'Urgent', value: data.stats.chart_status.URGENT, color: '#ef4444' },
    { name: 'Proche', value: data.stats.chart_status.PROCHE, color: '#f97316' },
    { name: 'Normal', value: data.stats.chart_status.NORMAL, color: '#facc15' },
    { name: 'Lointain', value: data.stats.chart_status.LOIN, color: '#0a5c45' },
    { name: 'Retraité', value: data.stats.chart_status.RETRAITE, color: '#64748b' }
  ] : [];

  const yearMap: any = {};
  data.employees.forEach((e: any) => {
    const yr = new Date(e.retirement_date).getFullYear();
    yearMap[yr] = (yearMap[yr] || 0) + 1;
  });
  const currentYear = new Date().getFullYear();
  const yrArray = Array.from({length: 6}, (_, i) => currentYear + i);
  const chartYearData = yrArray.map(y => ({ year: y, count: yearMap[y] || 0 }));

  if (loading) return <div className="p-8 text-center font-bold text-[#0a5c45] animate-pulse">{t('common.loading')}</div>;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500" dir="ltr">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 bg-white p-8 rounded-[3rem] shadow-xl border border-slate-100">
        <div>
          <h1 className="text-3xl font-black text-[#0a5c45] tracking-tight">{t('rh.retirements.title')}</h1>
          <p className="text-slate-500 font-bold">{t('rh.retirements.subtitle')}</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
          <button onClick={() => setActiveTab('list')} className={`px-6 py-3 font-black rounded-2xl whitespace-nowrap transition-all ${activeTab === 'list' ? 'bg-[#0a5c45] text-white shadow-lg shadow-[#0a5c45]/20' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}><Briefcase size={16} className="inline mr-2"/> {t('rh.retirements.tabs.list')}</button>
          <button onClick={() => setActiveTab('stats')} className={`px-6 py-3 font-black rounded-2xl whitespace-nowrap transition-all ${activeTab === 'stats' ? 'bg-[#0a5c45] text-white shadow-lg shadow-[#0a5c45]/20' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}><BarChart3 size={16} className="inline mr-2"/> {t('rh.retirements.tabs.stats')}</button>
          <button onClick={() => setActiveTab('calendar')} className={`px-6 py-3 font-black rounded-2xl whitespace-nowrap transition-all ${activeTab === 'calendar' ? 'bg-[#0a5c45] text-white shadow-lg shadow-[#0a5c45]/20' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}><CalendarIcon size={16} className="inline mr-2"/> {t('rh.retirements.tabs.calendar')}</button>
          <button onClick={() => setActiveTab('simulator')} className={`px-6 py-3 font-black rounded-2xl whitespace-nowrap transition-all ${activeTab === 'simulator' ? 'bg-[#c8973a] text-white shadow-lg shadow-[#c8973a]/20' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}><Settings2 size={16} className="inline mr-2"/> {t('rh.retirements.tabs.simulator')}</button>
        </div>
      </div>

      {/* DASHBOARD STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 px-2">
        {[
          { label: t('rh.retirements.stats.retired_total'), count: data.stats.retired_count, color: 'bg-white border-[#0a5c45]/20 text-[#0a5c45]', ic: UserCheck, sub: t('rh.retirements.stats.retired_sub') },
          { label: t('rh.retirements.stats.avg_seniority'), count: `${Math.round(data.stats.avg_seniority)} ans`, color: 'bg-white border-[#c8973a]/20 text-[#c8973a]', ic: BarChart3, sub: t('rh.retirements.stats.seniority_sub') },
          { label: t('rh.retirements.stats.early_deps'), count: data.stats.early_retirements, color: 'bg-white border-orange-200 text-orange-600', ic: TrendingUp, sub: t('rh.retirements.stats.early_sub') },
          { label: t('rh.retirements.stats.ret_rate'), count: `${data.stats.retirement_rate}%`, color: 'bg-slate-900 border-slate-900 text-white', ic: ListFilter, sub: t('rh.retirements.stats.rate_sub') },
        ].map((s, i) => (
          <div key={i} className={`p-8 rounded-[2.5rem] border ${s.color} shadow-lg flex flex-col justify-between h-44 group hover:scale-[1.02] transition-transform`}>
            <div className="flex justify-between items-start">
              <div className={`p-4 rounded-2xl ${s.color.includes('white') ? 'bg-slate-50' : 'bg-white/10'}`}>
                <s.ic size={24} />
              </div>
              <p className="text-3xl font-black">{s.count}</p>
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-widest opacity-80">{s.label}</p>
              <p className="text-[10px] opacity-60 font-bold mt-1">{s.sub}</p>
            </div>
          </div>
        ))}
      </div>

      {activeTab === 'list' && (
        <div className="px-2 space-y-6">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-3 flex-1">
              <Search className="text-slate-300" size={20} />
              <input 
                type="text" 
                placeholder={t('rh.employees.search_placeholder')} 
                className="flex-1 outline-none font-bold text-slate-700 text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button onClick={exportCNRReport} className="px-8 py-4 bg-[#c8973a] text-white rounded-2xl font-black flex items-center gap-3 hover:bg-[#b08532] shadow-xl shadow-[#c8973a]/20 transition-all">
              <Download size={20}/> {t('rh.retirements.list.report_cnr') || 'Rapport CNR (.pdf)'}
            </button>
          </div>

          {/* TABLE */}
          <div className="bg-white rounded-[3rem] shadow-xl border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('rh.retirements.table.agent')}</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('rh.retirements.table.gender')}</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('rh.retirements.table.age_law')}</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('rh.retirements.table.type')}</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('rh.retirements.table.estimated_pension')}</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('rh.retirements.table.alert_status')}</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">{t('rh.retirements.table.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.slice(0, 50).map((emp: any) => (
                    <tr key={emp.id} className="group hover:bg-slate-50 transition-colors">
                      <td className="p-6">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center font-black text-[#0a5c45] border border-slate-200 capitalize">
                            {emp.last_name[0]}
                          </div>
                          <div>
                            <p className="font-black text-slate-800 text-sm">{emp.last_name} {emp.first_name}</p>
                            <p className="text-[10px] text-[#c8973a] font-black uppercase tracking-tight">{emp.matricule} • {emp.service}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-6 text-xs font-black text-slate-500 uppercase">
                        {emp.gender === 'Féminin' || emp.gender === 'Feminine' ? t('rh.employees.form.female') : t('rh.employees.form.male')}
                      </td>
                      <td className="p-6">
                        <p className="text-sm font-black text-slate-700">{Math.floor(emp.current_age)} {t('common.year').toLowerCase()}s</p>
                        <p className="text-[10px] font-bold text-slate-400">{t('common.legal') || 'Légal'}: {emp.gender === 'Féminin' || emp.gender === 'Feminine' ? 55 : 60} {t('common.year').toLowerCase()}s</p>
                      </td>
                      <td className="p-6">
                        <span className={`px-3 py-1.5 text-[10px] font-black rounded-lg ${emp.retirement_type === 'Normale' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
                          {emp.retirement_type}
                        </span>
                      </td>
                      <td className="p-6">
                        <p className="text-sm font-black text-[#0a5c45]">{Math.round(emp.retirement_pension).toLocaleString()} DA</p>
                      </td>
                      <td className="p-6">
                        <span className={`inline-block px-4 py-2 text-[10px] font-black rounded-xl shadow-sm ${getStatusColor(emp.alert_status)}`}>
                          {getStatusLabel(emp.alert_status)}
                        </span>
                      </td>
                      <td className="p-6 flex justify-center gap-2">
                        <button 
                          onClick={() => { setSelectedEmp(emp); setActiveTab('simulator'); }}
                          className="px-4 py-2 bg-slate-100 text-slate-600 hover:bg-[#0a5c45] hover:text-white rounded-xl text-[10px] font-black uppercase transition-all">
                          {t('rh.retirements.table.actions') === 'Actions' ? 'Simuler' : 'محاكاة'}
                        </button>
                        <button 
                          onClick={() => setSelectedEmp(emp)}
                          className="p-2 bg-slate-900 text-white rounded-xl hover:bg-[#c8973a] transition-all">
                          <ChevronRight size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'stats' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 px-2">
          <div className="bg-white p-8 rounded-[3.5rem] shadow-xl border border-slate-100 h-[450px]">
            <h3 className="font-black text-slate-900 mb-8 flex items-center gap-3"><AlertTriangle size={20} className="text-rose-500" /> Répartition des Alertes</h3>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={chartStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} label>
                  {chartStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-white p-8 rounded-[3.5rem] shadow-xl border border-slate-100 h-[450px]">
            <h3 className="font-black text-slate-900 mb-8 flex items-center gap-3"><TrendingUp size={20} className="text-emerald-500" /> Prévisions de Départs (5 ans)</h3>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartYearData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontWeight: 'bold'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontWeight: 'bold'}} />
                <Tooltip cursor={{fill: '#f8fafc', radius: 10}} />
                <Bar dataKey="count" fill="#0a5c45" radius={[15, 15, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'calendar' && (
        <div className="px-2">
          <div className="bg-white p-10 rounded-[3.5rem] shadow-xl border border-slate-100">
            <h3 className="font-black text-slate-900 text-2xl mb-10 flex items-center gap-4"><CalendarIcon size={32} className="text-[#0a5c45]" /> Échéancier Proche</h3>
            <div className="space-y-6">
              {data.employees.filter((e: any) => ['URGENT', 'PROCHE'].includes(e.alert_status)).sort((a: any, b: any) => new Date(a.retirement_date).getTime() - new Date(b.retirement_date).getTime()).map(e => (
                <div key={e.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-slate-50 p-6 rounded-[2.5rem] hover:bg-[#0a5c45]/[0.02] hover:shadow-md transition-all cursor-pointer border border-transparent hover:border-[#0a5c45]/20" onClick={() => setSelectedEmp(e)}>
                  <div className="flex items-center gap-6">
                     <div className="w-16 h-16 bg-white rounded-3xl shadow-sm text-[#0a5c45] font-black flex items-center justify-center flex-col leading-none border border-slate-100">
                       <span className="text-xl">{new Date(e.retirement_date).getDate()}</span>
                       <span className="text-[10px] uppercase mt-1">{new Date(e.retirement_date).toLocaleDateString('fr-FR', {month: 'short'})}</span>
                     </div>
                     <div>
                       <p className="font-black text-slate-900 text-xl">{e.last_name} {e.first_name}</p>
                       <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">{e.post} • {e.service}</p>
                     </div>
                  </div>
                  <div className="mt-4 sm:mt-0 flex items-center gap-4">
                     <span className={`px-6 py-2.5 text-[10px] font-black rounded-2xl shadow-sm ${getStatusColor(e.alert_status)}`}>{getStatusLabel(e.alert_status)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'simulator' && selectedEmp && (
        <div className="px-2">
          <div className="bg-white p-10 rounded-[4rem] shadow-2xl border border-slate-100">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
              <div>
                <h2 className="text-4xl font-black text-[#0a5c45] tracking-tight">{t('rh.retirements.tabs.simulator')}</h2>
                <p className="text-slate-400 font-black mt-2 uppercase tracking-[0.2em]">{selectedEmp.last_name} {selectedEmp.first_name} • MTC: {selectedEmp.matricule}</p>
              </div>
              <button onClick={() => { setSelectedEmp(null); setActiveTab('list'); }} className="px-8 py-4 bg-slate-100 text-slate-400 font-black rounded-2xl hover:bg-red-50 hover:text-red-500 transition-all uppercase">{t('common.cancel') || 'ANNULER'}</button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-12">
               <div className="bg-slate-50 p-10 rounded-[3.5rem] space-y-10 border border-slate-100">
                 <h3 className="font-black text-slate-900 text-xl border-b border-slate-200 pb-4">{t('rh.retirements.simulator.params')}</h3>
                 
                 <div className="space-y-4">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">{t('rh.retirements.simulator.forecast_date')}</label>
                   <input type="date" value={simDate} onChange={e => setSimDate(e.target.value)}
                     className="w-full bg-white border border-slate-200 rounded-3xl p-6 outline-none focus:ring-4 focus:ring-[#0a5c45]/10 font-black text-slate-700 shadow-sm" />
                 </div>

                 <div className="p-8 bg-white rounded-[2.5rem] border border-slate-200/50 shadow-sm space-y-4 font-['DM_Sans']">
                   <div className="flex justify-between border-b border-slate-50 pb-4">
                     <span className="text-slate-400 font-black uppercase text-[10px]">{t('rh.retirements.simulator.ref_salary')}</span>
                     <span className="font-black text-slate-900">{Math.round(selectedEmp.ref_salary).toLocaleString()} DA</span>
                   </div>
                   <div className="flex justify-between">
                     <span className="text-slate-400 font-black uppercase text-[10px]">{t('rh.retirements.simulator.recruitment_date')}</span>
                     <span className="font-black text-slate-900">{selectedEmp.recruitment_date ? new Date(selectedEmp.recruitment_date).toLocaleDateString() : 'N/A'}</span>
                   </div>
                 </div>

                 <button onClick={runSimulation} className="w-full py-6 bg-[#c8973a] text-white font-black rounded-3xl hover:bg-[#b08532] shadow-2xl shadow-[#c8973a]/30 transition-all hover:scale-[1.02] active:scale-95">{t('rh.retirements.simulator.calculate')}</button>
               </div>

               <div className="relative">
                 {simResults ? (
                   <div className="bg-[#0a5c45] text-white p-12 rounded-[4rem] shadow-2xl flex flex-col h-full animate-in zoom-in duration-500 relative overflow-hidden">
                     <div className="absolute top-0 left-0 w-80 h-80 bg-white/5 rounded-full -translate-x-1/3 -translate-y-1/3 blur-3xl"></div>
                     
                     <div className="relative z-10 flex-1 flex flex-col justify-center">
                        <div className="mb-12">
                          <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-60 mb-4">{t('rh.retirements.simulator.estimated_pension')}</p>
                          <p className="text-7xl font-black">{Math.round(simResults.simPension).toLocaleString()}<span className="text-2xl ml-2 opacity-60">DA</span></p>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-10 border-t border-white/10 pt-10">
                          <div>
                            <p className="text-[10px] uppercase opacity-50 font-black tracking-widest mb-2">{t('rh.retirements.simulator.applied_rate')}</p>
                            <p className="text-3xl font-black">{simResults.simRate.toFixed(1)}%</p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase opacity-50 font-black tracking-widest mb-2">{t('rh.retirements.simulator.cnr_verdict')}</p>
                            <div className="flex items-center gap-3">
                              <p className="text-3xl font-black">{simResults.canRetire ? t('rh.retirements.eligible') : (t('common.not_eligible') || 'Non éligible')}</p>
                              {simResults.canRetire ? <CheckCircle size={32} className="text-emerald-400"/> : <AlertTriangle size={32} className="text-red-400"/>}
                            </div>
                          </div>
                        </div>
                     </div>
                   </div>
                 ) : (
                   <div className="h-full border-4 border-dashed border-slate-100 rounded-[4rem] flex items-center justify-center text-slate-300 flex-col gap-6 p-10 text-center">
                     <BarChart3 size={80} className="opacity-20" />
                     <p className="font-black text-slate-400 max-w-md">{t('rh.retirements.simulator.placeholder')}</p>
                   </div>
                 )}
               </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL FICHE DÉTAILLÉE */}
      {selectedEmp && activeTab === 'list' && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[600] flex items-center justify-center p-4">
          <div className="bg-white rounded-[4rem] w-full max-w-5xl max-h-[90vh] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95">
            
            <div className={`p-12 ${selectedEmp.gender === 'Féminin' || selectedEmp.gender === 'Feminine' ? 'bg-purple-900' : 'bg-[#0a5c45]'} text-white flex justify-between items-center shrink-0 relative overflow-hidden`}>
               <div className="z-10">
                <div className="flex items-center gap-4 mb-4">
                  <h3 className="text-3xl font-black tracking-tight">{t('rh.retirements.audit_title')}</h3>
                  <span className={`px-6 py-2 text-[10px] font-black rounded-full border border-white/20 ${getStatusColor(selectedEmp.alert_status)}`}>{getStatusLabel(selectedEmp.alert_status)}</span>
                </div>
                <p className="opacity-90 font-black text-xl">{selectedEmp.last_name} {selectedEmp.first_name} • <span className="text-[#c8973a] tracking-widest">{selectedEmp.matricule}</span></p>
              </div>
              <button onClick={() => setSelectedEmp(null)} className="p-4 hover:bg-white/10 rounded-2xl transition-all z-10 uppercase font-black text-xs">{t('common.close') || 'FERMER'}</button>
              <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full translate-x-1/2 -translate-y-1/2 blur-3xl pointer-events-none"></div>
            </div>

            <div className="p-12 overflow-y-auto space-y-12 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12 font-['DM_Sans']">
                <div className="space-y-6">
                   <h4 className="font-black text-slate-900 text-lg flex items-center gap-3"><UserCheck size={24} className="text-[#0a5c45]"/> {t('rh.retirements.profile_title')}</h4>
                   <div className="bg-slate-50 p-10 rounded-[3rem] grid grid-cols-2 gap-8 border border-slate-100 shadow-sm">
                     <div><p className="text-[10px] text-slate-400 font-black uppercase mb-1">{t('rh.retirements.table.age')}</p><p className="font-black text-slate-800 text-xl">{Math.floor(selectedEmp.current_age)} {t('common.year').toLowerCase()}s</p></div>
                     <div><p className="text-[10px] text-slate-400 font-black uppercase mb-1">{t('rh.employees.form.birth_date')}</p><p className="font-black text-slate-800">{new Date(selectedEmp.birth_date).toLocaleDateString()}</p></div>
                     <div><p className="text-[10px] text-slate-400 font-black uppercase mb-1">{t('rh.retirements.seniority')}</p><p className="font-black text-slate-800 text-xl">{Math.floor(selectedEmp.seniority_years)} {t('common.year').toLowerCase()}s</p></div>
                     <div><p className="text-[10px] text-slate-400 font-black uppercase mb-1">{t('rh.employees.form.recruitment_date')}</p><p className="font-black text-slate-800">{selectedEmp.recruitment_date ? new Date(selectedEmp.recruitment_date).toLocaleDateString() : 'N/A'}</p></div>
                     <div className="col-span-2 pt-4 border-t border-slate-200"><p className="text-[10px] text-slate-400 font-black uppercase mb-1">{t('rh.retirements.ref_salary')}</p><p className="font-black text-2xl text-[#0a5c45]">{Math.round(selectedEmp.ref_salary).toLocaleString()} DA</p></div>
                   </div>
                </div>

                <div className="space-y-6">
                   <h4 className="font-black text-slate-900 text-lg flex items-center gap-3"><TrendingUp size={24} className="text-[#c8973a]"/> {t('rh.retirements.scenarios_title')}</h4>
                   <div className="bg-[#c8973a]/5 border border-[#c8973a]/20 p-10 rounded-[3rem] space-y-6">
                     
                     <div className="flex justify-between items-center p-5 bg-white rounded-2xl shadow-sm border border-slate-100 hover:border-[#0a5c45] transition-all">
                       <div>
                         <p className="font-black text-slate-800 text-sm flex items-center gap-3"><span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> {t('rh.retirements.scenarios.anticipated')}</p>
                         <p className="text-[10px] text-slate-400 font-black pl-5">{Math.floor(selectedEmp.seniority_years) >= 20 ? t('rh.retirements.scenarios.available') : t('rh.retirements.scenarios.unavailable')}</p>
                       </div>
                       <div className="text-right">
                         <p className="font-black text-slate-900 text-lg">{Math.round(selectedEmp.pension_anticipated || 0).toLocaleString()} DA</p>
                       </div>
                     </div>

                     <div className="flex justify-between items-center p-6 bg-[#0a5c45] rounded-[1.5rem] shadow-xl text-white border border-[#0a5c45] scale-[1.02]">
                       <div>
                         <p className="font-black text-md flex items-center gap-3"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span> {t('rh.retirements.scenarios.normal')}</p>
                         <p className="text-[10px] opacity-70 font-black pl-5 pt-1">{selectedEmp.retirement_rate.toFixed(1)}% {t('rh.retirements.scenarios.rate')}</p>
                       </div>
                       <div className="text-right">
                         <p className="font-black text-2xl">{Math.round(selectedEmp.retirement_pension).toLocaleString()} DA</p>
                       </div>
                     </div>

                     <div className="flex justify-between items-center p-5 bg-white rounded-2xl shadow-sm border border-slate-100 hover:border-[#0a5c45] transition-all">
                       <div>
                         <p className="font-black text-slate-800 text-sm flex items-center gap-3"><span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span> {t('rh.retirements.scenarios.prolonged')}</p>
                         <p className="text-[10px] text-slate-400 font-black pl-5">{t('rh.retirements.scenarios.requires_agreement')}</p>
                       </div>
                       <div className="text-right">
                         <p className="font-black text-slate-900 text-lg">{Math.round(selectedEmp.pension_prolonged || 0).toLocaleString()} DA</p>
                       </div>
                     </div>
                   </div>
                </div>
              </div>

              <div className="bg-slate-900 p-12 rounded-[4rem] text-white overflow-hidden relative font-['DM_Sans']">
                <div className="absolute top-0 right-0 p-12 opacity-10"><FileCheck size={180}/></div>
                <div className="relative z-10">
                  <h4 className="text-xl font-black mb-8 flex items-center gap-3"><CheckSquare size={24} className="text-[#c8973a]"/> {t('rh.retirements.documents_title')}</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[
                      t('rh.retirements.docs.manuscript'),
                      t('rh.retirements.docs.birth_act'),
                      t('rh.retirements.docs.work_certs'),
                      t('rh.retirements.docs.employer_attest'),
                      t('rh.retirements.docs.family_book'),
                      t('rh.retirements.docs.ccp_check'),
                      t('rh.retirements.docs.photos'),
                      t('rh.retirements.docs.groupage_card')
                    ].map((doc, idx) => (
                      <div key={idx} className="flex items-center gap-4 p-4 border border-white/10 rounded-2xl hover:bg-white/5 transition-all">
                        <CheckSquare className="text-[#c8973a]" size={20} />
                        <span className="font-black text-sm uppercase opacity-90">{doc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-6 shrink-0">
               <button 
                onClick={() => {
                  const doc = new jsPDF();
                  doc.setFontSize(22);
                  doc.setTextColor(10, 92, 69);
                  doc.text(t('rh.retirements.pdf.title'), 105, 20, { align: 'center' });
                  doc.setFontSize(14);
                  doc.setTextColor(0,0,0);
                  doc.text(`${t('rh.retirements.table.agent')}: ${selectedEmp.last_name} ${selectedEmp.first_name}`, 20, 40);
                  doc.text(`Matricule: ${selectedEmp.matricule}`, 20, 50);
                  doc.text(`${t('rh.retirements.simulator.forecast_date')}: ${new Date(selectedEmp.retirement_date).toLocaleDateString()}`, 20, 60);
                  doc.text(`${t('rh.retirements.table.estimated_pension')}: ${Math.round(selectedEmp.retirement_pension).toLocaleString()} DA`, 20, 80);
                  doc.save(`Simulation_CNR_${selectedEmp.matricule}.pdf`);
                }}
                className="flex-1 py-5 bg-[#c8973a] text-white rounded-[1.5rem] font-black flex items-center justify-center gap-4 hover:bg-[#b08532] shadow-2xl shadow-[#c8973a]/30 transition-all hover:scale-[1.01]">
                <Download size={24}/> {t('rh.retirements.simulator.download_pdf') || 'TÉLÉCHARGER LA SIMULATION EN PDF'}
              </button>
              <button onClick={() => setSelectedEmp(null)} className="px-12 py-5 bg-slate-200 text-slate-500 font-black rounded-[1.5rem] hover:bg-slate-300 transition-all uppercase">{t('common.close') || 'FERMER'}</button>
            </div>
            
          </div>
        </div>
      )}

    </div>
  );
}
