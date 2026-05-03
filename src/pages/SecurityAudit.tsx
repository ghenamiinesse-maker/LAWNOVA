import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Activity, 
  UserX, 
  Monitor, 
  Search, 
  Download, 
  Filter, 
  Clock, 
  Globe, 
  Cpu, 
  AlertTriangle,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ConnectionLog {
  id: number;
  user_id: number;
  nom_complet: string;
  role: string;
  email: string;
  ip_address: string;
  location: string;
  device_type: string;
  browser_name: string;
  browser_version: string;
  os_name: string;
  os_version: string;
  statut: string;
  login_at: string;
  logout_at: string | null;
  heartbeat_at: string;
}

interface Stats {
  active: number;
  totalToday: number;
  failedToday: number;
  peakHour: string;
}

const SecurityAudit: React.FC = () => {
  const [logs, setLogs] = useState<ConnectionLog[]>([]);
  const [stats, setStats] = useState<Stats>({ active: 0, totalToday: 0, failedToday: 0, peakHour: 'N/A' });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ role: '', statut: '', search: '' });

  const fetchLogs = async () => {
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams(filters);
      const res = await fetch(`http://localhost:3001/api/audit/session-logs?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setLogs(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:3001/api/audit/stats', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setStats(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchLogs();
    fetchStats();
    
    // Short Polling - 10 seconds as per Architect orientation
    const interval = setInterval(() => {
      fetchLogs();
      fetchStats();
    }, 10000);

    return () => clearInterval(interval);
  }, [filters]);

  const handleExport = async () => {
    const token = localStorage.getItem('token');
    window.open(`http://localhost:3001/api/audit/export?token=${token}`, '_blank');
  };

  const isAnomalousTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const hour = date.getHours();
    return hour < 7 || hour >= 22; // Alerte hors horaires (07h-22h)
  };

  const getRoleColor = (role: string) => {
    switch (role?.toLowerCase()) {
      case 'admin': return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
      case 'rh': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'comptable': return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';
      case 'salarié': return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
      default: return 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30';
    }
  };

  return (
    <div className="p-6 space-y-6 bg-slate-950 min-h-screen">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <ShieldCheck className="text-emerald-500 w-10 h-10" />
            Audit & Sécurité Système
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Surveillance en temps réel des flux de connexion et détection d'anomalies.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-5 py-2.5 rounded-2xl border border-slate-700 transition font-bold"
          >
            <Download size={18} />
            Exporter CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Sessions Actives', value: stats.active, icon: Activity, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { label: 'Flux du Jour', value: stats.totalToday, icon: Monitor, color: 'text-blue-400', bg: 'bg-blue-400/10' },
          { label: 'Tentatives Échouées', value: stats.failedToday, icon: UserX, color: 'text-rose-400', bg: 'bg-rose-500/10' },
          { label: 'Heure de Pic', value: stats.peakHour, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10' }
        ].map((kpi, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={kpi.label} 
            className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-6 rounded-3xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-slate-500 text-sm font-medium mb-1">{kpi.label}</p>
                <p className={`text-3xl font-black ${kpi.color}`}>{kpi.value}</p>
              </div>
              <div className={`${kpi.bg} p-3 rounded-2xl`}>
                <kpi.icon className={kpi.color} size={24} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Controls & Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Left Column: Activity Feed / Analytics */}
        <div className="xl:col-span-1 space-y-6">
          <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl">
            <h3 className="text-white font-bold mb-4 flex items-center gap-2">
              <Filter className="text-emerald-500" size={18} />
              Filtres d'audit
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-500 uppercase font-black mb-1 block">Rôle Utilisateur</label>
                <select 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:border-emerald-500 outline-none"
                  value={filters.role}
                  onChange={e => setFilters({...filters, role: e.target.value})}
                >
                  <option value="">Tous les rôles</option>
                  <option value="Admin">Administrateur</option>
                  <option value="RH">RH</option>
                  <option value="Comptable">Comptable</option>
                  <option value="Manager">Manager</option>
                  <option value="Salarié">Salarié</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 uppercase font-black mb-1 block">Statut Connexion</label>
                <select 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:border-emerald-500 outline-none"
                  value={filters.statut}
                  onChange={e => setFilters({...filters, statut: e.target.value})}
                >
                  <option value="">Tous les statuts</option>
                  <option value="Réussie">Succès</option>
                  <option value="Échouée">Echecs</option>
                  <option value="Déconnexion manuelle">Validé</option>
                </select>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                <input 
                  type="text" 
                  placeholder="IP, Nom, Email..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-slate-300 outline-none focus:border-emerald-500 transition"
                  value={filters.search}
                  onChange={e => setFilters({...filters, search: e.target.value})}
                />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-600/20 to-emerald-950/20 border border-emerald-500/20 p-6 rounded-3xl">
             <div className="flex items-center gap-3 mb-3">
               <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
               <h3 className="text-emerald-400 font-bold">Système Nominal</h3>
             </div>
             <p className="text-emerald-200/60 text-xs leading-relaxed">
               La surveillance LAWNOVA est active. Toutes les requêtes sont journalisées dans un bloc immuable conforme au standard de sécurité des SI.
             </p>
          </div>
        </div>

        {/* Right Column: Main Log Table */}
        <div className="xl:col-span-3">
          <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900 border-b border-slate-800">
                    <th className="p-4 text-xs text-slate-500 uppercase font-black">Utilisateur</th>
                    <th className="p-4 text-xs text-slate-500 uppercase font-black text-center">Rôle</th>
                    <th className="p-4 text-xs text-slate-500 uppercase font-black">Technique (IP/OS)</th>
                    <th className="p-4 text-xs text-slate-500 uppercase font-black">Horodatage (JJ/MM/AA)</th>
                    <th className="p-4 text-xs text-slate-500 uppercase font-black text-center">Durée Session</th>
                    <th className="p-4 text-xs text-slate-500 uppercase font-black text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  <AnimatePresence mode="popLayout">
                    {logs.map((log) => {
                      const isAnomaly = isAnomalousTime(log.login_at) || log.statut === 'Échouée';
                      return (
                        <motion.tr 
                          layout
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          key={log.id} 
                          className={`hover:bg-slate-800/30 transition group ${isAnomaly ? 'bg-rose-500/5' : ''}`}
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-400 border border-slate-700">
                                {log.nom_complet.split(' ').map(n=>n[0]).join('')}
                              </div>
                              <div>
                                <div className="text-sm font-bold text-slate-200">{log.nom_complet}</div>
                                <div className="text-[10px] text-slate-500 font-medium">{log.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black border uppercase tracking-wider ${getRoleColor(log.role)}`}>
                              {log.role}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400">
                                <Globe size={10} className="text-slate-600" />
                                {log.ip_address}
                                <span className="text-[9px] text-slate-600">({log.location})</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                                <Cpu size={10} className="text-slate-600" />
                                {log.os_name} · {log.browser_name}
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                              <Clock size={12} className="text-slate-600" />
                              {new Date(log.login_at).toLocaleTimeString('fr-FR')}
                              <span className="text-slate-600 font-medium text-[10px]">
                                {new Date(log.login_at).toLocaleDateString('fr-FR')}
                              </span>
                            </div>
                            {isAnomalousTime(log.login_at) && (
                              <div className="text-[9px] text-rose-400 font-black mt-0.5 flex items-center gap-1">
                                <AlertTriangle size={8} /> HORS HORAIRES
                              </div>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <div className="text-xs font-black text-slate-400">
                              {log.logout_at ? 'Terminée' : (
                                <span className="flex items-center justify-center gap-2 text-emerald-400">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                                  Active
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4 text-right">
                            <div className={`text-xs font-black ${log.statut === 'Échouée' ? 'text-rose-400' : 'text-emerald-400'}`}>
                              {log.statut}
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
              {loading && (
                <div className="p-20 text-center flex flex-col items-center">
                   <div className="w-10 h-10 border-4 border-slate-700 border-t-emerald-500 rounded-full animate-spin mb-4" />
                   <div className="text-slate-500 font-bold uppercase tracking-widest text-xs">Analyse des flux...</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SecurityAudit;
