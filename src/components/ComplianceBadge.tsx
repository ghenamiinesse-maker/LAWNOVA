import React, { useState, useEffect } from 'react';
import { ShieldCheck, AlertCircle } from 'lucide-react';
import { complianceAgent } from '../services/complianceAgent';

/**
 * COMPLIANCE BADGE (CaaS)
 * Affiche l'état de conformité réglementaire du système en temps réel.
 */
export const ComplianceBadge: React.FC = () => {
  const [isUpToDate, setIsUpToDate] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkCompliance = async () => {
      try {
        const rules = await complianceAgent.fetchLatestRules('DZ');
        // Simple logique : si toutes les règles "active" sont présentes
        const allActive = rules.every(r => r.status === 'active');
        setIsUpToDate(allActive);
      } catch (err) {
        setIsUpToDate(false);
      } finally {
        setLoading(false);
      }
    };

    checkCompliance();
  }, []);

  if (loading) return (
    <div className="animate-pulse h-8 w-32 bg-slate-100 rounded-full"></div>
  );

  return (
    <div className={`
      flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-black uppercase tracking-widest
      transition-all duration-300
      ${isUpToDate 
        ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
        : 'bg-amber-50 text-amber-600 border-amber-100 animate-pulse'}
    `}>
      {isUpToDate ? (
        <>
          <ShieldCheck size={14} strokeWidth={3} />
          <span>Règles à jour</span>
        </>
      ) : (
        <>
          <AlertCircle size={14} strokeWidth={3} />
          <span>Mise à jour disponible</span>
        </>
      )}
    </div>
  );
};
