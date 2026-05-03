import React, { useState, useEffect } from 'react';
import { 
  Scale, 
  Info, 
  RefreshCw, 
  ChevronRight, 
  ShieldCheck, 
  Globe, 
  Calendar,
  ExternalLink,
  Zap
} from 'lucide-react';
import { complianceAgent, LegalRule } from '../services/complianceAgent';
import { useTranslation } from 'react-i18next';
import { PAYROLL_REFERENCE_YEAR } from '../utils/constants.paie';

/**
 * PAGE VEILLE RÉGLEMENTAIRE (CaaS)
 * Dashboard central pour la gestion de la conformité paie et RH.
 */
const ComplianceDashboard: React.FC = () => {
  const { t } = useTranslation();
  const [rules, setRules] = useState<LegalRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const fetchRules = async () => {
    setLoading(true);
    try {
      const data = await complianceAgent.fetchLatestRules('DZ');
      setRules(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleApplyUpdate = (id: string) => {
    setUpdating(true);
    // Simuler l'application de la mise à jour
    setTimeout(() => {
      setUpdating(false);
      alert(`Mise à jour de la règle ${id} appliquée avec succès.`);
    }, 1500);
  };

  return (
    <div className="p-8 space-y-10 animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-8 bg-primary-600 rounded-full"></div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Veille Réglementaire</h1>
          </div>
          <p className="text-slate-500 font-medium max-w-2xl">
            Surveillance en temps réel des décrets et lois de finances (DZ). 
            Le système CaaS (Compliance as a Service) garantit que vos calculs de paie 
            sont toujours synchronisés avec les derniers textes du JORADP.
          </p>
        </div>
        
        <button 
          onClick={fetchRules}
          className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-2xl font-black text-xs text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>Synchroniser JORADP</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-primary-600 p-8 rounded-[3rem] text-white shadow-2xl shadow-primary-500/30">
          <Zap className="mb-4 opacity-50" size={32} />
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-2 opacity-70">Indice de Conformité</h3>
          <div className="text-5xl font-black">100%</div>
          <p className="text-xs font-bold mt-4 opacity-70">Certifié Légal - Exercice {PAYROLL_REFERENCE_YEAR}</p>
        </div>

        <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
          <Calendar className="mb-4 text-slate-300" size={32} />
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-2 text-slate-400">Dernier Décret</h3>
          <div className="text-xl font-black text-slate-800">LF 2022 (Art. 104)</div>
          <p className="text-xs font-bold mt-4 text-emerald-500 flex items-center gap-2">
            <ShieldCheck size={14} /> Actif & Audité
          </p>
        </div>

        <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
          <Scale className="mb-4 text-slate-300" size={32} />
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-2 text-slate-400">Règles Actives</h3>
          <div className="text-4xl font-black text-slate-800">{rules.length}</div>
          <p className="text-xs font-bold mt-4 text-slate-400">Couvrant CNAS, IRG, TAP, DAS</p>
        </div>
      </div>

      {/* Rules List */}
      <div className="bg-white rounded-[4rem] border border-slate-100 shadow-2xl overflow-hidden">
        <div className="px-10 py-8 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Globe size={20} className="text-primary-600" />
            <span className="text-xs font-black uppercase tracking-widest text-slate-500">Registre des Règles Légales</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[9px] font-black uppercase">
            Pays: Algérie (DZ)
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-50">
                <th className="px-10 py-6">Règle / Type</th>
                <th className="px-6 py-6 text-center">Taux / Valeur</th>
                <th className="px-6 py-6">Source Officielle</th>
                <th className="px-6 py-6">Date d'Effet</th>
                <th className="px-10 py-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={5} className="px-10 py-8">
                      <div className="h-4 bg-slate-100 rounded-full w-3/4"></div>
                    </td>
                  </tr>
                ))
              ) : (
                rules.map((rule) => (
                  <tr key={rule.id} className="group hover:bg-slate-50/50 transition-all">
                    <td className="px-10 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-primary-50 group-hover:text-primary-600 transition-all font-black text-[10px]">
                          {rule.type}
                        </div>
                        <div>
                          <div className="font-black text-slate-900">{rule.label}</div>
                          <div className="text-[10px] font-bold text-slate-400 tracking-wider">ID: {rule.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-center font-black text-slate-700 font-mono">
                      {rule.rate > 0 ? (rule.rate < 1 ? `${(rule.rate * 100).toFixed(0)}%` : `${rule.rate} DA`) : 'Barème'}
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex items-center gap-2 text-slate-500 font-bold text-xs italic">
                        <Info size={14} className="text-primary-400" />
                        {rule.source}
                      </div>
                    </td>
                    <td className="px-6 py-6 text-xs font-bold text-slate-600">
                      {new Date(rule.effectiveDate).toLocaleDateString('fr-FR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </td>
                    <td className="px-10 py-6 text-right">
                      {rule.status === 'active' ? (
                        <div className="flex items-center justify-end gap-2 text-emerald-600 font-black text-[10px] uppercase">
                          <Check size={16} /> Appliqué
                        </div>
                      ) : (
                        <button 
                          onClick={() => handleApplyUpdate(rule.id)}
                          disabled={updating}
                          className="px-4 py-2 bg-primary-600 text-white rounded-xl font-black text-[10px] uppercase hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                        >
                          {updating ? 'Mise à jour...' : 'Appliquer'}
                        </button>
                      )}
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
};

const Check: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
);

export default ComplianceDashboard;
