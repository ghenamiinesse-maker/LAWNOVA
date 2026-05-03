import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { 
  FileText, Download, ShieldCheck, Calculator, Landmark, 
  ExternalLink, RefreshCw, AlertCircle, FileCheck, TrendingUp
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PAYROLL_REFERENCE_YEAR } from '../../utils/constants.paie';
import { useNavigate } from 'react-router-dom';
import { useNotification } from '../../context/NotificationContext';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

export default function Reports() {
  const { notify } = useNotification();
  const navigate = useNavigate();
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(PAYROLL_REFERENCE_YEAR);
  const [activeFolio, setActiveFolio] = useState('901');
  const [reports, setReports] = useState<any[]>([]);
  const [syncedDocs, setSyncedDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [{ data: payrollData }, { data: syncedData }] = await Promise.all([
        axios.get(`${API}/payroll/reports?month=${month}&year=${year}&folio=${activeFolio}`, { headers: hdrs() }),
        axios.get(`${API}/accounting/synced-docs?month=${month}&year=${year}`, { headers: hdrs() })
      ]);
      setReports(payrollData || []);
      setSyncedDocs(syncedData || []);
    } catch (e) {
      setReports([]);
      setSyncedDocs([]);
      notify("Erreur lors de la récupération des données", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [month, year, activeFolio]);

  const grandTotalSynced = useMemo(() => {
    return syncedDocs.reduce((sum, doc) => sum + (doc.amount || 0), 0);
  }, [syncedDocs]);

  const handleRedirect = (link: string | null, type: string) => {
    if (link) {
      navigate(link);
    } else {
      // Fallback si le lien n'est pas en base
      if (type === 'PAYROLL') navigate('/comptable-paie');
      else if (type === 'DAS') navigate('/declarations?tab=das');
      else if (type === 'G50') navigate('/declarations?tab=g50');
    }
  };

  const generatePDF = (type: 'bank' | 'cnas' | 'irg') => {
    const doc = new jsPDF() as any;
    const period = `${new Date(0, month - 1).toLocaleString('fr', { month: 'long' })} ${year}`;
    const folioLabel = activeFolio;
    
    doc.setFontSize(10);
    doc.text('République Algérienne Démocratique et Populaire', 105, 10, { align: 'center' });
    doc.text(`APC d'Aïn Sefra - Folio ${folioLabel}`, 105, 15, { align: 'center' });
    
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    let title = '';
    
    const headers: string[][] = [];
    const body: any[][] = [];
    
    if (type === 'bank') {
      title = `VIREMENT CCP/BANQUE - ${period}`;
      headers.push(['Matricule', 'Nom et Prénom', 'CCP / BANQUE', 'Net à Payer']);
      reports.forEach(r => body.push([r.matricule, `${r.first_name} ${r.last_name}`, r.iban_ccp || r.rib || 'N/A', r.net_salary.toLocaleString()]));
    } else if (type === 'cnas') {
      title = `DÉCLARATION CNAS (Assiette) - ${period}`;
      headers.push(['Matricule', 'Nom et Prénom', 'Salaire Brut', 'Salariale (9%)', 'Patronale (25%)']);
      reports.forEach(r => body.push([r.matricule, `${r.first_name} ${r.last_name}`, r.gross_salary.toLocaleString(), r.cnas.toLocaleString(), (r.cnas_patronal || 0).toLocaleString()]));
    } else {
      title = `RELEVÉ IRG - ${period}`;
      headers.push(['Matricule', 'Nom et Prénom', 'Base Imposable', 'Retenue IRG']);
      reports.forEach(r => body.push([r.matricule, `${r.first_name} ${r.last_name}`, r.taxable.toLocaleString(), r.irg.toLocaleString()]));
    }
    
    doc.text(title, 105, 28, { align: 'center' });
    
    autoTable(doc, {
      startY: 40,
      head: headers,
      body: body,
      theme: 'grid',
      headStyles: { fillColor: [10, 92, 69] },
      styles: { fontSize: 9 }
    });
    
    doc.save(`${title}_${folioLabel}.pdf`);
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 font-['DM_Sans'] text-left pb-24">
      
      {/* Header Premium */}
      <div className="bg-[#0a5c45] rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-8">
         <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full translate-x-1/4 -translate-y-1/4 blur-3xl pointer-events-none"></div>
         <div className="relative z-10">
            <h1 className="text-4xl font-black font-['Playfair_Display'] tracking-tight">États Comptables</h1>
            <p className="mt-2 text-emerald-100/80 font-bold text-lg">Centralisation et synchronisation des documents certifiés pour la période {month}/{year}</p>
            <div className="flex gap-3 mt-6">
              <span className="px-4 py-1.5 bg-white/10 rounded-full text-[10px] uppercase font-black tracking-[0.2em] border border-white/20">Archivage Légal</span>
              <span className="px-4 py-1.5 bg-[#c8973a] rounded-full text-[10px] uppercase font-black tracking-[0.2em] shadow-lg">Certifié ERP-DZ</span>
            </div>
         </div>
         <div className="relative z-10 bg-white/10 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white/20 flex gap-12">
            <div className="text-center">
               <p className="text-[10px] text-emerald-200 uppercase font-black mb-1">Total Engagé</p>
               <p className="text-3xl font-black font-mono">{(grandTotalSynced/1000000).toFixed(2)}M <span className="text-sm">DZD</span></p>
            </div>
            <div className="w-px bg-white/20"></div>
            <div className="text-center">
               <p className="text-[10px] text-emerald-200 uppercase font-black mb-1">Documents</p>
               <p className="text-3xl font-black font-mono">{syncedDocs.length}</p>
            </div>
         </div>
      </div>

      {/* Control Bar */}
      <div className="bg-white p-4 rounded-[2.5rem] shadow-xl border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="flex bg-slate-100 p-1.5 rounded-2xl">
            {['901', '902', '912TC', '912TP', 'ILU'].map(f => (
              <button 
                key={f}
                onClick={() => setActiveFolio(f)}
                className={`px-6 py-2.5 rounded-xl font-black text-xs transition-all ${activeFolio === f ? 'bg-white text-[#0a5c45] shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select value={month} onChange={e => setMonth(parseInt(e.target.value))} className="bg-slate-50 px-6 py-3.5 rounded-2xl font-black text-sm text-slate-700 outline-none border border-slate-100 focus:border-[#0a5c45] transition-all">
            {Array.from({length: 12}, (_, i) => <option key={i+1} value={i+1}>{new Date(0, i).toLocaleString('fr', {month: 'long'})}</option>)}
          </select>
          <select value={year} onChange={e => setYear(parseInt(e.target.value))} className="bg-slate-50 px-6 py-3.5 rounded-2xl font-black text-sm text-slate-700 outline-none border border-slate-100 focus:border-[#0a5c45] transition-all">
            {[PAYROLL_REFERENCE_YEAR - 2, PAYROLL_REFERENCE_YEAR - 1, PAYROLL_REFERENCE_YEAR, PAYROLL_REFERENCE_YEAR + 1].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button onClick={fetchData} className="p-4 bg-[#0a5c45] text-white rounded-2xl hover:bg-[#084a37] transition-all shadow-lg shadow-[#0a5c45]/20">
            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <ReportCard 
          title="Virement Bancaire" 
          desc="Générez l'état récapitulatif des virements nets à payer par compte bancaire." 
          icon={Landmark} 
          color="bg-blue-500"
          onDownload={() => generatePDF('bank')}
          disabled={reports.length === 0}
        />
        <ReportCard 
          title="Déclaration CNAS" 
          desc="Assiette de cotisation intégrant les parts salariales (9%) et patronales (25%)." 
          icon={ShieldCheck} 
          color="bg-emerald-500"
          onDownload={() => generatePDF('cnas')}
          disabled={reports.length === 0}
        />
        <ReportCard 
          title="Retenues IRG" 
          desc="Bordereau des retenues à la source selon le barème progressif de la LF 2022." 
          icon={Calculator} 
          color="bg-amber-500"
          onDownload={() => generatePDF('irg')}
          disabled={reports.length === 0}
        />
      </div>

      {/* Registre des Documents Synchronisés */}
      <div className="bg-white rounded-[3.5rem] shadow-2xl border border-slate-100 p-12 overflow-hidden">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Registre de Synchronisation Comptable</h2>
            <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Traçabilité des transmissions vers la Trésorerie</p>
          </div>
          <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shadow-inner">
            <FileCheck size={28} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-separate border-spacing-y-4">
            <thead>
              <tr className="text-slate-400 font-black text-[10px] uppercase tracking-[0.2em] px-6">
                <th className="px-8 py-2">Type</th>
                <th className="px-8 py-2">Document</th>
                <th className="px-8 py-2 text-right">Montant (DZD)</th>
                <th className="px-8 py-2 text-center">État</th>
                <th className="px-8 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {syncedDocs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-20 text-center bg-slate-50 rounded-[3rem] border border-dashed border-slate-200">
                    <AlertCircle size={48} className="mx-auto text-slate-200 mb-4" />
                    <p className="font-bold text-slate-400 uppercase tracking-widest text-xs">Aucune synchronisation détectée pour ce mois</p>
                  </td>
                </tr>
              ) : (
                <>
                  {syncedDocs.map(doc => (
                    <tr key={doc.id} className="bg-slate-50/50 hover:bg-white border border-slate-100 transition-all group">
                      <td className="px-8 py-6 rounded-l-[2rem]">
                        <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border-2 ${
                          doc.type === 'PAYROLL' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                          doc.type === 'G50' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-blue-50 text-blue-600 border-blue-100'
                        }`}>
                          {doc.type}
                        </span>
                      </td>
                      <td className="px-8 py-6 font-black text-slate-700 text-sm">
                        {doc.label}
                        <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-tight">Le {new Date(doc.created_at).toLocaleDateString()}</p>
                      </td>
                      <td className="px-8 py-6 text-right font-black text-slate-900 font-mono text-lg">
                        {(doc.amount || 0).toLocaleString()} <span className="text-[10px] text-slate-400">DA</span>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-black uppercase tracking-widest">
                          <FileCheck size={12} /> {doc.status}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-right rounded-r-[2rem]">
                        <button 
                          onClick={() => handleRedirect(doc.source_link, doc.type)}
                          className="w-12 h-12 bg-white border border-slate-200 text-slate-400 rounded-2xl flex items-center justify-center hover:text-[#0a5c45] hover:border-[#0a5c45] hover:shadow-xl transition-all"
                          title="Voir la source"
                        >
                          <ExternalLink size={20} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  
                  {/* Ligne de Total Global */}
                  <tr className="bg-slate-900 text-white shadow-2xl overflow-hidden relative">
                    <td colSpan={2} className="px-10 py-8 rounded-l-[2.5rem]">
                      <div className="flex items-center gap-6">
                        <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center text-[#c8973a]">
                           <TrendingUp size={28} />
                        </div>
                        <div>
                          <p className="text-xl font-black tracking-tight uppercase">Total des Engagements</p>
                          <p className="text-[10px] font-bold text-emerald-400/80 uppercase tracking-[0.2em] mt-1">Montant cumulé synchronisé</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-10 py-8 text-right font-black text-3xl font-mono text-white">
                      {grandTotalSynced.toLocaleString()} <span className="text-sm text-[#c8973a]">DZD</span>
                    </td>
                    <td colSpan={2} className="px-10 py-8 rounded-r-[2.5rem]"></td>
                    <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none translate-x-1/4 translate-y-1/4">
                       <ShieldCheck size={120} />
                    </div>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ReportCard({ title, desc, icon: Icon, color, onDownload, disabled }: any) {
  return (
    <div className={`bg-white p-10 rounded-[3rem] shadow-2xl border border-slate-100 transition-all duration-500 overflow-hidden relative group ${disabled ? 'opacity-50 grayscale' : 'hover:-translate-y-2 hover:border-[#0a5c45]/30'}`}>
      <div className={`absolute top-0 right-0 w-32 h-32 ${color} opacity-0 group-hover:opacity-5 rounded-full translate-x-1/2 -translate-y-1/2 transition-all`}></div>
      <div className={`w-20 h-20 rounded-3xl ${color} text-white flex items-center justify-center mb-10 shadow-xl shadow-black/10 group-hover:scale-110 transition-transform`}>
         <Icon size={36} />
      </div>
      <h3 className="text-2xl font-black text-slate-900 mb-4 tracking-tight uppercase">{title}</h3>
      <p className="text-sm text-slate-500 leading-relaxed mb-12 font-bold opacity-80">{desc}</p>
      
      <button 
        onClick={onDownload}
        disabled={disabled}
        className={`w-full flex items-center justify-center space-x-4 py-5 rounded-2xl font-black transition-all ${
          disabled ? 'bg-slate-100 text-slate-400' : 'bg-slate-900 text-white hover:bg-[#0a5c45] shadow-xl shadow-slate-900/10'
        }`}
      >
        <Download size={24} />
        <span className="uppercase tracking-widest text-xs">Télécharger l'état</span>
      </button>
    </div>
  );
}
