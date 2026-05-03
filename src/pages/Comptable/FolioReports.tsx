import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Download, FileText, Calendar, Filter, Users, Building, AlertTriangle, FileArchive } from 'lucide-react';
import { generatePayrollStatePDF } from '../../utils/pdfExports';
import { useTranslation } from 'react-i18next';
import { PAYROLL_REFERENCE_YEAR } from '../../utils/constants.paie';
import { generateGlobalAvisZIP, type CompanySettings, type AvisVirementData } from '../../services/avisVirementGenerator';

export default function FolioReports() {
  const { t } = useTranslation();
  const fmtCompta = (n: number) => n < 0 ? `(${Math.abs(n).toLocaleString('fr-DZ', { minimumFractionDigits: 2 })})` : n.toLocaleString('fr-DZ', { minimumFractionDigits: 2 });
  const [data, setData] = useState({ agents: [], totaux_folio: [], absences_speciales: [] });
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(1);
  const [selectedYear, setSelectedYear] = useState(PAYROLL_REFERENCE_YEAR);
  const [activeTab, setActiveTab] = useState('AGENTS');
  const [selectedFolio, setSelectedFolio] = useState('ALL');
  const [companySettings, setCompanySettings] = useState<CompanySettings>({
    wilaya: 'NAAMA', organisme_nom: '', ordonnateur_adresse: '', rib_emetteur: '',
  });

  const API = 'http://localhost:3001/api';
  const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

  useEffect(() => {
    fetchData();
    fetchCompanySettings();
  }, [selectedMonth, selectedYear]);

  const fetchCompanySettings = async () => {
    try {
      const { data } = await axios.get(`${API}/settings/company`, { headers: hdrs() });
      if (data) setCompanySettings(data);
    } catch {}
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/reports/folios', {
        params: { month: selectedMonth, year: selectedYear },
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setData(response.data);
    } catch (error) {
      console.error('Erreur chargement folios:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    const filteredAgents = data.agents.filter((a: any) => selectedFolio === 'ALL' || a.folio === selectedFolio);
    if (filteredAgents.length === 0) {
      alert(t('comptable.folios.no_data_export'));
      return;
    }
    generatePayrollStatePDF(filteredAgents, selectedMonth, selectedYear, selectedFolio);
  };

  const [isSending, setIsSending] = useState(false);
  const sendToTreasury = async (type: string, montant: number, count: number) => {
    if (!window.confirm(`Voulez-vous clôturer et envoyer le rapport ${type} à la Trésorerie ?\nMontant: ${fmtCompta(montant)} DA`)) return;
    setIsSending(true);
    try {
      await axios.post('/api/tresorerie/rapports', {
        mois: selectedMonth,
        annee: selectedYear,
        type_rapport: type,
        montant_total: montant,
        nombre_agents: count
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      alert('Rapport transmis à la trésorerie avec succès.');
    } catch (error: any) {
      alert(error.response?.data?.error || "Erreur de transmission");
    } finally {
      setIsSending(false);
    }
  };

  const handleExportGlobalZIP = async () => {
    if (data.totaux_folio.length === 0) return;

    const totalNetCCP = data.agents
      .filter((a: any) => (a.payment_method || '').toUpperCase() === 'CCP')
      .reduce((s, a: any) => s + (a.net_salary || 0), 0);
    
    const totalNetBanque = data.agents
      .filter((a: any) => (a.payment_method || '').toUpperCase() !== 'CCP')
      .reduce((s, a: any) => s + (a.net_salary || 0), 0);

    const ss_total = (data.totaux_folio as any[]).reduce((s, f) => s + (f.ss_total || 0), 0);
    const charges_patronales = (data.totaux_folio as any[]).reduce((s, f) => s + (f.charges_patronales_25pct || 0), 0);
    const irg_total = (data.totaux_folio as any[]).reduce((s, f) => s + (f.irg_total || 0), 0);

    const avisList: Array<{ type: any; data: AvisVirementData }> = [
      {
        type: 'SALAIRE_CCP',
        data: {
          type: 'SALAIRE_CCP', month: selectedMonth, year: selectedYear,
          montant: totalNetCCP, 
          nombre_agents: data.agents.filter((a: any) => (a.payment_method || '').toUpperCase() === 'CCP').length
        }
      },
      {
        type: 'SALAIRE_BANQUE',
        data: {
          type: 'SALAIRE_BANQUE', month: selectedMonth, year: selectedYear,
          montant: totalNetBanque,
          nombre_agents: data.agents.filter((a: any) => (a.payment_method || '').toUpperCase() !== 'CCP').length
        }
      },
      {
        type: 'CNAS',
        data: {
          type: 'CNAS', month: selectedMonth, year: selectedYear,
          montant: ss_total + charges_patronales,
          montant_salarial: ss_total,
          montant_patronal: charges_patronales
        }
      },
      {
        type: 'IRG',
        data: {
          type: 'IRG', month: selectedMonth, year: selectedYear,
          montant: irg_total
        }
      }
    ];

    await generateGlobalAvisZIP(avisList, companySettings);
  };

  return (
    <div className="space-y-6 font-['DM_Sans'] pb-10" dir="ltr">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-[#e2ede9] shadow-sm">
        <div>
          <h1 className="text-2xl font-bold font-['Playfair_Display'] text-[#0a5c45] flex items-center gap-2">
            <Building size={24} className="text-[#c8973a]" />
            {t('comptable.folios.title')}
          </h1>
          <p className="text-gray-500 text-sm mt-1">{t('comptable.folios.subtitle')}</p>
        </div>
        
        <div className="flex gap-3">
          <select 
            className="border border-[#e2ede9] rounded-lg px-4 py-2 text-sm bg-gray-50 text-gray-800 font-medium focus:ring-2 focus:ring-[#0a5c45] outline-none"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
          >
            {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => (
              <option key={m} value={m}>{new Date(2000, m - 1).toLocaleString('fr-FR', { month: 'long' }).toUpperCase()}</option>
            ))}
          </select>
          <select 
            className="border border-[#e2ede9] rounded-lg px-4 py-2 text-sm bg-gray-50 text-gray-800 font-medium focus:ring-2 focus:ring-[#0a5c45] outline-none"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
          >
            {[PAYROLL_REFERENCE_YEAR - 2, PAYROLL_REFERENCE_YEAR - 1, PAYROLL_REFERENCE_YEAR, PAYROLL_REFERENCE_YEAR + 1].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button 
            onClick={handleExport}
            className="bg-[#0a5c45] hover:bg-[#0e7a5c] transition-colors text-white px-5 py-2 rounded-lg font-bold text-sm shadow-md flex items-center gap-2"
          >
             <Download size={16} /> {t('common.export')}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-gray-100 rounded-xl w-fit border border-[#e2ede9]">
        {[
          { id: 'AGENTS', label: t('comptable.folios.tabs.agents'), icon: Users },
          { id: 'TOTAUX_FOLIO', label: t('comptable.folios.tabs.totaux'), icon: FileText },
          { id: 'ABSENCES_SPECIALES', label: t('comptable.folios.tabs.absences'), icon: AlertTriangle }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${
              activeTab === tab.id 
              ? 'bg-white text-[#0a5c45] shadow-sm border border-gray-200' 
              : 'text-gray-500 hover:text-gray-800'
            }`}
          >
             <tab.icon size={16} />
             {tab.label}
          </button>
        ))}
      </div>
      
      {/* Folio Filter Selector (Sub-tabs) */}
      {activeTab === 'AGENTS' && !loading && data.totaux_folio.length > 0 && (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-widest mr-2">{t('comptable.folios.filter_by')}:</span>
          <button
            onClick={() => setSelectedFolio('ALL')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all border ${
              selectedFolio === 'ALL' 
              ? 'bg-[#0a5c45] text-white border-[#0a5c45]' 
              : 'bg-white text-gray-500 border-gray-200 hover:border-[#0a5c45] hover:text-[#0a5c45]'
            }`}
          >
            {t('comptable.folios.complete_list')}
          </button>
          {(data.totaux_folio as any[]).map(f => (
            <button
              key={f.folio}
              onClick={() => setSelectedFolio(f.folio)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all border ${
                selectedFolio === f.folio
                ? 'bg-[#c8973a] text-white border-[#c8973a]' 
                : 'bg-white text-gray-500 border-gray-200 hover:border-[#c8973a] hover:text-[#c8973a]'
              }`}
            >
              {t('comptable.folios.bab')} {f.folio}
            </button>
          ))}
        </div>
      )}

      {/* Main Content */}
      <div className="bg-white border border-[#e2ede9] rounded-2xl overflow-hidden shadow-sm">
        
        {loading ? (
          <div className="p-10 flex flex-col items-center justify-center text-[#c8973a] animate-pulse">
            <div className="w-8 h-8 rounded-full border-4 border-[#c8973a] border-t-transparent animate-spin mb-4"></div>
            <p className="font-bold text-sm uppercase tracking-wider">{t('common.loading')}</p>
          </div>
        ) : (
          <>
            {/* AGENTS TAB */}
            {activeTab === 'AGENTS' && (
              <div className="w-full overflow-x-auto">
                <table className="w-full text-left text-[11px] whitespace-nowrap">
                  <thead className="bg-[#0a5c45] text-white font-['Playfair_Display']">
                    <tr>
                      <th className="px-4 py-3 font-bold border-b border-white/20">N°</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20">{t('rh.employees.table.agent')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20">{t('rh.employees.table.post')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-center">{t('rh.employees.table.category')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-center">{t('comptable.folios.col.indice')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20">{t('comptable.folios.col.family_status')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-center">{t('comptable.folios.col.exp_years')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-right bg-white/5">{t('comptable.folios.col.base_salary')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-right bg-white/5">IEP</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-right bg-white/5">{t('comptable.folios.col.rendement')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-center">{t('comptable.folios.col.days_worked')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-center text-amber-200">{t('comptable.folios.col.abs_m1')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-center text-amber-200">{t('comptable.folios.col.abs_m2')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-center text-amber-200">{t('comptable.folios.col.abs_m3')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-right bg-white/10">{t('comptable.folios.col.gross')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-right text-red-100">{t('comptable.folios.col.ss')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-right">{t('comptable.folios.col.taxable')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-right text-red-100">IRG</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-right text-[#c8973a] text-xs">{t('comptable.folios.col.net')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20">{t('comptable.folios.col.account')}</th>
                      <th className="px-4 py-3 font-bold border-b border-white/20 text-center">{t('rh.employees.table.folio')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2ede9]">
                    {data.agents.length === 0 ? (
                      <tr>
                        <td colSpan={21} className="p-8 text-center text-gray-400 font-medium">{t('comptable.folios.no_agents')}</td>
                      </tr>
                    ) : (
                      (() => {
                        const filteredBatch = (data.agents as any[]).filter(a => selectedFolio === 'ALL' || a.folio === selectedFolio);
                        const foliosInBatch = Array.from(new Set(filteredBatch.map(a => a.folio))).sort();
                        
                        return foliosInBatch.map(f => (
                          <React.Fragment key={f}>
                            {/* Folio Separator Header */}
                            {selectedFolio === 'ALL' && (
                              <tr className="bg-[#f0f4f2] text-[#0a5c45] font-bold">
                                <td colSpan={21} className="px-4 py-2 uppercase tracking-widest text-[9px]">
                                   {t('comptable.folios.budget_chapter')} : {t('comptable.folios.bab')} {f} ({(data.agents as any[]).filter(a => a.folio === f).length} {t('comptable.folios.agents_count')})
                                </td>
                              </tr>
                            )}
                            {filteredBatch.filter(a => a.folio === f).map((agent, i) => (
                              <tr key={`${f}-${i}`} className="hover:bg-[#f8f6f1] transition-colors">
                                <td className="px-4 py-2.5 font-bold text-gray-500">{agent.id_ordre}</td>
                                <td className="px-4 py-2.5 font-bold text-[#0a5c45]">{agent.nom_prenom}</td>
                                <td className="px-4 py-2.5 text-gray-600 font-medium">{agent.poste || '---'}</td>
                                <td className="px-4 py-2.5 text-center font-bold">{agent.categorie}</td>
                                <td className="px-4 py-2.5 text-center bg-gray-50">{agent.indice}</td>
                                <td className="px-4 py-2.5 text-gray-600 truncate max-w-[100px]">{agent.situation_familiale}</td>
                                <td className="px-4 py-2.5 text-center font-bold text-gray-500">{agent.annees_experience}</td>
                                
                                <td className="px-4 py-2.5 text-right font-medium">{fmtCompta(agent.salaire_base)}</td>
                                <td className="px-4 py-2.5 text-right font-medium">{fmtCompta(agent.indemnite_experience)}</td>
                                <td className="px-4 py-2.5 text-right font-medium">{fmtCompta(agent.indemnite_rendement)}</td>
                                
                                <td className="px-4 py-2.5 text-center font-bold bg-gray-50">{agent.jours_travailles}</td>
                                <td className="px-4 py-2.5 text-center font-medium text-amber-600">{agent.absences_oct}</td>
                                <td className="px-4 py-2.5 text-center font-medium text-amber-600">{agent.absences_nov}</td>
                                <td className="px-4 py-2.5 text-center font-medium text-amber-600">{agent.absences_dec}</td>
                                
                                <td className="px-4 py-2.5 text-right font-bold bg-[#f8f6f1]">{fmtCompta(agent.brut)}</td>
                                <td className="px-4 py-2.5 text-right font-medium text-red-500 border-l border-[#e2ede9]">{fmtCompta(-agent.ss_9pct)}</td>
                                <td className="px-4 py-2.5 text-right font-medium">{fmtCompta(agent.imposable)}</td>
                                <td className="px-4 py-2.5 text-right font-medium text-red-500 border-r border-[#e2ede9]">{fmtCompta(-agent.irg)}</td>
                                
                                <td className="px-4 py-2.5 text-right font-bold text-sm text-[#0a5c45] tracking-tight bg-green-50/30">{fmtCompta(agent.net_a_payer)}</td>
                                <td className="px-4 py-2.5 text-gray-600 tracking-wider text-[10px]">{agent.num_compte || '---'}</td>
                                <td className="px-4 py-2.5 text-center font-bold bg-white/50 border-l border-[#e2ede9] text-[#c8973a]">{agent.folio}</td>
                              </tr>
                            ))}
                          </React.Fragment>
                        ))
                      })()
                    )}
                  </tbody>
                  {/* Summary Footer for Filtered View */}
                  <tfoot className="bg-gray-50 border-t-2 border-[#0a5c45] font-bold">
                    <tr>
                      <td colSpan={7} className="px-4 py-3 text-[#0a5c45]">
                        {t('comptable.folios.subtotal')} {selectedFolio === 'ALL' ? t('comptable.folios.general') : `${t('comptable.folios.bab')} ${selectedFolio}`} ({
                          (data.agents as any[]).filter(a => selectedFolio === 'ALL' || a.folio === selectedFolio).length
                        } {t('comptable.folios.agents_count')})
                      </td>
                      <td className="px-4 py-3 text-right">{fmtCompta((data.agents as any[]).filter(a => selectedFolio === 'ALL' || a.folio === selectedFolio).reduce((s, a) => s + a.salaire_base, 0))}</td>
                      <td colSpan={2}></td>
                      <td colSpan={4}></td>
                      <td className="px-4 py-3 text-right text-[#0a5c45]">{fmtCompta((data.agents as any[]).filter(a => selectedFolio === 'ALL' || a.folio === selectedFolio).reduce((s, a) => s + a.brut, 0))}</td>
                      <td className="px-4 py-3 text-right text-red-600">{fmtCompta(-(data.agents as any[]).filter(a => selectedFolio === 'ALL' || a.folio === selectedFolio).reduce((s, a) => s + a.ss_9pct, 0))}</td>
                      <td className="px-4 py-3 text-right">{fmtCompta((data.agents as any[]).filter(a => selectedFolio === 'ALL' || a.folio === selectedFolio).reduce((s, a) => s + a.imposable, 0))}</td>
                      <td className="px-4 py-3 text-right text-red-600">{fmtCompta(-(data.agents as any[]).filter(a => selectedFolio === 'ALL' || a.folio === selectedFolio).reduce((s, a) => s + a.irg, 0))}</td>
                      <td className="px-4 py-3 text-right text-[#c8973a] bg-amber-50">{fmtCompta((data.agents as any[]).filter(a => selectedFolio === 'ALL' || a.folio === selectedFolio).reduce((s, a) => s + a.net_a_payer, 0))}</td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {/* TOTAUX FOLIO TAB */}
            {activeTab === 'TOTAUX_FOLIO' && (
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  {(data.totaux_folio as any[]).map((folio, i) => (
                    <div key={i} className="border border-[#e2ede9] rounded-xl p-5 shadow-sm bg-gradient-to-br from-white to-[#f8f6f1]">
                       <div className="flex justify-between items-center mb-4">
                         <div className="w-10 h-10 bg-[#0a5c45] text-white rounded-lg flex items-center justify-center font-bold font-['Playfair_Display']">
                           {folio.folio}
                         </div>
                         <span className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">{t('comptable.folios.budget_chapter')}</span>
                       </div>
                       <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-gray-500 text-xs">{t('comptable.folios.totaux.gross_mass')}</span>
                            <span className="font-bold">{fmtCompta(folio.brut_total)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500 text-xs">{t('comptable.folios.totaux.ss_contrib')}</span>
                            <span className="font-bold text-red-500">{fmtCompta(-folio.ss_total)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500 text-xs">{t('comptable.folios.totaux.irg_deduction')}</span>
                            <span className="font-bold text-red-500">{fmtCompta(-folio.irg_total)}</span>
                          </div>
                          <div className="pt-2 border-t border-[#e2ede9] flex justify-between">
                            <span className="text-[#0a5c45] font-bold text-sm">{t('comptable.folios.totaux.net_to_mandate')}</span>
                            <span className="font-bold text-sm text-[#0a5c45]">{fmtCompta(folio.net_total)}</span>
                          </div>
                          <div className="pt-2 border-t border-[#e2ede9] flex justify-between mt-2">
                            <span className="text-gray-500 text-xs font-semibold">{t('comptable.folios.totaux.employer_charges')}</span>
                            <span className="font-bold text-xs text-amber-600">{fmtCompta(folio.charges_patronales_25pct)}</span>
                          </div>
                       </div>
                    </div>
                  ))}
                  {data.totaux_folio.length === 0 && (
                     <div className="col-span-full py-10 text-center text-gray-500">{t('comptable.folios.no_data_period')}</div>
                  )}
                </div>

                {/* Actions Trésorerie */}
                {data.totaux_folio.length > 0 && (
                  <div className="mt-8 pt-8 border-t border-[#e2ede9]">
                    <h3 className="text-lg font-bold text-[#0a5c45] mb-4">Transmission à la Trésorerie</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                      {/* PAIE Principale */}
                      <div className="bg-[#f8f6f1] p-4 rounded-xl border border-gray-200">
                        <p className="text-xs font-bold text-gray-500 uppercase">Masse Salariale Nette</p>
                        <p className="font-black text-lg mb-3">
                          {fmtCompta((data.totaux_folio as any[]).reduce((s, f) => s + f.net_total, 0))} DA
                        </p>
                        <button 
                          disabled={isSending}
                          onClick={() => sendToTreasury('PAIE', (data.totaux_folio as any[]).reduce((s, f) => s + f.net_total, 0), data.agents.length)}
                          className="w-full bg-[#0a5c45] text-white text-xs font-bold py-2 rounded-lg hover:bg-[#0e7a5c] transition-colors">
                          Clôturer & Envoyer (PAIE)
                        </button>
                      </div>
                      
                      {/* CNAS */}
                      <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                        <p className="text-xs font-bold text-red-600 uppercase">Déclaration CNAS</p>
                        <p className="font-black text-lg mb-3 text-red-700">
                          {fmtCompta((data.totaux_folio as any[]).reduce((s, f) => s + f.ss_total + f.charges_patronales_25pct, 0))} DA
                        </p>
                        <button 
                          disabled={isSending}
                          onClick={() => sendToTreasury('CNAS', (data.totaux_folio as any[]).reduce((s, f) => s + f.ss_total + f.charges_patronales_25pct, 0), data.agents.length)}
                          className="w-full bg-red-600 text-white text-xs font-bold py-2 rounded-lg hover:bg-red-700 transition-colors">
                          Transmettre CNAS
                        </button>
                      </div>

                      {/* IRG */}
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                        <p className="text-xs font-bold text-slate-600 uppercase">Déclaration IRG</p>
                        <p className="font-black text-lg mb-3 text-slate-700">
                          {fmtCompta((data.totaux_folio as any[]).reduce((s, f) => s + f.irg_total, 0))} DA
                        </p>
                        <button 
                          disabled={isSending}
                          onClick={() => sendToTreasury('IRG', (data.totaux_folio as any[]).reduce((s, f) => s + f.irg_total, 0), data.agents.length)}
                          className="w-full bg-slate-700 text-white text-xs font-bold py-2 rounded-lg hover:bg-slate-800 transition-colors">
                          Transmettre IRG
                        </button>
                      </div>

                      {/* ZIP ARCHIVE */}
                      <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex flex-col justify-between">
                        <div>
                          <p className="text-xs font-bold text-emerald-600 uppercase">Export Global (ZIP)</p>
                          <p className="text-[10px] text-emerald-500 font-medium leading-tight mt-1">
                            Générer 4 fichiers PDF distincts regroupés en archive ZIP.
                          </p>
                        </div>
                        <button 
                          onClick={handleExportGlobalZIP}
                          className="w-full bg-emerald-600 text-white text-xs font-bold py-2 rounded-lg hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 mt-3 flex items-center justify-center gap-2">
                          <FileArchive size={14} /> Télécharger ZIP
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ABSENCES SPECIALES TAB */}
            {activeTab === 'ABSENCES_SPECIALES' && (
              <div className="p-6">
                <table className="w-full text-left text-sm whitespace-nowrap border border-[#e2ede9] rounded-xl overflow-hidden">
                  <thead className="bg-[#f8f6f1] text-gray-600 font-['Playfair_Display']">
                    <tr>
                      <th className="px-6 py-3 font-bold border-b border-[#e2ede9]">{t('rh.absences.table.agent')}</th>
                      <th className="px-6 py-3 font-bold border-b border-[#e2ede9] text-center">{t('comptable.folios.absences.duration')}</th>
                      <th className="px-6 py-3 font-bold border-b border-[#e2ede9] text-right">{t('comptable.folios.absences.start_date')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2ede9]">
                    {data.absences_speciales.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-6 py-8 text-center text-gray-500">{t('comptable.folios.absences.none')}</td>
                      </tr>
                    ) : (data.absences_speciales as any[]).map((abs, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-bold text-[#0a5c45] flex items-center gap-3">
                           <div className="w-8 h-8 rounded-full bg-red-50 text-red-500 flex items-center justify-center">
                             <AlertTriangle size={14} />
                           </div>
                           {abs.nom}
                        </td>
                        <td className="px-6 py-4 text-center">
                           <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full font-bold text-xs border border-red-200">
                             {abs.jours_absence} {abs.jours_absence > 1 ? t('common.days') : t('common.day')}
                           </span>
                        </td>
                        <td className="px-6 py-4 text-right font-medium text-gray-600">
                           {new Date(abs.date_debut).toLocaleDateString('fr-FR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

          </>
        )}
      </div>
    </div>
  );
}
