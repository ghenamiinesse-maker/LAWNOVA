import { useEffect, useState } from 'react';
import axios from 'axios';
import MonEspace from './MonEspace';
import { 
  Users, Wallet, Clock, ShieldCheck, 
  TrendingUp, Calendar, ArrowRight, UserPlus, FileText, Activity
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Dashboard({ user }: { user: any }) {
  const { t } = useTranslation();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await axios.get('/api/dashboard/stats', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setStats(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (user?.role !== 'Salarié') {
      fetchStats();
    } else {
      setLoading(false);
    }
  }, [user]);

  if (user?.role === 'Salarié') {
    return <MonEspace user={user} />;
  }

  if (loading) return (
    <div className="animate-pulse space-y-6 font-['DM_Sans']">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         {[1,2,3,4].map(i => <div key={i} className="h-32 bg-white/60 border border-[#e2ede9] rounded-2xl"></div>)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1,2,3].map(i => <div key={i} className="h-96 bg-white/60 border border-[#e2ede9] rounded-2xl"></div>)}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-8 font-['DM_Sans']">
      
      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1 - PRIMARY */}
        <div 
          className="bg-[#0a5c45] text-white rounded-2xl border border-transparent shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 overflow-hidden flex flex-col justify-between p-6 animate-in slide-in-from-bottom-2 duration-500 relative"
        >
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none scale-150 transform translate-x-4 -translate-y-4">
            <Users size={80} />
          </div>

          <div className="flex justify-between items-start z-10 relative">
             <div className="w-10 h-10 rounded-xl bg-[#d4efe7]/20 flex items-center justify-center text-xl shadow-inner">
               <Users size={20} />
             </div>
             <span className="px-3 py-1 bg-white/20 rounded-full text-[11px] font-semibold tracking-wide backdrop-blur-sm">
               {t('dashboard.active_this_month')}
             </span>
          </div>
          <div className="mt-8 z-10 relative">
             <p className="text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1 font-['Playfair_Display']">{t('dashboard.total_employees')}</p>
             <p className="font-['Playfair_Display'] font-bold text-5xl leading-none">{stats?.total_employees || 284}</p>
             <p className="text-[12px] font-medium text-[#d4efe7]/90 mt-3 flex justify-between items-end border-t border-white/10 pt-2">
               <span>{t('dashboard.directory_up_to_date')}</span>
               <span className="text-[10px] font-bold">↑ 4.4%</span>
             </p>
          </div>
        </div>

        {/* Card 2 - Budget */}
        <div 
          className="bg-white rounded-2xl border border-[#e2ede9] shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 overflow-hidden flex flex-col justify-between p-6 animate-in slide-in-from-bottom-2 duration-500 delay-75"
        >
          <div className="flex justify-between items-start">
             <div className="w-10 h-10 rounded-xl bg-[#d4efe7] text-[#0a5c45] flex items-center justify-center text-xl">
               <Wallet size={20} />
             </div>
             <span className="px-3 py-1 bg-green-50 text-green-600 rounded-full text-[11px] font-bold tracking-wide border border-green-100/50">
               {t('dashboard.calculated')}
             </span>
          </div>
          <div className="mt-8">
             <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1 font-['Playfair_Display']">{t('dashboard.salary_mass')}</p>
             <p className="font-['Playfair_Display'] font-bold text-4xl text-gray-800 leading-tight">12.4M <span className="text-lg text-gray-400 ml-1">DZD</span></p>
             <p className="text-[12px] font-medium text-gray-400 mt-2 flex justify-between border-t border-[#e2ede9] pt-2">
               <span>{t('dashboard.period')} Mars 2026</span>
             </p>
          </div>
        </div>

        {/* Card 3 - Retraites */}
        <div 
          className="bg-white rounded-2xl border border-[#e2ede9] shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 overflow-hidden flex flex-col justify-between p-6 animate-in slide-in-from-bottom-2 duration-500 delay-150"
        >
          <div className="flex justify-between items-start">
             <div className="w-10 h-10 rounded-xl bg-[#d4efe7] text-amber-500 flex items-center justify-center text-xl">
               <Clock size={20} />
             </div>
             <span className="px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-[11px] font-bold tracking-wide border border-amber-100/50">
               {t('dashboard.pending')}
             </span>
          </div>
          <div className="mt-8">
             <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1 font-['Playfair_Display']">{t('dashboard.retirement_alerts')}</p>
             <p className="font-['Playfair_Display'] font-bold text-4xl text-gray-800 leading-tight">07</p>
             <p className="text-[12px] font-medium text-amber-500 mt-2 flex justify-between border-t border-[#e2ede9] pt-2">
               <span>⚠ {t('dashboard.priority_files')}</span>
             </p>
          </div>
        </div>

        {/* Card 4 - Conformité */}
        <div 
          className="bg-white rounded-2xl border border-[#e2ede9] shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 overflow-hidden flex flex-col justify-between p-6 animate-in slide-in-from-bottom-2 duration-500 delay-200"
        >
          <div className="flex justify-between items-start">
             <div className="w-10 h-10 rounded-xl bg-[#d4efe7] text-blue-500 flex items-center justify-center text-xl">
               <ShieldCheck size={20} />
             </div>
             <span className="px-3 py-1 bg-green-50 text-green-600 rounded-full text-[11px] font-bold tracking-wide border border-green-100/50">
               {t('dashboard.optimal')}
             </span>
          </div>
          <div className="mt-8">
             <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1 font-['Playfair_Display']">{t('dashboard.compliance_index')}</p>
             <p className="font-['Playfair_Display'] font-bold text-4xl text-[#0a5c45] leading-tight">98%</p>
             <p className="text-[12px] font-medium text-green-500 mt-2 flex justify-between border-t border-[#e2ede9] pt-2">
               <span>{t('dashboard.respect_decrees')}</span>
             </p>
          </div>
        </div>

      </div>

      {/* BOTTOM PANELS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-700 delay-300">
        
        {/* Panel A - Agents Récents */}
        <div className="bg-white rounded-2xl border border-[#e2ede9] overflow-hidden flex flex-col h-full shadow-sm hover:shadow-md transition-shadow duration-300">
          <div className="border-b border-[#e2ede9] px-6 py-4 flex justify-between items-center bg-gray-50/50">
             <h3 className="font-['Playfair_Display'] font-bold text-gray-800 text-lg">{t('dashboard.identified_agents')}</h3>
             <button className="text-[11px] uppercase tracking-wider font-bold text-[#0a5c45] hover:text-[#c8973a] transition-colors">{t('dashboard.see_all')}</button>
          </div>
          <div className="flex-1 p-0">
             <div className="divide-y divide-[#e2ede9]">
               {[
                 { in: 'N', name: 'Nadir BENSAID', role: 'Administrateur', pill: t('dashboard.active'), color: 'green', bg: 'bg-green-100 text-green-700' },
                 { in: 'K', name: 'Karim ZIANI', role: 'Comptable', pill: t('dashboard.pending'), color: 'amber', bg: 'bg-amber-100 text-amber-700' },
                 { in: 'A', name: 'Amina CHERIF', role: 'RH', pill: t('dashboard.on_leave'), color: 'red', bg: 'bg-red-100 text-red-600' },
                 { in: 'S', name: 'Sofiane MEBARKI', role: 'Ingénieur', pill: t('dashboard.active'), color: 'green', bg: 'bg-green-100 text-green-700' },
                 { in: 'L', name: 'Lina HAMIDI', role: 'Juriste', pill: t('dashboard.active'), color: 'green', bg: 'bg-green-100 text-green-700' },
               ].map((agent, i) => (
                  <div key={i} className="px-6 py-3.5 flex items-center justify-between hover:bg-gray-50 transition-colors group">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow-sm ${agent.bg}`}>
                        {agent.in}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-800 font-['DM_Sans'] group-hover:text-[#0a5c45] transition-colors">{agent.name}</p>
                        <p className="text-xs text-gray-400 font-medium">{agent.role}</p>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 text-[10px] uppercase font-bold tracking-widest rounded-md border
                      ${agent.color === 'green' ? 'bg-green-100 text-green-700 border-green-200' : ''}
                      ${agent.color === 'amber' ? 'bg-amber-100 text-amber-700 border-amber-200' : ''}
                      ${agent.color === 'red' ? 'bg-red-100 text-red-600 border-red-200' : ''}
                    `}>
                      {agent.pill}
                    </span>
                  </div>
               ))}
             </div>
          </div>
        </div>

        {/* Panel B - Activité Récente */}
        <div className="bg-white rounded-2xl border border-[#e2ede9] overflow-hidden flex flex-col h-full shadow-sm hover:shadow-md transition-shadow duration-300">
          <div className="border-b border-[#e2ede9] px-6 py-4 flex justify-between items-center bg-gray-50/50">
             <h3 className="font-['Playfair_Display'] font-bold text-gray-800 text-lg">{t('dashboard.system_activity')}</h3>
             <button className="text-[11px] uppercase tracking-wider font-bold text-[#0a5c45] hover:text-[#c8973a] transition-colors">{t('dashboard.actions')}</button>
          </div>
          <div className="flex-1 p-6 relative">
             <div className="absolute left-[39px] top-6 bottom-6 w-px bg-[#e2ede9]"></div>
             <div className="space-y-6">
                {[
                  { dot: 'bg-green-500', title: t('dashboard.payroll_validation'), time: '10 min', dept: t('dashboard.accounting') },
                  { dot: 'bg-amber-400', title: t('dashboard.regulatory_watch'), time: '1h', dept: t('dashboard.legal_watch') },
                  { dot: 'bg-blue-500', title: t('dashboard.new_leave_request'), time: '2h', dept: t('dashboard.hr_workflow') },
                  { dot: 'bg-green-500', title: t('dashboard.retirement_simulation'), time: '3h', dept: t('dashboard.retirements') },
                  { dot: 'bg-amber-400', title: t('dashboard.quarterly_archive'), time: '5h', dept: t('dashboard.system') },
                ].map((act, i) => (
                  <div key={i} className="flex gap-5 relative z-10 group cursor-pointer">
                    <div className="mt-1 bg-white p-1 rounded-full">
                       <div className={`w-3.5 h-3.5 rounded-full ring-4 ring-white shadow-sm ${act.dot} group-hover:scale-125 transition-transform duration-300`}></div>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800 leading-snug group-hover:text-[#0a5c45] transition-colors font-['DM_Sans']">{act.title}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-xs font-medium text-gray-400">{act.time}</span>
                        <span className="w-1 h-1 bg-[#e2ede9] rounded-full"></span>
                        <span className="text-[10px] uppercase tracking-wider font-bold text-[#c8973a] bg-amber-50/50 px-2 py-0.5 rounded border border-amber-100/50">{act.dept}</span>
                      </div>
                    </div>
                  </div>
                ))}
             </div>
          </div>
        </div>

        {/* Panel C - Vue Rapide */}
        <div className="bg-white rounded-2xl border border-[#e2ede9] overflow-hidden flex flex-col h-full shadow-sm hover:shadow-md transition-shadow duration-300">
          <div className="border-b border-[#e2ede9] px-6 py-4 flex justify-between items-center bg-gray-50/50">
             <h3 className="font-['Playfair_Display'] font-bold text-gray-800 text-lg">{t('dashboard.live_indicators')}</h3>
             <span className="text-[11px] uppercase font-bold text-gray-400">{t('dashboard.real_time')}</span>
          </div>
          <div className="flex-1 p-6 flex flex-col justify-between">
              <div className="space-y-5">
                {[
                  { label: t('dashboard.effective_presence'), value: '250', pct: 88, color: 'bg-green-500', bg: 'bg-green-100' },
                  { label: t('dashboard.on_leave'), value: '34', pct: 12, color: 'bg-amber-400', bg: 'bg-amber-100' },
                  { label: t('dashboard.lateness_absences'), value: '08', pct: 3, color: 'bg-red-500', bg: 'bg-red-100' },
                  { label: t('dashboard.closed_payrolls'), value: '95%', pct: 95, color: 'bg-green-500', bg: 'bg-green-100' },
                  { label: t('dashboard.system_availability'), value: '100%', pct: 100, color: 'bg-[#0a5c45]', bg: 'bg-emerald-100' },
                ].map((bar, i) => (
                  <div key={i}>
                    <div className="flex justify-between items-end mb-1.5">
                      <span className="text-[13px] font-semibold text-gray-600">{bar.label}</span>
                      <span className="text-[13px] font-bold text-gray-900 font-['DM_Sans']">{bar.value}</span>
                    </div>
                    <div className={`h-2 w-full rounded-full overflow-hidden ${bar.bg}`}>
                      <div className={`h-full ${bar.color} rounded-full transition-all duration-1000 ease-out`} style={{width: `${bar.pct}%`}}></div>
                    </div>
                  </div>
                ))}
              </div>

             <div className="mt-8 pt-4 border-t border-[#e2ede9] mb-2">
               <button className="w-full bg-[#0a5c45] hover:bg-[#0e7a5c] text-white rounded-xl py-3 px-4 font-bold text-sm shadow-lg shadow-[#0a5c45]/20 hover:shadow-[#0a5c45]/30 transition-all flex flex-col items-center">
                 <span className="flex items-center gap-2"><FileText size={16}/> {t('dashboard.generate_flash_report')}</span>
                 <span className="text-[10px] font-medium text-white/70 uppercase tracking-widest mt-1 block font-['DM_Sans']">{t('dashboard.pdf_version')}</span>
               </button>
             </div>
          </div>
        </div>

      </div>
    </div>
  );
}
