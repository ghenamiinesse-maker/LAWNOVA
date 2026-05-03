import { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { 
  Calculator, Check, AlertCircle, TrendingDown, TrendingUp
} from 'lucide-react';
import { PAYROLL_REFERENCE_YEAR } from '../../utils/constants.paie';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

export default function BudgetTotal() {
  const { t } = useTranslation();
  
  const [rapports, setRapports] = useState<any[]>([]);
  const [selectedYear, setSelectedYear] = useState(PAYROLL_REFERENCE_YEAR);
  const [budgetAlloue, setBudgetAlloue] = useState<number>(350000000); // 350 Million DA default annual budget
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, [selectedYear]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Pour cet exemple, nous récupérerons les rapports mois par mois pour simuler l'année
      let allYearRapports: any[] = [];
      for(let m = 1; m <= 12; m++) {
        const res = await axios.get(`${API}/tresorerie/rapports?mois=${m}&annee=${selectedYear}`, { headers: hdrs() });
        allYearRapports = [...allYearRapports, ...res.data];
      }
      setRapports(allYearRapports);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const totalMS = rapports.reduce((acc, r) => acc + (r.montant_total || 0), 0);
  const variance = budgetAlloue - totalMS;
  const isDeficit = variance < 0;
  const percentageUsed = ((totalMS / budgetAlloue) * 100).toFixed(1);

  return (
    <div className="space-y-8 pb-24 font-['Inter'] animate-in fade-in slide-in-from-bottom-4 duration-700 text-left">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-slate-900 p-10 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
        <div className="z-10">
          <h1 className="text-4xl font-black tracking-tight mb-2">Budget Total annuel</h1>
          <p className="text-slate-400 font-bold text-lg">Vérification de l'adéquation des fonds vs Masse Salariale globale</p>
        </div>
        
        <div className="flex items-center gap-4 mt-8 lg:mt-0 z-10 bg-white/5 p-3 rounded-2xl backdrop-blur-md border border-white/10">
          <div className="flex items-center gap-3 px-4">
            <Calculator size={20} className="text-[#d4a853]" />
            <select 
              className="bg-transparent border-none text-white font-black focus:ring-0 cursor-pointer outline-none appearance-none text-sm" 
              value={selectedYear} 
              onChange={e => setSelectedYear(Number(e.target.value))}
            >
              {[PAYROLL_REFERENCE_YEAR - 2, PAYROLL_REFERENCE_YEAR - 1, PAYROLL_REFERENCE_YEAR, PAYROLL_REFERENCE_YEAR + 1].map(y => <option key={y} value={y} className="text-slate-900 font-bold">{y}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Config Budget Allocation */}
         <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col justify-center">
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">Fonds Annuels Alloués (DA)</h3>
            <div className="flex items-center gap-4">
               <input 
                 type="number" 
                 value={budgetAlloue}
                 onChange={e => setBudgetAlloue(Number(e.target.value))}
                 className="w-full text-3xl font-black text-slate-800 bg-slate-50 border-none rounded-2xl p-4 focus:ring-4 focus:ring-primary-500/10 transition-all font-mono"
               />
            </div>
            <p className="text-xs font-bold text-slate-400 mt-4">Montant attribué par l'État / recettes de la commune pour couvrir les frais de fonctionnement.</p>
         </div>

         {/* Total Masse Salariale */}
         <div className="bg-slate-50 p-8 rounded-[2.5rem] shadow-inner border border-slate-200">
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">Masse Salariale Consommée ({selectedYear})</h3>
            <div className="text-5xl font-black text-slate-900 font-mono">
               {totalMS.toLocaleString()} <span className="text-lg text-slate-400">DA</span>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs font-black uppercase">
               <span className="text-slate-500">Taux global d'exécution :</span>
               <span className={isDeficit ? 'text-red-500' : 'text-emerald-500'}>{percentageUsed}%</span>
            </div>
         </div>

         {/* Variance / Solde */}
         <div className={`p-8 rounded-[2.5rem] border flex flex-col justify-center transition-colors ${isDeficit ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
            <h3 className={`text-[10px] font-black uppercase tracking-widest mb-4 ${isDeficit ? 'text-red-400' : 'text-emerald-500'}`}>
               Situation Budgétaire (Écart)
            </h3>
            <div className="flex items-center gap-4 mb-2">
               {isDeficit ? <TrendingDown size={32} className="text-red-500" /> : <TrendingUp size={32} className="text-emerald-500" />}
               <div className={`text-4xl font-black font-mono ${isDeficit ? 'text-red-600' : 'text-emerald-600'}`}>
                  {variance > 0 ? '+' : ''}{variance.toLocaleString()} <span className="text-lg">DA</span>
               </div>
            </div>
            {isDeficit ? (
               <p className="text-xs font-bold text-red-500 flex items-center gap-2 mt-2"><AlertCircle size={14} /> Déficit budgétaire critique détecté.</p>
            ) : (
               <p className="text-xs font-bold text-emerald-600 flex items-center gap-2 mt-2"><Check size={14} /> Fonds suffisants pour clôturer l'année.</p>
            )}
         </div>
      </div>
    </div>
  );
}
