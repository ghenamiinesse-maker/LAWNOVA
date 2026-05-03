import React from 'react';
import { AlertTriangle, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface TurnoverRiskCardProps {
  name: string;
  department: string;
  score: number;
  level: 'low' | 'medium' | 'high';
  factors: string[];
}

/**
 * CARTE ANALYTIC - RISQUE DE DÉPART (Pilier 4)
 */
export const TurnoverRiskCard: React.FC<TurnoverRiskCardProps> = ({ 
  name, department, score, level, factors 
}) => {
  const config = {
    high: { color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-100', icon: <TrendingUp size={16}/> },
    medium: { color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-100', icon: <Minus size={16}/> },
    low: { color: 'text-emerald-500', bg: 'bg-emerald-50', border: 'border-emerald-100', icon: <TrendingDown size={16}/> }
  };

  return (
    <div className={`p-8 rounded-[3rem] border shadow-xl transition-all hover:shadow-2xl ${config[level].bg} ${config[level].border}`}>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h4 className="font-black text-slate-900 uppercase tracking-tight">{name}</h4>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{department}</p>
        </div>
        <div className={`p-3 rounded-2xl bg-white shadow-sm font-black text-sm flex items-center gap-2 ${config[level].color}`}>
          {score}% {config[level].icon}
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Facteurs de Risque</p>
        <div className="flex flex-wrap gap-2">
          {factors.map((f, i) => (
            <span key={i} className="px-3 py-1.5 bg-white/50 border border-white rounded-lg text-[9px] font-bold text-slate-600">
              {f}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-white/40 flex items-center justify-between">
         <span className={`text-[10px] font-black uppercase tracking-widest ${config[level].color}`}>
            Risque {level.toUpperCase()}
         </span>
         <button className="text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-colors underline underline-offset-4">
            Plan de Rétention
         </button>
      </div>
    </div>
  );
};
