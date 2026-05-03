import React from 'react';
import { Calculator, ShieldCheck, Loader2, Cpu } from 'lucide-react';

interface PayrollLoadingOverlayProps {
  isVisible: boolean;
  processedCount?: number;
  totalCount?: number;
}

/**
 * PayrollLoadingOverlay — Expérience "Premium" de chargement
 * Utilisé pendant les calculs de paie massifs pour rassurer l'utilisateur.
 * Design : Glassmorphism, animations fluides, indicateurs de sécurité.
 */
const PayrollLoadingOverlay: React.FC<PayrollLoadingOverlayProps> = ({ 
  isVisible, 
  processedCount = 0, 
  totalCount = 0 
}) => {
  if (!isVisible) return null;

  const progress = totalCount > 0 ? Math.round((processedCount / totalCount) * 100) : 0;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-500">
      <div className="relative w-full max-w-md p-8 overflow-hidden bg-white/80 backdrop-blur-xl border border-white/20 rounded-[3rem] shadow-2xl flex flex-col items-center text-center">
        
        {/* Cercles de fond stylisés */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl" />

        <div className="relative mb-8">
          <div className="relative w-24 h-24 bg-gradient-to-tr from-primary-600 to-indigo-600 rounded-3xl flex items-center justify-center shadow-xl shadow-primary-500/30 animate-pulse">
            <Calculator size={40} className="text-white" />
            <div className="absolute -top-2 -right-2 w-8 h-8 bg-emerald-500 rounded-full border-4 border-white flex items-center justify-center shadow-lg">
              <ShieldCheck size={16} className="text-white" />
            </div>
          </div>
          <div className="absolute -inset-4 border border-primary-500/20 rounded-[2.5rem] animate-[spin_8s_linear_infinite]" />
        </div>

        <h2 className="text-2xl font-black text-slate-800 mb-2">Calcul de la Paie en cours</h2>
        <p className="text-slate-500 font-medium mb-8">
          Le moteur <span className="text-primary-600 font-bold">LAWNOVA Engine</span> traite actuellement les dossiers agents avec une précision certifiée.
        </p>

        {/* Barre de progression premium */}
        <div className="w-full space-y-3 mb-8">
          <div className="flex justify-between text-xs font-black uppercase tracking-widest text-slate-400">
            <span>Sécurisation des calculs</span>
            <span>{progress}%</span>
          </div>
          <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden p-1 border border-slate-200/50">
            <div 
              className="h-full bg-gradient-to-r from-primary-500 via-indigo-500 to-emerald-500 rounded-full transition-all duration-500 ease-out shadow-[0_0_15px_rgba(99,102,241,0.5)]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-center gap-2 text-sm font-bold text-slate-600">
            <Cpu size={16} className="text-primary-500 animate-spin" />
            <span>{processedCount} / {totalCount} agents traités</span>
          </div>
        </div>

        <div className="flex items-center gap-3 px-6 py-3 bg-slate-900 rounded-2xl text-white text-xs font-bold tracking-tight shadow-xl">
          <Loader2 size={14} className="animate-spin text-primary-400" />
          <span>NE FERMEZ PAS CETTE PAGE PENDANT LE TRAITEMENT</span>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200/50 w-full">
          <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
            🛡️ Les algorithmes IRG, IEP et Cotisations sont isolés et protégés par le protocole "Code Sanctuaire".
          </p>
        </div>
      </div>
    </div>
  );
};

export default PayrollLoadingOverlay;
