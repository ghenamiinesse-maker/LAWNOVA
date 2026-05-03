import { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Users, Calendar as CalIcon, AlertCircle, Clock, 
  TrendingUp, FileCheck, Info, ChevronRight 
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';

export default function AbsenceDashboard() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const { data } = await axios.get('/api/absences/dashboard', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStats(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading || !stats) return <div className="p-10 text-center font-black animate-pulse text-[#0a5c45]">{t('common.loading')}</div>;

  const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6', '#6366f1'];
  const chartData = stats.statsByType.map((s: any) => ({ name: s.type, value: s.count }));

  return (
    <div className="space-y-8 animate-in mt-10 duration-500" dir="ltr">
      <div className="flex justify-between items-center px-4">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">{t('common.presence_dashboard')}</h1>
          <p className="text-slate-500 font-medium">{t('common.presence_subtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 px-4 font-['DM_Sans']">
        <StatCard 
          label={t('rh.absences.stats.today')} 
          value={stats.todayAbsents.length} 
          icon={Users} 
          color="bg-red-500" 
        />
        <StatCard 
          label={t('rh.absences.stats.pending_validation')} 
          value={stats.pendingCount} 
          icon={FileCheck} 
          color="bg-amber-500" 
        />
        <StatCard 
          label={t('dashboard.presence_rate')} 
          value="94.2%" 
          icon={TrendingUp} 
          color="bg-emerald-500" 
        />
        <StatCard 
          label={t('common.absence_cost')} 
          value="-42,000 DA" 
          icon={AlertCircle} 
          color="bg-slate-900" 
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 px-4 font-['DM_Sans']">
        <div className="xl:col-span-2 bg-white rounded-[2.5rem] p-8 shadow-xl border border-slate-100">
           <h3 className="text-xl font-black text-slate-900 mb-8 flex items-center gap-3">
              <CalIcon size={24} className="text-[#0a5c45]" />
              {t('common.absence_distribution')}
           </h3>
           <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
           </div>
        </div>

        <div className="bg-white rounded-[2.5rem] p-8 shadow-xl border border-slate-100">
           <h3 className="text-xl font-black text-slate-900 mb-8">{t('common.absent_today_list')}</h3>
           <div className="space-y-4">
              {stats.todayAbsents.length > 0 ? stats.todayAbsents.map((abs: any) => (
                <div key={abs.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-[#0a5c45]/30 transition-all">
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center font-black text-xs text-slate-600">
                         {abs.first_name[0]}{abs.last_name[0]}
                      </div>
                      <div>
                         <p className="font-black text-slate-900 text-sm leading-none">{abs.last_name} {abs.first_name}</p>
                         <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{abs.type}</p>
                      </div>
                   </div>
                   <span className="text-[10px] font-black text-red-500 uppercase">Absent</span>
                </div>
              )) : (
                <div className="text-center py-10">
                   <Info size={32} className="mx-auto text-slate-200 mb-2" />
                   <p className="text-xs font-black text-slate-400">{t('common.everyone_present')}</p>
                </div>
              )}
           </div>
        </div>
      </div>

      <div className="mx-4 bg-slate-900 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden group">
         <div className="absolute top-0 right-0 w-64 h-64 bg-[#0a5c45]/20 rounded-full translate-x-1/3 -translate-y-1/3 blur-3xl"></div>
         <div className="flex flex-col md:flex-row items-center justify-between gap-8 relative z-10">
            <div className="text-center md:text-left">
               <h2 className="text-2xl font-black mb-2">{t('common.biometric_mgmt')}</h2>
               <p className="text-slate-400 font-medium">{t('common.biometric_subtitle')}</p>
            </div>
            <button className="px-10 py-5 bg-[#0a5c45] rounded-2xl font-black hover:bg-[#0e7a5c] transition-all shadow-xl shadow-[#0a5c45]/20 active:scale-95 flex items-center gap-3">
               {t('common.configure_biometric')} <ChevronRight size={20} />
            </button>
         </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: any) {
  return (
    <div className="bg-white p-8 rounded-[3rem] shadow-xl border border-slate-100 flex items-center space-x-6">
      <div className={`p-4 rounded-2xl ${color} shadow-lg shadow-${color.split('-')[1]}-500/20 text-white`}>
        <Icon size={28} />
      </div>
      <div>
        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</h4>
        <div className="text-2xl font-black text-slate-900 tracking-tight">{value}</div>
      </div>
    </div>
  );
}
