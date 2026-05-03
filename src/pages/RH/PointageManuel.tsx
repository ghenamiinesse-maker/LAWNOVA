import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
  CheckCircle, XCircle, Save, Loader2, ListChecks, Search,
  Clock, AlertCircle, Info, RefreshCw, Calendar,
  ChevronDown, FileText, Users
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

type PointageStatus = 'PRESENT' | 'ABSENT';

interface PointageEntry {
  status: PointageStatus;
  absence_type: string;
  has_justif: boolean;
  observation: string;
}

interface Employee {
  id: number;
  matricule: string;
  first_name: string;
  last_name: string;
  service?: string;
}

interface ExistingPointage {
  employee_id: number;
  status: PointageStatus;
  absence_type: string;
  has_justif: number;
  observation: string;
  validated_by_name: string;
}

export default function PointageManuel() {
  const { t } = useTranslation();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [pointages, setPointages] = useState<Record<number, PointageEntry>>({});
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [history, setHistory] = useState<ExistingPointage[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const initPointages = (emps: Employee[], existing: ExistingPointage[]) => {
    const init: Record<number, PointageEntry> = {};
    emps.forEach(e => {
      const found = existing.find(p => p.employee_id === e.id);
      init[e.id] = found
        ? {
            status: found.status as PointageStatus,
            absence_type: found.absence_type || 'Injustifiée',
            has_justif: found.has_justif === 1,
            observation: found.observation || ''
          }
        : { status: 'PRESENT', absence_type: 'Injustifiée', has_justif: false, observation: '' };
    });
    return init;
  };

  const fetchEmployees = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/employees/all`, { headers: hdrs() });
      const emps = Array.isArray(data) ? data.filter((e: any) => e.is_active !== 0) : [];
      setEmployees(emps);
      return emps;
    } catch (err) {
      console.error('Erreur chargement employés:', err);
      return [];
    }
  }, []);

  const fetchExistingPointages = useCallback(async (selectedDate: string) => {
    try {
      const { data } = await axios.get(`${API}/pointages-manuels?date=${selectedDate}`, { headers: hdrs() });
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }, []);

  const loadData = useCallback(async (selectedDate?: string) => {
    setRefreshing(true);
    const d = selectedDate || date;
    const [emps, existing] = await Promise.all([fetchEmployees(), fetchExistingPointages(d)]);
    setPointages(initPointages(emps, existing));
    setRefreshing(false);
  }, [date, fetchEmployees, fetchExistingPointages]);

  useEffect(() => { loadData(); }, []);

  const handleDateChange = async (newDate: string) => {
    setDate(newDate);
    setSaved(false);
    await loadData(newDate);
  };

  const handlePointageChange = (id: number, field: keyof PointageEntry, value: any) => {
    setSaved(false);
    setPointages(prev => ({
      ...prev,
      [id]: { ...prev[id], [field]: value }
    }));
  };

  const markAll = (status: PointageStatus) => {
    setSaved(false);
    const updated: Record<number, PointageEntry> = {};
    Object.keys(pointages).forEach(k => {
      const id = parseInt(k);
      updated[id] = {
        ...pointages[id],
        status,
        absence_type: status === 'ABSENT' ? (pointages[id].absence_type || 'Injustifiée') : 'Injustifiée'
      };
    });
    setPointages(updated);
  };

  const handleSave = async () => {
    setLoading(true);
    setSaved(false);
    try {
      const payload = Object.keys(pointages).map(empId => ({
        employee_id: parseInt(empId),
        date,
        status: pointages[parseInt(empId)].status === 'ABSENT' ? 'Absent' : 'Présent',
        absence_type: pointages[parseInt(empId)].absence_type,
        has_justif: pointages[parseInt(empId)].has_justif,
        observation: pointages[parseInt(empId)].observation
      }));

      const { data } = await axios.post(`${API}/pointages-manuels`, payload, { headers: hdrs() });
      setSaved(true);
      
      // Rafraîchir automatiquement après sauvegarde
      setTimeout(() => loadData(), 500);
      
      alert(`✅ Pointage enregistré avec succès !\n📊 ${data.saved} agents enregistrés\n❌ ${data.absences_created} absences créées (impact paie)`);
    } catch (err: any) {
      console.error('Erreur sauvegarde:', err);
      alert(`❌ Erreur lors de l'enregistrement: ${err.response?.data?.error || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    try {
      const { data } = await axios.get(`${API}/pointages-manuels/history`, { headers: hdrs() });
      setHistory(Array.isArray(data) ? data : []);
      setShowHistory(true);
    } catch (err) {
      console.error('Erreur historique:', err);
    }
  };

  const filtered = employees.filter(e => {
    const term = searchTerm.toLowerCase();
    return !term || (
      (e.matricule || '').toLowerCase().includes(term) ||
      (e.last_name || '').toLowerCase().includes(term) ||
      (e.first_name || '').toLowerCase().includes(term)
    );
  });

  const presentCount = Object.values(pointages).filter(p => p.status === 'PRESENT').length;
  const absentCount = Object.values(pointages).filter(p => p.status === 'ABSENT').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-500" dir="ltr">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-[3rem] shadow-xl border border-slate-100">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-3xl flex items-center justify-center text-white shadow-xl shadow-emerald-500/30">
            <ListChecks size={30} />
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              ✋ Pointage Manuel
            </h1>
            <p className="text-slate-400 font-bold mt-1">
              {employees.length} agents • {presentCount} présents • {absentCount} absents
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3">
            <Calendar size={18} className="text-slate-400" />
            <input
              type="date"
              className="outline-none bg-transparent font-bold text-slate-700"
              value={date}
              onChange={e => handleDateChange(e.target.value)}
            />
          </div>

          <button
            onClick={() => loadData()}
            disabled={refreshing}
            className="flex items-center gap-2 px-5 py-3 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
          >
            <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
            Actualiser
          </button>

          <button
            onClick={loadHistory}
            className="flex items-center gap-2 px-5 py-3 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-700 transition-all"
          >
            <FileText size={18} />
            Historique 30j
          </button>

          <button
            onClick={handleSave}
            disabled={loading}
            className={`flex items-center gap-2 px-8 py-3 rounded-2xl font-black shadow-xl transition-all ${
              saved
                ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-300'
                : 'bg-emerald-600 text-white shadow-emerald-500/30 hover:bg-emerald-700'
            }`}
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : saved ? <CheckCircle size={20} /> : <Save size={20} />}
            {loading ? 'Enregistrement...' : saved ? 'Enregistré ✓' : '💾 Enregistrer le pointage'}
          </button>
        </div>
      </div>

      {/* INFO BOX */}
      <div className="bg-blue-50 text-blue-700 p-5 rounded-2xl border border-blue-200 flex items-start gap-4 font-bold text-sm">
        <Info size={20} className="shrink-0 mt-0.5" />
        <div>
          <p className="font-black mb-1">Fonctionnement du pointage manuel :</p>
          <p>Les absences marquées <strong>« ABSENT »</strong> sont automatiquement créées dans la base et impactent la paie si le type est <strong>« Injustifiée »</strong>. Les présences sont enregistrées dans l'historique avec le nom du RH validateur.</p>
        </div>
      </div>

      {/* QUICK ACTIONS + SEARCH */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
          <input
            type="text"
            placeholder="Rechercher par nom ou matricule..."
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm text-slate-700 focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-300"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => markAll('PRESENT')}
            className="px-5 py-3 bg-emerald-100 text-emerald-700 rounded-xl text-sm font-black hover:bg-emerald-200 transition-colors flex items-center gap-2"
          >
            <CheckCircle size={16} /> ✅ Tous présents
          </button>
          <button
            onClick={() => markAll('ABSENT')}
            className="px-5 py-3 bg-red-100 text-red-700 rounded-xl text-sm font-black hover:bg-red-200 transition-colors flex items-center gap-2"
          >
            <XCircle size={16} /> ❌ Tous absents
          </button>
        </div>
      </div>

      {/* STATS BAR */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
          <p className="text-3xl font-black text-emerald-600">{presentCount}</p>
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mt-1">PRÉSENTS</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
          <p className="text-3xl font-black text-red-500">{absentCount}</p>
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mt-1">ABSENTS</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
          <p className="text-3xl font-black text-slate-700">{employees.length}</p>
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mt-1">TOTAL</p>
        </div>
      </div>

      {/* TABLE PRINCIPALE */}
      <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-black text-slate-900 flex items-center gap-3">
            <Users size={20} className="text-emerald-500" />
            Pointage du {new Date(date + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </h2>
          <span className="text-xs font-black text-slate-400 uppercase tracking-widest">
            {filtered.length} agents affichés
          </span>
        </div>

        {refreshing ? (
          <div className="p-12 text-center text-slate-400 font-bold flex items-center justify-center gap-3">
            <Loader2 size={24} className="animate-spin text-emerald-500" /> Chargement...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Employé</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Matricule</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Service</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">✅ Présent</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">❌ Absent</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Type d'absence</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Justificatif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map(e => {
                  const p = pointages[e.id] || { status: 'PRESENT', absence_type: 'Injustifiée', has_justif: false, observation: '' };
                  const isPresent = p.status === 'PRESENT';
                  const isAbsent = p.status === 'ABSENT';

                  return (
                    <tr key={e.id} className={`hover:bg-slate-50/70 transition-colors ${isAbsent ? 'bg-red-50/30' : ''}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm text-white ${isPresent ? 'bg-emerald-500' : 'bg-red-400'}`}>
                            {(e.last_name || '?')[0]}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 text-sm">{e.last_name} {e.first_name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-black text-slate-400 text-sm">#{e.matricule}</td>
                      <td className="px-6 py-4 text-xs font-bold text-slate-500">{e.service || '—'}</td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handlePointageChange(e.id, 'status', 'PRESENT')}
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto transition-all ${
                            isPresent
                              ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 scale-110'
                              : 'bg-slate-100 text-slate-300 hover:bg-emerald-100 hover:text-emerald-500'
                          }`}
                        >
                          <CheckCircle size={22} />
                        </button>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handlePointageChange(e.id, 'status', 'ABSENT')}
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto transition-all ${
                            isAbsent
                              ? 'bg-red-500 text-white shadow-lg shadow-red-500/30 scale-110'
                              : 'bg-slate-100 text-slate-300 hover:bg-red-100 hover:text-red-500'
                          }`}
                        >
                          <XCircle size={22} />
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        {isAbsent ? (
                          <select
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-sm text-slate-700 focus:ring-2 focus:ring-red-500/10 outline-none"
                            value={p.absence_type}
                            onChange={ev => handlePointageChange(e.id, 'absence_type', ev.target.value)}
                          >
                            <option value="Injustifiée">❌ Injustifiée (Impact Paie)</option>
                            <option value="Maladie">🏥 Maladie</option>
                            <option value="Congé annuel">🌴 Congé Annuel</option>
                            <option value="Mission">✈️ Mission Officielle</option>
                            <option value="Autorisation">📋 Autorisation Spéciale</option>
                            <option value="Formation">📚 Formation</option>
                            <option value="Maternité">👶 Congé Maternité</option>
                          </select>
                        ) : (
                          <span className="text-slate-300 text-xs italic">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {isAbsent ? (
                          <div className="flex items-center gap-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={p.has_justif}
                                onChange={ev => handlePointageChange(e.id, 'has_justif', ev.target.checked)}
                                className="w-4 h-4 text-emerald-500 rounded"
                              />
                              <span className="text-xs font-bold text-slate-600">Justifié</span>
                            </label>
                          </div>
                        ) : (
                          <span className="text-slate-300 text-xs italic">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* FOOTER */}
        <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <div className="w-3 h-3 rounded-full bg-emerald-500"></div> Présent
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <div className="w-3 h-3 rounded-full bg-red-500"></div> Absent
            </div>
            <Clock size={14} className="text-slate-400" />
            <span className="text-xs font-bold text-slate-400">Données sauvegardées en temps réel</span>
          </div>
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex items-center gap-2 px-8 py-4 bg-emerald-600 text-white rounded-2xl font-black shadow-xl shadow-emerald-500/20 hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
            💾 Enregistrer la journée
          </button>
        </div>
      </div>

      {/* MODAL HISTORIQUE */}
      {showHistory && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-4xl max-h-[80vh] rounded-[3rem] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Historique des 30 derniers jours</h2>
                <p className="text-slate-400 font-bold mt-1">{history.length} entrées trouvées</p>
              </div>
              <button
                onClick={() => setShowHistory(false)}
                className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 hover:bg-red-500 hover:text-white transition-all"
              >
                ✕
              </button>
            </div>
            <div className="overflow-auto flex-1">
              <table className="w-full text-left">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>
                    <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase">Date</th>
                    <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase">Employé</th>
                    <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase">Statut</th>
                    <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase">Type</th>
                    <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase">Validé par</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {history.map((h: any, i) => (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-3 font-bold text-slate-600 text-sm">{h.date}</td>
                      <td className="px-6 py-3 font-bold text-slate-800 text-sm">{h.last_name} {h.first_name}</td>
                      <td className="px-6 py-3">
                        <span className={`px-3 py-1 rounded-lg text-[10px] font-black ${
                          h.status === 'PRESENT' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {h.status === 'PRESENT' ? '✅ PRÉSENT' : '❌ ABSENT'}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-xs font-bold text-slate-500">{h.absence_type || '—'}</td>
                      <td className="px-6 py-3 text-xs font-bold text-slate-400">{h.validated_by_name || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
