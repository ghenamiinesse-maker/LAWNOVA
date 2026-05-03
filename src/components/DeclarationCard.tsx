import React from 'react';
import { FileText, Download, CheckCircle, Clock, AlertCircle, Calendar } from 'lucide-react';

interface DeclarationCardProps {
  title: string;
  type: 'DAS' | 'G50';
  month?: string;
  year: number;
  amount?: string;
  status: 'payé' | 'soumis' | 'brouillon';
  onDownload: () => void;
  onView?: () => void;
}

/**
 * CARTE DE DÉCLARATION LÉGALE (Pilier 3)
 */
export const DeclarationCard: React.FC<DeclarationCardProps> = ({ 
  title, type, month, year, amount, status, onDownload, onView 
}) => {
  const statusColors = {
    payé: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    soumis: 'bg-blue-50 text-blue-600 border-blue-200',
    brouillon: 'bg-amber-50 text-amber-600 border-amber-200'
  };

  const StatusIcon = status === 'payé' ? CheckCircle : status === 'soumis' ? Clock : AlertCircle;

  return (
    <div className="bg-white rounded-[3rem] border border-slate-100 shadow-xl overflow-hidden group hover:shadow-2xl transition-all duration-500">
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-primary-600 group-hover:bg-primary-600 group-hover:text-white transition-all duration-500 shadow-inner">
            <FileText size={24} />
          </div>
          <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border ${statusColors[status]}`}>
            <span className="flex items-center gap-2">
              <StatusIcon size={12} />
              {status}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xl font-black text-slate-900 group-hover:text-primary-600 transition-colors uppercase tracking-tight">
            {title}
          </h3>
          <div className="flex items-center gap-4 text-slate-400 font-bold text-xs uppercase tracking-widest">
            <span className="flex items-center gap-1"><Calendar size={14} /> {month ? `${month} ` : ''}{year}</span>
            <span>•</span>
            <span>Type: {type}</span>
          </div>
        </div>

        {amount && (
          <div className="mt-6 pt-6 border-t border-slate-50">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mb-1">Montant à verser</p>
            <p className="text-2xl font-black text-slate-900 font-mono tracking-tight">{amount} <span className="text-xs text-slate-400">DZD</span></p>
          </div>
        )}
      </div>

      <div className="flex border-t border-slate-50">
        <button 
          onClick={onDownload}
          className="flex-1 py-5 flex items-center justify-center gap-3 font-black text-xs uppercase tracking-widest text-primary-600 hover:bg-primary-50 transition-all border-r border-slate-100"
        >
          <Download size={16} strokeWidth={3} />
          Exporter
        </button>
        {onView && (
          <button 
            onClick={onView}
            className="flex-1 py-5 flex items-center justify-center font-black text-xs uppercase tracking-widest text-slate-400 hover:bg-slate-50 transition-all"
          >
            Détails
          </button>
        )}
      </div>
    </div>
  );
};
