import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  FileCheck, 
  FileStack, 
  History, 
  Info, 
  Download, 
  Send, 
  Search,
  ArrowUpRight,
  AlertCircle,
  FileDown
} from 'lucide-react';
import { dasService } from '../services/dasDeclaration';
import { g50Service, G50Data } from '../services/g50Declaration';
import { generateDASPDF } from '../services/dasGenerator';
import { generateG50PDF } from '../services/g50Generator';
import { DeclarationCard } from '../components/DeclarationCard';
import { useTranslation } from 'react-i18next';
import { PAYROLL_REFERENCE_YEAR } from '../utils/constants.paie';
import { generateAvisVirement, type CompanySettings } from '../services/avisVirementGenerator';

/**
 * PAGE DES DÉCLARATIONS NATIONALES (Pilier 3)
 * Centralise les obligations DAS et G50 pour l'administration algérienne.
 */
const DeclarationsPage: React.FC = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'G50' | 'DAS'>('G50');
  const [g50History, setG50History] = useState<any[]>([]);
  const [g50Current, setG50Current] = useState<G50Data | null>(null);
  const [loading, setLoading] = useState(true);
   const [dasFolio, setDasFolio] = useState('901');
  const [dasRecords, setDasRecords] = useState<any[]>([]);
  const [dasMonthlyData, setDasMonthlyData] = useState<any[]>([]);
  const [dasError, setDasError] = useState<{status: number, message: string} | null>(null);
  const [companySettings, setCompanySettings] = useState<CompanySettings>({
    wilaya: 'NAAMA', organisme_nom: '', ordonnateur_adresse: '', rib_emetteur: '',
  });

  const API = 'http://localhost:3001/api';
  const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const history = await g50Service.getG50History();
        const current = await g50Service.calculateMonthlyG50(new Date().getMonth() + 1, PAYROLL_REFERENCE_YEAR);
        setG50History(history);
        setG50Current(current);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    const fetchCompanySettings = async () => {
      try {
        const { data } = await axios.get(`${API}/settings/company`, { headers: hdrs() });
        if (data) setCompanySettings(data);
      } catch {}
    };

     const fetchDAS = async () => {
      setDasError(null);
      setLoading(true);
      try {
        const records = await dasService.aggregateAnnualSalaries(PAYROLL_REFERENCE_YEAR, dasFolio);
        setDasRecords(records);
        
        // Récupération des données mensuelles pour le rapport PDF
        const { data: monthly } = await axios.get(`${API}/das/monthly-aggregation/${PAYROLL_REFERENCE_YEAR}`, { headers: hdrs() });
        setDasMonthlyData(monthly);
      } catch (err: any) { 
        console.error(err); 
        setDasError({ 
          status: err.status || 0, 
          message: err.message || 'Erreur lors de la récupération des données DAS' 
        });
        setDasRecords([]);
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
    fetchDAS();
    fetchCompanySettings();
  }, [dasFolio]);

  const handleGenerateIRGAvis = () => {
    if (!g50Current) return;
    const m = g50Current.mois;
    const y = g50Current.annee;
    generateAvisVirement('IRG', {
      type: 'IRG', month: m, year: y,
      montant: g50Current.totalIRG,
      beneficiaire_nom: 'Direction des Impôts de la Wilaya',
    }, companySettings);
  };

  const handleGenerateCNASAvis = () => {
    const totalBrut = dasRecords.reduce((acc, r) => acc + (r.salaireAnnuelBrut || 0), 0) / 12;
    const montantSalarial = totalBrut * 0.09;
    const montantPatronal = totalBrut * 0.25;
    const m = new Date().getMonth() + 1;
    generateAvisVirement('CNAS', {
      type: 'CNAS', month: m, year: PAYROLL_REFERENCE_YEAR,
      montant: montantSalarial + montantPatronal,
      montant_salarial: montantSalarial,
      montant_patronal: montantPatronal,
      beneficiaire_nom: 'Caisse Nationale des Assurances Sociales (CNAS)',
    }, companySettings);
  };

  const handleDownloadDAS = async () => {
    const xml = dasService.generateXML(dasRecords);
    dasService.downloadDAS(xml, `DAS_ALGERIE_${dasFolio}_${PAYROLL_REFERENCE_YEAR}.xml`);
  };

  return (
    <div className="p-8 space-y-10 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-primary-600 rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-primary-500/40">
              <FileCheck size={28} />
            </div>
            <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight uppercase">Déclarations</h1>
              <p className="text-[10px] font-black text-primary-600 uppercase tracking-[0.3em]">Conformité Fiscale & Sociale (DZ)</p>
            </div>
          </div>
        </div>

        <div className="flex p-1.5 bg-slate-100 rounded-[2rem] border border-slate-200 shadow-inner">
          <button 
            onClick={() => setActiveTab('G50')}
            className={`px-8 py-3 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'G50' ? 'bg-white text-slate-900 shadow-xl' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Formulaire G50
          </button>
          <button 
            onClick={() => setActiveTab('DAS')}
            className={`px-8 py-3 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'DAS' ? 'bg-white text-slate-900 shadow-xl' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Déclaration DAS
          </button>
        </div>
      </div>

      {activeTab === 'G50' ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-10">
          {/* Main G50 Action */}
          <div className="xl:col-span-2 space-y-10">
            <div className="bg-slate-900 rounded-[4rem] p-12 text-white relative overflow-hidden shadow-2xl shadow-slate-900/40 group">
              <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:scale-110 transition-transform duration-700">
                <FileStack size={200} />
              </div>
              <div className="relative z-10 space-y-8">
                <div className="flex items-center gap-3 text-primary-400">
                  <span className="w-2 h-2 bg-primary-400 rounded-full animate-pulse"></span>
                  <p className="text-[10px] font-black uppercase tracking-[0.4em]">Déclaration en cours — Mois {g50Current?.mois}/{g50Current?.annee}</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div>
                    <h2 className="text-4xl font-black tracking-tight mb-4 uppercase">Traitement G50</h2>
                    <p className="text-white/40 text-sm font-medium leading-relaxed max-w-sm">
                      Génération du formulaire mensuel consolidant l'IRG retenu sur les salaires du personnel titulaire et contractuel.
                    </p>
                  </div>
                  <div className="bg-white/5 backdrop-blur-xl rounded-[3rem] p-8 border border-white/10">
                    <p className="text-[10px] font-black text-primary-400 uppercase tracking-widest mb-2 text-center">Date Limite de Versement</p>
                    <div className="text-3xl font-black text-center font-mono">{g50Current?.dateLimite.split('-').reverse().join('/')}</div>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row items-center gap-6 pt-6">
                  <button 
                    onClick={async () => {
    if (!g50Current) {
      alert("Chargement ou calcul du G50 en cours... Si le problème persiste, vérifiez qu'une paie est calculée.");
      return;
    }
    const success = await generateG50PDF(g50Current, companySettings);
                      if (success) {
                        const history = await g50Service.getG50History();
                        setG50History(history);
                      }
                    }}
                    className="w-full md:w-auto px-10 py-5 bg-primary-500 rounded-3xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-primary-400 transition-all shadow-xl shadow-primary-500/20"
                  >
                    <Download size={18} strokeWidth={3} /> Générer G50 (PDF)
                  </button>
                  <button 
                    onClick={handleGenerateIRGAvis}
                    disabled={!g50Current || g50Current.totalIRG === 0}
                    className="w-full md:w-auto px-10 py-5 bg-amber-500 text-white rounded-3xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-amber-600 transition-all shadow-xl shadow-amber-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <FileDown size={18} strokeWidth={3} /> Avis de Virement IRG
                  </button>
                  <button className="w-full md:w-auto px-10 py-5 bg-white text-slate-900 rounded-3xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-slate-100 transition-all">
                    Visualiser Détails <ArrowUpRight size={18} />
                  </button>
                </div>
              </div>
            </div>

            {/* Detailed Table */}
            <div className="bg-white rounded-[4rem] border border-slate-100 shadow-xl overflow-hidden">
               <div className="p-10 border-b border-slate-50 flex items-center justify-between">
                  <h3 className="text-xl font-black text-slate-900 uppercase">Récapitulatif des Sommes</h3>
                  <div className="flex gap-4">
                     <div className="px-6 py-3 bg-slate-50 rounded-2xl flex flex-col items-center">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">TAP (Abolie)</span>
                        <span className="text-sm font-black text-slate-300">0.00 DA</span>
                     </div>
                     <div className="px-6 py-3 bg-primary-50 rounded-2xl flex flex-col items-center">
                        <span className="text-[9px] font-black text-primary-600 uppercase tracking-widest">IRG Mensuel</span>
                        <span className="text-sm font-black text-primary-700">{g50Current?.totalIRG.toLocaleString()} DA</span>
                     </div>
                  </div>
               </div>
               <div className="p-10 text-slate-500 text-sm font-medium italic border-l-4 border-amber-500 bg-amber-50/30">
                  <div className="flex gap-4">
                     <Info className="text-amber-500" size={24} />
                     <p>Rappel : La déclaration G50 doit être déposée et payée auprès de la recette des impôts avant le 20 du mois qui suit le mois du versement des salaires.</p>
                  </div>
               </div>
            </div>
          </div>

          {/* Sidebar History */}
          <div className="space-y-8">
            <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 flex items-center gap-3">
               <History size={16} /> Historique G50
            </h3>
            <div className="space-y-6">
              {g50History.map(h => (
                <DeclarationCard 
                  key={h.id}
                  title={`G50 Mensuel`}
                  type="G50"
                  month={new Date(0, h.mois - 1).toLocaleString('fr', { month: 'long' })}
                  year={h.annee}
                  amount={h.montant.toLocaleString()}
                  status={h.statut}
                  onDownload={() => alert('Téléchargement...')}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
           {/* DAS Content */}
           <div className="bg-white rounded-[4rem] p-12 border border-slate-100 shadow-xl space-y-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-[2rem] flex items-center justify-center shadow-inner">
                      <FileCheck size={32} />
                  </div>
                  <div>
                      <h2 className="text-3xl font-black text-slate-900 uppercase">DAS Annuelle</h2>
                      <p className="text-slate-400 font-bold text-xs tracking-widest uppercase mt-1">Exercice Fiscal {PAYROLL_REFERENCE_YEAR}</p>
                  </div>
                </div>
                <select 
                  value={dasFolio} 
                  onChange={e => setDasFolio(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 font-black text-sm outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all"
                >
                  <option value="901">Folio 901 (Permanent)</option>
                  <option value="902">Folio 902 (Contractuel TP)</option>
                  <option value="904">Folio 904 (Contractuel Temp)</option>
                </select>
              </div>
              
              <p className="text-slate-500 font-medium leading-relaxed">
                 La Déclaration Annuelle des Salaires (DAS) récapitule les rémunérations versées 
                 durant toute l'année pour le **Folio {dasFolio}**. Elle est obligatoire pour la CNAS au plus tard le 31 Janvier.
              </p>

              {dasError && (
                <div className="bg-red-50 border border-red-200 rounded-[2rem] p-8 flex items-center gap-6 animate-in slide-in-from-top-4">
                  <div className="w-16 h-16 bg-red-600 text-white rounded-full flex items-center justify-center font-black text-xl shadow-lg shadow-red-200">
                    !
                  </div>
                  <div>
                    <h3 className="text-red-900 font-black uppercase text-[10px] tracking-widest">Erreur API DAS ({dasError.status})</h3>
                    <p className="text-red-600 font-bold text-sm mt-1">{dasError.message}</p>
                  </div>
                </div>
              )}

               <div className="grid grid-cols-2 md:grid-cols-3 gap-6 py-6 border-y border-slate-50">
                  <div>
                     <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest block mb-1">Employés à déclarer</span>
                     <span className="text-2xl font-black text-slate-900">{dasRecords.length}</span>
                  </div>
                  <div>
                     <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest block mb-1">Masse Brut Annuelle</span>
                     <span className="text-2xl font-black text-slate-900 font-mono">
                       {(dasRecords.reduce((acc, r) => acc + r.salaireAnnuelBrut, 0) / 1000000).toFixed(2)}M <span className="text-xs">DA</span>
                     </span>
                  </div>
                  {dasRecords.filter(r => !r.nif).length > 0 && (
                    <div className="bg-orange-50 p-4 rounded-2xl border border-orange-100 animate-pulse">
                       <span className="text-[9px] font-black text-orange-400 uppercase tracking-widest block mb-1 flex items-center gap-1">
                         <AlertCircle size={10} /> {dasRecords.filter(r => !r.nif).length} Agents sans NIF
                       </span>
                       <span className="text-xs font-bold text-orange-600 italic">Compléter avant export</span>
                    </div>
                  )}
               </div>

              <div className="overflow-x-auto max-h-80 custom-scrollbar border border-slate-50 rounded-3xl">
                <table className="w-full text-left">
                  <thead className="sticky top-0 bg-white shadow-sm">
                    <tr className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                      <th className="px-6 py-4">Matricule</th>
                      <th className="px-6 py-4">Nom & Prénom</th>
                      <th className="px-6 py-4 text-right">Brut Annuel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {dasRecords.map(r => (
                      <tr key={r.matricule} className="text-xs hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-3 font-mono font-bold text-emerald-600 flex items-center gap-2">
                          {r.matricule}
                          {!r.nif && <span title="NIF Manquant"><AlertCircle size={12} className="text-orange-500" /></span>}
                        </td>
                        <td className="px-6 py-3 font-black text-slate-700">{r.nomPrenom}</td>
                        <td className="px-6 py-3 text-right font-bold text-slate-900">{r.salaireAnnuelBrut.toLocaleString()} <span className="text-[8px] text-slate-300">DA</span></td>
                      </tr>
                    ))}
                    {dasRecords.length === 0 && !loading && !dasError && (
                      <tr>
                        <td colSpan={3} className="py-20 text-center font-bold text-slate-300 italic">Aucune donnée trouvée pour ce folio</td>
                      </tr>
                    )}
                    {loading && (
                      <tr>
                        <td colSpan={3} className="py-20 text-center">
                          <div className="inline-block w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                          <p className="text-[10px] font-black text-primary-500 uppercase tracking-widest mt-4">Chargement des données DAS...</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                 <button 
                  onClick={handleDownloadDAS}
                  disabled={dasRecords.length === 0}
                  className={`flex-1 py-5 bg-emerald-600 text-white rounded-3xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-600/20 ${dasRecords.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                 >
                    <Download size={18} strokeWidth={3} /> XML
                 </button>
                 <button 
                  onClick={() => generateDASPDF(PAYROLL_REFERENCE_YEAR, dasMonthlyData, companySettings)}
                  disabled={dasMonthlyData.length === 0}
                  className={`flex-1 py-5 bg-emerald-900 text-white rounded-3xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-black transition-all shadow-xl shadow-slate-900/20 ${dasMonthlyData.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                 >
                    <FileDown size={18} strokeWidth={3} /> DAS (PDF)
                 </button>
                 <button 
                  onClick={handleGenerateCNASAvis}
                  disabled={dasRecords.length === 0}
                  className={`flex-1 py-5 bg-blue-600 text-white rounded-3xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/20 ${dasRecords.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                 >
                    <FileDown size={18} strokeWidth={3} /> Avis CNAS
                 </button>
                 <button className="flex-1 py-5 bg-slate-100 text-slate-600 rounded-3xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-slate-200 transition-all">
                    Visualiser Tableau Complet
                 </button>
              </div>
           </div>

           <div className="bg-slate-50 rounded-[4rem] p-12 border border-slate-200 border-dashed flex flex-col items-center justify-center text-center space-y-6">
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-xl">
                 <Search size={32} className="text-slate-300" />
              </div>
              <div>
                 <h4 className="text-xl font-black text-slate-400 uppercase tracking-tight">Audit de Conformité DAS</h4>
                 <p className="text-slate-400 text-sm font-medium mt-2 max-w-xs">
                    Vérifiez que tous les numéros de sécurité sociale (SS) et NIF sont valides avant l'exportation.
                 </p>
              </div>
              <button className="px-8 py-3 bg-white text-slate-400 border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:text-slate-600 hover:border-slate-300 transition-all shadow-sm">
                 Lancer la vérification
              </button>
           </div>
        </div>
      )}
    </div>
  );
};

export default DeclarationsPage;
