import React from 'react';
import { Check, Circle } from 'lucide-react';

interface OnboardingStepProps {
  title: string;
  description: string;
  status: 'pending' | 'active' | 'completed';
  stepNumber: number;
}

/**
 * COMPOSANT ÉTAPE D'ONBOARDING (Pilier 2)
 */
export const OnboardingStep: React.FC<OnboardingStepProps> = ({ 
  title, description, status, stepNumber 
}) => {
  return (
    <div className={`flex items-start gap-6 p-6 rounded-[2rem] transition-all duration-500 ${status === 'active' ? 'bg-primary-50 border border-primary-100' : 'bg-transparent'}`}>
      <div className="relative flex flex-col items-center">
        <div className={`
          w-10 h-10 rounded-full flex items-center justify-center font-black text-sm z-10
          transition-all duration-500
          ${status === 'completed' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30' : 
            status === 'active' ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30' : 
            'bg-slate-100 text-slate-400'}
        `}>
          {status === 'completed' ? <Check size={18} strokeWidth={3} /> : stepNumber}
        </div>
        {/* Ligne de connexion entre étapes (optionnel selon le layout parent) */}
      </div>

      <div className="space-y-1">
        <h4 className={`text-sm font-black uppercase tracking-widest transition-colors ${status === 'pending' ? 'text-slate-300' : 'text-slate-900'}`}>
          {title}
        </h4>
        <p className={`text-[11px] font-medium leading-relaxed transition-colors ${status === 'pending' ? 'text-slate-200' : 'text-slate-400'}`}>
          {description}
        </p>
      </div>
    </div>
  );
};
