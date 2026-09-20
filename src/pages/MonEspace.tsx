import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { calculerPaieComplete } from '../utils/calculPaie';
import { 
  User, FileText, Wallet, Clock, Scale, UploadCloud, Bell, CheckCircle2, ChevronRight, Folder, AlertTriangle, Download, MessageSquare, X, TrendingUp, Sparkles, MapPin, AlertCircle, Building, Send
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, LabelList } from 'recharts';
import { retirementCalculator } from '../services/retirementCalculator';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

export default function MonEspace({ user }: { user: any }) {
  const { t } = useTranslation();
  const [employee, setEmployee] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'conges'|'salaire'|'retraite'|'fichier'|'requetes'>('salaire');

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['conges', 'salaire', 'retraite', 'fichier', 'requetes'].includes(tab)) {
      setActiveTab(tab as any);
    }
  }, [searchParams]);

  // Congés State
  const [congeType, setCongeType] = useState('Congé maladie');
  const [congeStart, setCongeStart] = useState('');
  const [congeEnd, setCongeEnd] = useState('');
  const [conges, setConges] = useState<any[]>([]);
  const [congeSubmitted, setCongeSubmitted] = useState(false);

  // Chatbot State
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState<{role: 'bot'|'user', text: string}[]>([
    { role: 'bot', text: 'Bonjour ! Je suis l\'Assistant RH LAWNOVA. Comment puis-je vous aider aujourd\'hui concernant votre paie, vos congés ou votre retraite ?' }
  ]);

  const [docs, setDocs] = useState<any[]>([]);
  const [payrolls, setPayrolls] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [reqSubject, setReqSubject] = useState('');
  const [reqMessage, setReqMessage] = useState('');
  const [reqSubmitted, setReqSubmitted] = useState(false);
  const [unjustifiedAbsences, setUnjustifiedAbsences] = useState(0);

  useEffect(() => {
    fetchMyData();
  }, [user]);

  const fetchMyData = async () => {
    setError(null);
    try {
      const resp = await axios.get(`${API}/me/employee`, { headers: hdrs() });
      setEmployee(resp.data);
    } catch (e) {
      console.error(e);
      setError('Impossible de joindre le serveur sécurisé ou fiche agent non trouvée.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (employee) {
      fetchAbsences();
      fetchPayrolls();
      fetchDocuments();
      fetchRequests();
      fetchUnjustifiedAbsences(employee.id);
    }
  }, [employee]);

  const fetchAbsences = async () => {
    try {
      const res = await axios.get(`${API}/me/absences`, { headers: hdrs() });
      setConges(res.data.map((a: any) => ({
        id: a.id,
        type: a.type,
        start: a.start_date,
        end: a.end_date,
        days: a.days_count || 1,
        status: (a.rh_status === 'Rejeté' || a.manager_status === 'Rejeté') ? 'Refusé' : (a.rh_status === 'Approuvé' && a.manager_status === 'Approuvé') ? 'Validé' : 'En attente',
        validateBy: `RH: ${a.rh_status} | Manager: ${a.manager_status}`,
        reason: a.reason,
        reasonReject: a.rh_comment || a.manager_comment
      })));
    } catch(e) { console.error(e); }
  };

  const fetchPayrolls = async () => {
    try {
      const res = await axios.get(`${API}/me/payroll`, { headers: hdrs() });
      setPayrolls(res.data);
    } catch(e) { console.error(e); }
  };

  const fetchDocuments = async () => {
    try {
      const res = await axios.get(`${API}/me/documents`, { headers: hdrs() });
      setDocs(Array.isArray(res.data) ? res.data : []);
    } catch(e) { console.error(e); setDocs([]); }
  };

  const fetchRequests = async () => {
    try {
      const res = await axios.get(`${API}/me/requests`, { headers: hdrs() });
      setRequests(Array.isArray(res.data) ? res.data : []);
    } catch(e) { console.error(e); setRequests([]); }
  };

  const fetchUnjustifiedAbsences = async (empId: number) => {
    try {
      const res = await axios.get(`${API}/employees/${empId}/absences-injustifiees`, { headers: hdrs() });
      setUnjustifiedAbsences(res.data.total || 0);
    } catch(e) { console.error(e); }
  };

  const submitRequest = async (e: any) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/me/requests`, { subject: reqSubject, message: reqMessage, type: 'Requête Générale' }, { headers: hdrs() });
      setReqSubmitted(true);
      setReqSubject('');
      setReqMessage('');
      fetchRequests();
      setTimeout(() => setReqSubmitted(false), 5000);
    } catch(e) { console.error(e); }
  };

  const joursPenalises = conges
    .filter(a => a.status === 'Refusé' || a.type.toLowerCase().includes('injustifi'))
    .reduce((s, a) => s + (a.days || 1), 0);


  const [absenceReason, setAbsenceReason] = useState('');
  const [absenceDoc, setAbsenceDoc] = useState('');

  const submitConge = async (e: any) => {
    e.preventDefault();
    if (!employee) return;
    const body = {
      type: congeType,
      start_date: congeStart,
      end_date: congeEnd,
      days_count: Math.max(1, Math.ceil((new Date(congeEnd).getTime() - new Date(congeStart).getTime()) / (1000 * 60 * 60 * 24))),
      reason: absenceReason,
      document_url: absenceDoc // This holds the base64 string
    };
    try {
      await axios.post(`${API}/me/absences`, body, { headers: hdrs() });
      setCongeSubmitted(true);
      fetchAbsences();
      setAbsenceReason('');
      setAbsenceDoc('');
      setTimeout(() => setCongeSubmitted(false), 3000);
    } catch(err) {
      console.error(err);
    }
  };

  const handleFileUpload = (e: any) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setAbsenceDoc(reader.result as string);
    };
    reader.readAsDataURL(file);
  };


  const sendChatMessage = (text: string) => {
    setChatMessages([...chatMessages, { role: 'user', text }]);
    setTimeout(() => {
      let botReply = 'Je suis votre assistant LAWNOVA. Pour toute question complexe, veuillez consulter la Veille Juridique ou contacter les RH.';
      if (text.toLowerCase().includes('salaire') || text.toLowerCase().includes('irg')) botReply = 'Votre IRG est calculé selon le barème 2022. Attention : toute absence injustifiée réduit votre brut et donc votre net à payer.';
      if (text.toLowerCase().includes('retraite')) botReply = 'Vos droits à la retraite CNR dépendent de votre ancienneté cotisée. Chaque absence injustifiée décale votre date de départ éligible.';
      setChatMessages(prev => [...prev, { role: 'bot', text: botReply }]);
    }, 1000);
  };

  const cnr = employee ? retirementCalculator.calculateRetirementData(employee, unjustifiedAbsences) : null;

  const simPaieTheorique = employee ? calculerPaieComplete({
    agentId: employee.id,
    nom: `${employee.last_name || ''} ${employee.first_name || ''}`,
    folio: employee.folio || '901',
    categorie: employee.category || 10,
    indice: employee.indice_minimal || 453,
    points: employee.points_echelon || 0,
    tauxJournalier1989: 2500,
    joursBase: 7.12,
    anneesAnciennete: cnr?.seniority || 0,
    heuresTravaillees: 108.33,
    indemnitesActives: { TNP: true, IZG: true },
    joursAbsents: 0
  }) : null;

  const simPaie = employee ? calculerPaieComplete({
    agentId: employee.id,
    nom: `${employee.last_name || ''} ${employee.first_name || ''}`,
    folio: employee.folio || '901',
    categorie: employee.category || 10,
    indice: employee.indice_minimal || 453,
    points: employee.points_echelon || 0,
    tauxJournalier1989: 2500,
    joursBase: 7.12,
    anneesAnciennete: cnr?.seniority || 0,
    heuresTravaillees: 108.33,
    indemnitesActives: { TNP: true, IZG: true },
    joursAbsents: joursPenalises 
  }) : null;

  const exportFichePaie = (payObj?: any) => {
    if (!employee || !simPaie) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('RÉPUBLIQUE ALGÉRIENNE DÉMOCRATIQUE ET POPULAIRE', 105, 20, { align: 'center' });
    doc.setFontSize(14);
    doc.text('BULLETIN DE PAIE', 105, 30, { align: 'center' });

    doc.setFontSize(10);
    doc.text(`Nom: ${employee.last_name} ${employee.first_name}`, 20, 50);
    doc.text(`Matricule: ${employee.matricule}`, 20, 55);
    doc.text(`Grade: ${employee.grade} (Folio ${employee.folio})`, 20, 60);

    let mois = new Date().toLocaleString('fr-FR', { month: 'long', year: 'numeric' });
    let net = Math.round(simPaie.netAPayer);
    if (payObj) {
      const monthNames = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
      mois = `${monthNames[payObj.month - 1] || payObj.month} ${payObj.year}`;
      net = Math.round(payObj.net_salary || payObj.gross_salary);
    }
    doc.text(`Mois: ${mois}`, 140, 50);

    const bodyRows = [
      ['Salaire de Base', Math.round(payObj?.sb || simPaie.gains.salaireBase).toLocaleString(), ''],
      ['Indemnité Expérience Pro. (IEP)', Math.round(payObj?.iep || simPaie.gains.IEP).toLocaleString(), ''],
      ['Autres Indemnités', Math.round(simPaie.gains.totalIndemnites).toLocaleString(), ''],
      ['C.N.A.S. (9%)', '', Math.round(payObj?.cnas || simPaie.deductions.CNAS).toLocaleString()],
      ['I.R.G.', '', Math.round(payObj?.irg || simPaie.deductions.IRG).toLocaleString()],
      ['Retenues Absences', '', Math.round(payObj?.absences_deduction || simPaie.deductions.absences || 0).toLocaleString()]
    ];

    autoTable(doc, {
      startY: 70,
      head: [['Libellé', 'Gains (DA)', 'Retenues (DA)']],
      body: bodyRows,
      headStyles: { fillColor: [10, 92, 69] }
    });

    const finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(12);
    doc.text(`NET À PAYER : ${net.toLocaleString()} DA`, 130, finalY);
    doc.save(`Fiche_Paie_${employee.matricule}_${mois.replace(' ', '_')}.pdf`);
  };

  const handleDownloadDoc = (docBase64: string, docName: string) => {
    if (!docBase64) return;
    const link = document.createElement('a');
    link.href = docBase64;
    link.download = docName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };


  if (loading) return <div className="p-20 text-center font-black text-[#0a5c45] animate-pulse uppercase tracking-widest text-sm">Chargement de votre espace personnel...</div>;
  
  if (error || !employee || !simPaie || !simPaieTheorique || !cnr) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-12 text-center bg-white rounded-[3rem] border border-slate-100 shadow-xl space-y-6">
        <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center shadow-inner">
           <AlertCircle size={40}/>
        </div>
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Accès Impossible</h2>
          <p className="text-slate-500 font-bold mt-2 max-w-sm mx-auto">{error || "Une erreur critique est survenue lors de la récupération de vos données."}</p>
        </div>
        <button onClick={fetchMyData} className="px-8 py-4 bg-slate-900 text-white font-black rounded-2xl hover:bg-[#0a5c45] shadow-xl transition-all active:scale-95">Réessayer la connexion</button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 text-left font-['DM_Sans'] pb-24">
      
      {/* Alertes Intelligentes */}
      {joursPenalises > 0 && (
         <div className="bg-red-50 text-red-800 p-6 rounded-2xl border border-red-200 flex items-center justify-between shadow-sm animate-in zoom-in">
            <div className="flex items-center gap-4">
               <div className="bg-red-100 p-3 rounded-xl"><AlertCircle className="text-red-600 animate-pulse" size={24}/></div>
               <div>
                  <p className="font-black text-sm uppercase tracking-tight">{t('monespace.impact_alert')}</p>
                  <p className="text-xs font-bold text-red-700/80 mt-1">{t('monespace.impact_description', { days: joursPenalises, amount: Math.round(simPaie.deductions.absences || 0) })}</p>
               </div>
            </div>
         </div>
      )}

      {/* Profil Header */}

      <div className="bg-[#0a5c45] rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-8">
         <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full translate-x-1/4 -translate-y-1/4 blur-3xl pointer-events-none"></div>
         <div className="relative z-10 flex items-center gap-8 w-full md:w-auto">
            <div className="w-24 h-24 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-4xl font-black shrink-0 text-[#c8973a] shadow-inner">
               {(employee.last_name?.[0] || 'S')}{(employee.first_name?.[0] || 'U')}
            </div>
            <div>
              <h1 className="text-4xl font-black font-['Playfair_Display'] tracking-tight">
                {employee.first_name} {employee.last_name}
              </h1>
              <p className="mt-2 text-emerald-100/80 font-bold text-lg">{employee.post} • {t('common.matricule') || 'Matricule'} {employee.matricule}</p>
              <div className="flex gap-3 mt-4">
                <span className="px-4 py-1.5 bg-white/10 rounded-full text-[10px] uppercase font-black tracking-[0.2em]">{employee.grade}</span>
                {joursPenalises > 0 && <span className="px-4 py-1.5 bg-red-500/20 text-red-200 rounded-full text-[10px] uppercase font-black tracking-[0.2em] border border-red-500/30">{t('monespace.impact_detected')}</span>}
              </div>
            </div>
         </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-white p-3 rounded-[2rem] shadow-xl border border-slate-100 flex gap-3 overflow-x-auto sticky top-4 z-40">
        {[
          { id: 'salaire', icon: Wallet, label: t('monespace.remuneration') },
          { id: 'conges', icon: FileText, label: t('monespace.leaves') },
          { id: 'retraite', icon: Clock, label: t('monespace.retirement') },
          { id: 'fichier', icon: User, label: t('monespace.career') },
          { id: 'requetes', icon: MessageSquare, label: t('monespace.requests') }
        ].map(tab => (
          <button 
           key={tab.id}
           onClick={() => setActiveTab(tab.id as any)}
           className={`flex items-center gap-3 px-8 py-4 rounded-2xl font-black text-sm transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-[#0a5c45] text-white shadow-lg shadow-[#0a5c45]/20' : 'text-slate-400 hover:bg-slate-50'}`}>
            <tab.icon size={18}/> {tab.label}
          </button>
        ))}
      </div>

      {/* Content Section */}
      <div className="flex-1 bg-white rounded-[3.5rem] shadow-2xl border border-slate-100 p-12">

         {/* ONGLET SALAIRE */}
         {activeTab === 'salaire' && (
            <div className="space-y-12 animate-in fade-in duration-700">
               <div className="flex items-center justify-between border-b border-slate-50 pb-8">
                  <div>
                    <h3 className="text-3xl font-black text-slate-900 tracking-tight">{t('monespace.monthly_pay')}</h3>
                    <p className="text-slate-400 font-bold mt-2 uppercase tracking-widest text-[10px]">{t('monespace.projection_hint')}</p>
                  </div>
                  <div className="flex gap-4">
                    <a href="/legal-watch" className="px-6 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl hover:bg-slate-200 flex items-center gap-3 transition">
                       <Scale size={18}/> {t('monespace.legal_watch')}
                    </a>
                    <button onClick={() => exportFichePaie()} className="px-8 py-4 bg-[#c8973a] text-white font-black rounded-2xl hover:bg-[#b08532] shadow-xl shadow-[#c8973a]/20 flex items-center gap-3 transition hover:scale-105 active:scale-95">
                       <Download size={20}/> {t('common.download_projection')}
                    </button>
                  </div>
               </div>

              {/* Impact Card */}
              {joursPenalises > 0 && (
                <div className="bg-slate-50 rounded-[2.5rem] border border-slate-200 p-8 flex flex-col gap-6">
                   <div className="flex items-center gap-3">
                       <AlertTriangle className="text-red-500" size={24}/>
                       <h4 className="font-black text-xl text-slate-800 tracking-tight">Analyse de l'Impact Financier (Base 30j)</h4>
                    </div>
                    <p className="text-sm font-bold text-slate-500 max-w-2xl">
                      Conformément à la réglementation, chaque jour d'absence non justifiée ou refusée entraîne une retenue de 1/30ème du salaire brut global.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                       <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-center items-center">
                          <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-2">Taux Journalier</span>
                          <span className="text-xl font-black text-slate-700">{Math.round(simPaie.gains.brut / 30).toLocaleString()} DA</span>
                       </div>
                       <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-center items-center">
                         <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-2">Retenue s/ Brut</span>
                         <span className="text-2xl font-black text-red-600">-{Math.round(simPaieTheorique.gains.brut - simPaie.gains.brut).toLocaleString()} DA</span>
                      </div>
                      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-center items-center">
                         <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-2">Baisse IRG</span>
                         <span className="text-2xl font-black text-emerald-600">-{Math.round(simPaieTheorique.deductions.IRG - simPaie.deductions.IRG).toLocaleString()} DA</span>
                      </div>
                      <div className="bg-slate-900 p-6 rounded-3xl shadow-xl flex flex-col justify-center items-center">
                         <span className="text-[10px] text-[#c8973a] uppercase font-black tracking-widest mb-2">Perte sur Net</span>
                         <span className="text-2xl font-black text-white">-{Math.round(simPaieTheorique.netAPayer - simPaie.netAPayer).toLocaleString()} DA</span>
                      </div>
                   </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                 <div className="space-y-6">
                    <h4 className="font-black text-slate-900 text-lg flex items-center gap-3"><TrendingUp size={20} className="text-emerald-500"/> {t('monespace.gains_elements')}</h4>
                    <div className="bg-slate-50 p-8 rounded-[3rem] border border-slate-100 space-y-4">
                      <div className="flex justify-between font-bold text-slate-600"><span>{t('monespace.base_salary')}</span> <span className="font-mono">{Math.round(simPaie.gains.salaireBase).toLocaleString()} DA</span></div>
                      <div className="flex justify-between font-bold text-slate-600"><span>{t('monespace.iep')}</span> <span className="font-mono">{Math.round(simPaie.gains.IEP).toLocaleString()} DA</span></div>
                      <div className="flex justify-between font-bold text-slate-600"><span>{t('monespace.various_indemnities')}</span> <span className="font-mono">{Math.round(simPaie.gains.totalIndemnites).toLocaleString()} DA</span></div>
                      <div className="h-px bg-slate-200 w-full my-4"></div>
                      <div className="flex justify-between font-black text-emerald-700 text-2xl"><span>Brut Global Réel</span> <span className="font-mono">{Math.round(simPaie.gains.brut).toLocaleString()} DA</span></div>
                    </div>
                 </div>

                 <div className="space-y-6">
                    <h4 className="font-black text-slate-900 text-lg flex items-center gap-3"><AlertCircle size={20} className="text-red-500"/> {t('monespace.salary_deductions')}</h4>
                    <div className="bg-slate-50 p-8 rounded-[3rem] border border-slate-100 space-y-4">
                      {joursPenalises > 0 && (
                        <div className="flex justify-between font-black text-red-600 bg-red-100/50 p-4 rounded-2xl border border-red-100">
                          <span>Impact Absences ({joursPenalises}j)</span>
                          <span className="font-mono">-{Math.round(simPaie.deductions.absences || 0).toLocaleString()} DA</span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold text-slate-600"><span>CNAS (Part Salariale)</span> <span className="text-red-500 font-mono">-{Math.round(simPaie.deductions.CNAS).toLocaleString()} DA</span></div>
                      <div className="flex justify-between font-bold text-slate-600"><span>IRG (Selon barème 2022)</span> <span className="text-red-500 font-mono">-{Math.round(simPaie.deductions.IRG).toLocaleString()} DA</span></div>
                    </div>
                 </div>
              </div>

              <div className="bg-gradient-to-br from-slate-900 to-slate-800 border-2 border-[#0a5c45]/20 text-white p-12 rounded-[4rem] flex items-center justify-between shadow-2xl relative overflow-hidden group">
                 <div className="absolute inset-0 bg-[#c8973a] opacity-5 group-hover:opacity-10 transition-opacity"></div>
                 <div className="relative z-10">
                    <p className="text-[11px] uppercase font-black tracking-[0.3em] text-[#c8973a] mb-6 flex items-center gap-2">
                       <div className="w-1.5 h-1.5 bg-[#c8973a] rounded-full animate-pulse"></div> {t('monespace.estimated_net')}
                    </p>
                    <div className="flex items-baseline gap-6">
                       <p className="text-7xl font-black font-mono tracking-tighter text-white">{Math.round(simPaie.netAPayer).toLocaleString()} <span className="text-3xl text-[#c8973a]">DA</span></p>
                       {joursPenalises > 0 && <p className="text-sm font-black text-red-400 bg-red-400/10 px-4 py-2 rounded-xl italic">Perte de {Math.round(simPaieTheorique.netAPayer - simPaie.netAPayer).toLocaleString()} DA dûe aux absences</p>}
                    </div>
                 </div>
                 <Wallet size={80} className="text-white opacity-5 absolute right-12 -bottom-4 rotate-12"/>
              </div>

               {/* Historique des Bulletins */}
               <div className="pt-12 space-y-8">
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight">Historique de mes Bulletins Scellés</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {payrolls.length === 0 ? (
                      <div className="col-span-full text-center py-12 bg-slate-50 rounded-3xl border border-dashed border-slate-200 text-slate-400 font-bold">Aucun bulletin de paie archivé pour le moment.</div>
                    ) : (
                      payrolls.map(py => (
                        <div key={py.id} className="p-6 bg-white border border-slate-100 rounded-[2rem] shadow-sm hover:shadow-xl transition-all group relative overflow-hidden">
                          <div className="absolute top-0 right-0 p-4 bg-[#0a5c45]/10 text-[#0a5c45] rounded-bl-2xl font-black text-[10px]">VALIDE</div>
                          <div className="flex items-center gap-4 mb-6">
                            <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-[#c8973a] group-hover:text-white transition-all"><FileText size={24}/></div>
                            <div>
                              <p className="font-black text-slate-900 uppercase tracking-tighter">Bulletin {String(py.month).padStart(2, '0')}/{py.year}</p>
                              <p className="text-[10px] font-bold text-slate-400">Archivé le {new Date(py.created_at || Date.now()).toLocaleDateString()}</p>
                            </div>
                          </div>
                          <div className="flex justify-between items-end">
                            <div>
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Net à Percevoir</p>
                              <p className="text-xl font-black text-[#0a5c45] font-mono">{Math.round(py.net_salary || 0).toLocaleString()} DA</p>
                            </div>
                            <button onClick={() => exportFichePaie()} className="p-3 bg-slate-900 text-white rounded-xl hover:bg-[#c8973a] transition-all">
                              <Download size={18}/>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
               </div>
            </div>
         )}

         {/* ONGLET CONGES */}
         {activeTab === 'conges' && (
           <div className="grid grid-cols-1 xl:grid-cols-2 gap-16 animate-in fade-in duration-700">
              
              <div className="space-y-10">
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="bg-emerald-50 border border-emerald-200 p-8 rounded-[2.5rem] shadow-sm relative overflow-hidden group">
                       <p className="text-[11px] font-black text-emerald-600 uppercase tracking-widest mb-2 z-10 relative">Solde de Congé</p>
                       <p className="text-5xl font-black text-[#0a5c45] z-10 relative font-mono">30<span className="text-2xl ml-1">j</span></p>
                       <div className="absolute bottom-0 left-0 w-full h-1 bg-[#0a5c45] transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500"></div>
                       <FileText size={40} className="absolute right-6 bottom-6 opacity-5 rotate-12" />
                    </div>
                    <div className="bg-red-50 border border-red-200 p-8 rounded-[2.5rem] shadow-sm relative overflow-hidden">
                       <p className="text-[11px] font-black text-red-500 uppercase tracking-widest mb-2">Absences non régularisées</p>
                       <p className="text-5xl font-black text-red-700 font-mono">{joursPenalises}<span className="text-2xl ml-1">j</span></p>
                       <AlertCircle size={40} className="absolute right-6 bottom-6 opacity-5 -rotate-12"/>
                    </div>
                 </div>

                 <div className="pt-8">
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight mb-8">{t('monespace.declare_departure')}</h3>
                    
                    {congeSubmitted && (
                      <div className="mb-6 bg-emerald-50 border border-emerald-200 text-[#0a5c45] p-6 rounded-2xl flex items-center gap-4 font-black text-sm animate-in zoom-in">
                        <CheckCircle2 size={24}/> Demande soumise avec succès.
                      </div>
                    )}

                    <form onSubmit={submitConge} className="bg-slate-50 p-10 rounded-[3.5rem] border border-slate-100 space-y-6 shadow-sm">
                       <div className="space-y-4">
                         <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{t('monespace.absence_reason')}</label>
                         <select value={congeType} onChange={e => setCongeType(e.target.value)} className="w-full p-5 rounded-2xl border border-slate-200 bg-white font-black outline-[#0a5c45] shadow-sm">
                           <option value="Congé maladie">{t('monespace.sick_leave')}</option>
                           <option value="Congé annuel">{t('monespace.annual_leave')}</option>
                           <option value="Congé maternité">{t('monespace.maternity_leave')}</option>
                           <option value="Exceptionnelle">{t('monespace.exceptional_leave')}</option>
                         </select>
                       </div>
                       <div className="grid grid-cols-2 gap-6">
                         <div className="space-y-4">
                           <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{t('monespace.start_date')}</label>
                           <input type="date" required value={congeStart} onChange={e => setCongeStart(e.target.value)} className="w-full p-5 rounded-2xl border border-slate-200 bg-white font-black outline-[#0a5c45] shadow-sm" />
                         </div>
                         <div className="space-y-4">
                           <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{t('monespace.end_date')}</label>
                           <input type="date" required value={congeEnd} onChange={e => setCongeEnd(e.target.value)} className="w-full p-5 rounded-2xl border border-slate-200 bg-white font-black outline-[#0a5c45] shadow-sm" />
                         </div>
                       </div>
                       <div className="space-y-4">
                         <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{t('monespace.detailed_reason')}</label>
                         <textarea required value={absenceReason} onChange={e => setAbsenceReason(e.target.value)} placeholder={t('monespace.reason_placeholder')} className="w-full p-5 rounded-2xl border border-slate-200 bg-white font-bold outline-[#0a5c45] shadow-sm resize-none h-24" />
                       </div>
                       <div className="space-y-4">
                         <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{t('monespace.justification_doc')}</label>
                         <div className="w-full p-6 border-2 border-dashed border-[#0a5c45]/30 rounded-[2rem] bg-emerald-50/20 flex flex-col items-center justify-center gap-4 relative overflow-hidden" style={{ minHeight: '120px' }}>
                            <input type="file" required={congeType === 'Congé maladie' || congeType === 'Exceptionnelle'} onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*,application/pdf" />
                            {absenceDoc ? (
                              <div className="text-center font-black text-[#0a5c45] flex flex-col items-center gap-2">
                                <CheckCircle2 size={32} />
                                <span>{t('monespace.file_ready')}</span>
                              </div>
                            ) : (
                              <>
                                <UploadCloud className="text-[#0a5c45]/50" size={32}/>
                                <span className="text-xs font-black text-[#0a5c45]/70">{t('monespace.browse_file')}</span>
                                <span className="text-[10px] text-slate-400 font-bold text-center">{t('monespace.mandatory_hint')}</span>
                              </>
                            )}
                         </div>
                       </div>
                       <button type="submit" className="w-full py-6 rounded-[2rem] bg-[#0a5c45] text-white font-black hover:bg-[#c8973a] transition-all shadow-xl hover:shadow-[#c8973a]/20 hover:scale-[1.02] active:scale-95">{t('monespace.submit_request')}</button>
                    </form>
                 </div>
              </div>

              <div className="space-y-10">
                 <h3 className="text-2xl font-black text-slate-900 tracking-tight">Historique des Absences</h3>
                 <div className="space-y-4 h-[600px] overflow-y-auto pr-4 custom-scrollbar">
                   {conges.map(c => (
                     <div key={c.id} className={`p-8 rounded-[2.5rem] border transition-all duration-300 group
                        ${c.status === 'Refusé' ? 'bg-red-50/30 border-red-200 hover:border-red-400' : 'bg-white border-slate-100 hover:border-[#0a5c45] shadow-sm hover:shadow-xl'}
                     `}>
                        <div className="flex justify-between items-start mb-6">
                           <div>
                             <p className="font-black text-slate-900 text-xl flex items-center gap-3">
                               {c.type}
                               {c.type.toLowerCase().includes('injusti') && <AlertTriangle size={18} className="text-red-500 animate-pulse"/>}
                             </p>
                             <p className="text-xs text-slate-400 font-bold mt-2 font-mono uppercase">Du {c.start} au {c.end} ({c.days} j)</p>
                             {c.reason && <p className="text-sm text-slate-600 mt-2 bg-slate-50 p-3 rounded-xl border border-slate-100">Motif: {c.reason}</p>}
                           </div>
                           <div className="flex flex-col items-end gap-2">
                              <span className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-xl border-2 ${
                                c.status === 'Validé' ? 'bg-emerald-50 text-[#0a5c45] border-emerald-100' :
                                c.status === 'En attente' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-red-100 text-red-700 border-red-200'
                              }`}>
                                 {c.status}
                              </span>
                              {c.status === 'Refusé' && <span className="text-[10px] font-black text-red-500 flex items-center gap-2">Retenue financière appliquée</span>}
                           </div>
                        </div>
                        <div className="pt-6 border-t border-slate-50 flex justify-between items-center text-[10px] font-black">
                           <span className="text-slate-400 uppercase tracking-widest">Circuit de Validation</span>
                           <span className="bg-slate-100 p-2 rounded-lg text-slate-600 font-mono tracking-tighter">{c.validateBy}</span>
                        </div>
                        {c.status === 'Refusé' && c.reasonReject && (
                           <div className="mt-4 p-3 bg-red-100 text-red-800 rounded-xl text-xs font-bold border border-red-200">
                             Motif du refus : {c.reasonReject}
                           </div>
                        )}
                     </div>
                   ))}
                   {conges.length === 0 && <div className="text-center text-slate-400 font-bold py-20 flex flex-col items-center gap-4"><CheckCircle2 size={40} className="text-emerald-200"/><p>Aucune absence détectée. Votre dossier est parfait.</p></div>}
                 </div>
              </div>
           </div>
         )}

         {/* ONGLET RETRAITE */}
                  {activeTab === 'retraite' && (
            <div className="space-y-12 animate-in fade-in duration-700">
               <div className="flex items-center gap-6 border-b border-slate-50 pb-8">
                  <div className="bg-slate-900 text-[#c8973a] p-5 rounded-3xl shadow-xl shadow-slate-900/20"><Clock size={32}/></div>
                  <div>
                    <h3 className="text-3xl font-black text-slate-900 tracking-tight">{t('monespace.retirement_tracking')}</h3>
                    <p className="text-slate-400 font-bold mt-2 uppercase tracking-widest text-[10px]">{t('monespace.retirement_hint')}</p>
                  </div>
               </div>

               {/* ALERT IMPACT ABSENCES */}
               {cnr && (cnr.impactDays || 0) > 0 && (
                 <div className="bg-orange-50 border-2 border-orange-200 p-8 rounded-[2.5rem] flex items-center gap-6 shadow-sm animate-pulse">
                   <div className="bg-orange-500 text-white p-4 rounded-2xl shadow-lg shadow-orange-500/30">
                     <AlertTriangle size={28}/>
                   </div>
                   <div>
                     <p className="text-orange-900 font-black text-lg">Impact sur votre carrière</p>
                     <p className="text-orange-800/80 font-bold">
                       Vos absences injustifiées ont décalé votre date de départ de {cnr.impactMonths >= 1 ? `${cnr.impactMonths} mois` : `${cnr.impactDays} jours`}.
                     </p>
                   </div>
                 </div>
               )}

               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {/* 1. Date de départ */}
                  <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 bg-[#0a5c45]/10 text-[#0a5c45] rounded-bl-3xl font-black text-[10px]">OBJECTIF</div>
                    <div className="relative z-10">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Date estimée de départ</p>
                      <p className="text-4xl font-black text-slate-900 tracking-tight font-['Playfair_Display'] capitalize">{cnr?.eligibleDate}</p>
                      <p className="text-xs font-bold text-slate-400 mt-2 italic">Basé sur l'âge légal de {cnr?.legalAge} ans</p>
                    </div>
                  </div>

                  {/* 2. Pension mensuelle */}
                  <div className="bg-slate-900 p-10 rounded-[3.5rem] shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 bg-[#c8973a]/20 text-[#c8973a] rounded-bl-3xl font-black text-[10px]">ESTIMATION</div>
                    <div className="relative z-10">
                      <p className="text-[10px] font-black text-[#c8973a]/60 uppercase tracking-widest mb-4">Pension mensuelle estimée</p>
                      <p className="text-4xl font-black text-white font-mono tracking-tighter">{Math.round(cnr?.estimatedPension || 0).toLocaleString()} <span className="text-xl">DA</span></p>
                      <p className="text-xs font-bold text-white/40 mt-2 italic">Projection brute non contractuelle</p>
                    </div>
                  </div>

                  {/* 3. Taux de remplacement */}
                  <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl group">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Taux de remplacement</p>
                    <div className="flex items-baseline gap-2">
                      <p className="text-6xl font-black text-[#0a5c45] font-mono">{cnr?.tauxAcquis.toFixed(1)}</p>
                      <p className="text-2xl font-black text-[#c8973a]">%</p>
                    </div>
                    <p className="text-xs font-bold text-slate-400 mt-2 italic">Max légal: 80% (32 ans d'activité)</p>
                  </div>
               </div>

               {/* PROGRESS BAR - Seniority */}
               {cnr && (
                 <div className="bg-slate-50 p-12 rounded-[4rem] border border-slate-100 shadow-inner">
                   <div className="flex justify-between items-end mb-8">
                     <div>
                       <h4 className="text-2xl font-black text-slate-900 tracking-tight">Carrière Validée (CNR)</h4>
                       <p className="text-slate-400 font-bold mt-1 uppercase tracking-widest text-[10px]">Services Effectifs après déduction des absences</p>
                     </div>
                     <p className="text-2xl font-black text-[#0a5c45] font-mono">{cnr.seniority} <span className="text-sm opacity-50 uppercase tracking-widest ml-1">Ans validés</span></p>
                   </div>
                   
                   <div className="relative h-12 bg-white rounded-full border border-slate-200 overflow-hidden shadow-inner flex items-center px-2">
                     <div 
                        className="h-8 bg-gradient-to-r from-[#0a5c45] to-[#c8973a] rounded-full shadow-lg transition-all duration-1000 flex items-center justify-end px-4 overflow-hidden" 
                        style={{ width: `${Math.min(100, (cnr.seniority / 32) * 100)}%` }}
                     >
                       {cnr.seniority >= 5 && <span className="text-white font-black text-[10px] uppercase opacity-20">Progrès {Math.round((cnr.seniority / 32) * 100)}%</span>}
                     </div>
                     
                     <div className="absolute left-[46.8%] top-0 bottom-0 w-px bg-slate-300 z-10">
                       <span className="absolute -top-7 left-1/2 -translate-x-1/2 text-[9px] font-black text-slate-400 uppercase tracking-tight">Seuil 15 ans</span>
                     </div>
                     <div className="absolute right-0 top-0 bottom-0 w-px bg-slate-300 z-10">
                       <span className="absolute -top-7 right-0 text-[9px] font-black text-slate-400 uppercase tracking-tight">Plein (32 ans)</span>
                     </div>
                   </div>

                   <div className="grid grid-cols-2 gap-12 mt-12">
                     <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 flex items-center gap-6">
                        <div className="w-14 h-14 bg-emerald-50 text-[#0a5c45] rounded-2xl flex items-center justify-center font-black shadow-inner">15</div>
                        <div>
                          <p className="text-xs font-black text-slate-900 uppercase">Pension Proportionnelle</p>
                          <p className="text-[11px] font-bold text-slate-400 mt-1">Droit minimal acquis après 15 ans de service validés.</p>
                        </div>
                     </div>
                     <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 flex items-center gap-6">
                        <div className="w-14 h-14 bg-amber-50 text-[#c8973a] rounded-2xl flex items-center justify-center font-black shadow-inner">32</div>
                        <div>
                          <p className="text-xs font-black text-slate-900 uppercase">Taux Plein Exceptionnel</p>
                          <p className="text-[11px] font-bold text-slate-400 mt-1">Plafond de 80% atteint après 32 annuités de cotisation.</p>
                        </div>
                     </div>
                   </div>
                 </div>
               )}
            </div>
         )}

          {/* ONGLET CARRIERE */}
         {activeTab === 'fichier' && (
           <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 animate-in fade-in duration-700">
              <div className="space-y-10">
                 <h3 className="text-2xl font-black text-slate-900 tracking-tight">{t('monespace.admin_id')}</h3>
                 <div className="bg-slate-50 p-10 rounded-[3rem] border border-slate-100 space-y-6 shadow-inner">
                    {[
                      { label: 'Matricule Unique', val: employee.matricule },
                      { label: 'Poste de Travail', val: employee.post },
                      { label: 'Pôle / Service', val: employee.service },
                      { label: 'Classification', val: `Catégorie ${employee.category} • Échelon ${employee.echelon}` },
                    ].map(item => (
                      <div key={item.label} className="flex justify-between items-center pb-4 border-b border-slate-200">
                        <span className="text-slate-400 font-black text-[10px] uppercase tracking-widest">{item.label}</span>
                        <span className="font-black text-slate-900 text-sm tracking-tight">{item.val}</span>
                      </div>
                    ))}
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-slate-400 font-black text-[10px] uppercase tracking-widest">Situation Familiale</span>
                      <span className="font-black text-[#c8973a] text-sm">{employee.family_status || 'Marié(e)'}</span>
                    </div>
                 </div>

                  <h3 className="text-2xl font-black text-slate-900 tracking-tight mt-12">{t('monespace.vault')}</h3>
                 <p className="text-sm font-bold text-slate-400 mb-6">{t('monespace.vault_hint')}</p>
                 <div className="space-y-4">
                   {docs.length === 0 ? (
                     <div className="text-center p-10 border border-slate-100 rounded-3xl bg-slate-50 text-slate-400 font-bold">Aucun document dans votre coffre-fort.</div>
                   ) : (
                     docs.map(doc => (
                       <div key={doc.id} className="p-6 bg-white border border-slate-100 rounded-3xl flex justify-between items-center shadow-sm hover:shadow-xl hover:border-[#0a5c45] transition-all group">
                          <div className="flex gap-5 items-center">
                            <div className="w-12 h-12 bg-[#0a5c45]/10 rounded-2xl flex items-center justify-center text-[#0a5c45] group-hover:bg-[#0a5c45] group-hover:text-white transition-all"><Folder size={24}/></div>
                            <div>
                              <p className="font-black text-slate-900 transition-colors uppercase tracking-tight">{doc.title}</p>
                              <p className="text-[10px] uppercase font-black text-slate-400 mt-1">{doc.type} • Ajouté le {doc.date_added ? new Date(doc.date_added).toLocaleDateString('fr-FR') : 'Date inconnue'}</p>
                            </div>
                          </div>
                          {doc.file_data ? (
                            <button onClick={() => handleDownloadDoc(doc.file_data, `${doc.title}.pdf`)} className="p-3 bg-slate-50 text-slate-400 rounded-xl hover:bg-[#c8973a] hover:text-white transition-colors cursor-pointer relative z-10">
                              <Download size={20}/>
                            </button>
                          ) : (
                            <span className="text-[10px] text-red-400 font-bold bg-red-50 px-2 py-1 rounded">Fichier manquant</span>
                          )}
                       </div>
                     ))
                   )}
                 </div>
              </div>

              <div className="space-y-10">
                 <h3 className="text-2xl font-black text-slate-900 tracking-tight">{t('monespace.timeline')}</h3>
                 
                 <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-xl relative">
                    <div className="absolute top-10 bottom-10 left-14 w-1.5 bg-[#0a5c45]/5 rounded-full"></div>
                    
                    <div className="space-y-12 relative z-10">
                       <div className="flex items-start gap-8 group">
                         <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-[#0a5c45] flex items-center justify-center shrink-0 border-4 border-white shadow-lg font-black group-hover:scale-110 transition-transform duration-500">26</div>
                         <div>
                            <p className="font-black text-slate-900 text-xl">Promotion Échelon {employee.echelon}</p>
                            <p className="text-sm font-bold text-slate-400 mt-2">Mise à jour automatique de l'indice et du salaire de base.</p>
                            <span className="mt-4 px-3 py-1 bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase tracking-widest rounded-lg border border-emerald-100 inline-block">Année Courante</span>
                         </div>
                       </div>
                       
                       <div className="flex items-start gap-8 group opacity-50 hover:opacity-100 transition-opacity duration-500">
                         <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center shrink-0 border-4 border-white shadow-md font-black group-hover:scale-110 transition-transform">22</div>
                         <div>
                            <p className="font-black text-slate-700 text-xl">Réforme Loi de Finances 2022</p>
                            <p className="text-sm font-bold text-slate-400 mt-2">Nouveaux abattements IRG et revalorisation du point indiciaire.</p>
                            <span className="mt-4 px-3 py-1 bg-slate-50 text-slate-400 text-[9px] font-black uppercase tracking-widest rounded-lg border border-slate-100 inline-block">Mars 2022</span>
                         </div>
                       </div>

                       <div className="flex items-start gap-8 group opacity-30 hover:opacity-100 transition-opacity duration-500">
                         <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center shrink-0 border-4 border-white shadow-md font-black group-hover:scale-110 transition-transform">10</div>
                         <div>
                            <p className="font-black text-slate-700 text-xl">Recrutement & Installation</p>
                            <p className="text-sm font-bold text-slate-400 mt-2">Prise de fonction officielle au sein de l'institution.</p>
                            <span className="mt-4 px-3 py-1 bg-slate-50 text-slate-400 text-[9px] font-black uppercase tracking-widest rounded-lg border border-slate-100 inline-block">{(new Date(employee.recruitment_date || '2010-01-01')).getFullYear()}</span>
                         </div>
                       </div>
                    </div>
                 </div>
              </div>

           </div>
         )}
          {activeTab === 'requetes' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-16 animate-in fade-in duration-700">
               <div className="space-y-10">
                  <div className="bg-[#0a5c45] p-10 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12"><MessageSquare size={120}/></div>
                    <h3 className="text-3xl font-black tracking-tight relative z-10">{t('monespace.messaging')}</h3>
                    <p className="text-emerald-100 font-bold mt-4 relative z-10 leading-relaxed">
                      {t('monespace.messaging_hint')}
                    </p>
                  </div>

                  <form onSubmit={submitRequest} className="bg-white p-10 rounded-[3rem] border border-slate-100 space-y-6 shadow-xl">
                    <div className="space-y-4">
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sujet de la demande</label>
                      <input 
                        type="text" 
                        required 
                        value={reqSubject} 
                        onChange={e => setReqSubject(e.target.value)} 
                        placeholder="Ex: Erreur sur bulletin, Demande d'entretien..." 
                        className="w-full p-5 rounded-2xl border border-slate-200 bg-slate-50 font-black outline-[#0a5c45] shadow-sm"
                      />
                    </div>
                    <div className="space-y-4">
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Message / Observation</label>
                      <textarea 
                        required 
                        value={reqMessage} 
                        onChange={e => setReqMessage(e.target.value)} 
                        placeholder="Détaillez votre demande ici..." 
                        className="w-full p-5 rounded-2xl border border-slate-200 bg-slate-50 font-bold outline-[#0a5c45] shadow-sm resize-none h-40"
                      />
                    </div>
                    {reqSubmitted && (
                      <div className="bg-emerald-50 border border-emerald-200 text-[#0a5c45] p-4 rounded-xl flex items-center gap-3 font-black text-xs animate-in zoom-in">
                        <CheckCircle2 size={18}/> Votre message a été transmis aux RH.
                      </div>
                    )}
                    <button type="submit" className="w-full py-6 rounded-[2rem] bg-[#c8973a] text-white font-black hover:bg-[#0a5c45] transition-all shadow-xl hover:shadow-[#0a5c45]/20 flex items-center justify-center gap-3">
                      <Send size={20}/> Envoyer au Responsable RH
                    </button>
                  </form>
               </div>

               <div className="space-y-10">
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight">Suivi de mes demandes</h3>
                  <div className="space-y-6 max-h-[700px] overflow-y-auto pr-4 custom-scrollbar">
                    {requests.length === 0 ? (
                      <div className="text-center py-20 bg-slate-50 rounded-[3rem] border border-dashed border-slate-200 text-slate-400">
                        <MessageSquare size={48} className="mx-auto mb-4 opacity-20"/>
                        <p className="font-bold">Aucune demande en cours.</p>
                      </div>
                    ) : (
                      requests.map(req => (
                        <div key={req.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-md transition-all">
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-lg text-[9px] font-black uppercase tracking-widest mb-2 inline-block">{req.type}</span>
                              <h4 className="font-black text-slate-900 text-lg">{req.subject}</h4>
                            </div>
                            <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border ${
                              req.status === 'En attente' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'
                            }`}>
                              {req.status}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600 mb-6 bg-slate-50 p-4 rounded-2xl italic">"{req.message}"</p>
                          {req.rh_response && (
                            <div className="p-6 bg-[#0a5c45]/5 border-l-4 border-[#0a5c45] rounded-r-2xl">
                              <p className="text-[10px] font-black text-[#0a5c45] uppercase tracking-widest mb-2">Réponse du Responsable RH</p>
                              <p className="text-sm font-bold text-slate-800">{req.rh_response}</p>
                            </div>
                          )}
                          <div className="mt-6 pt-4 border-t border-slate-50 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                            Envoyé le {req.created_at ? new Date(req.created_at).toLocaleDateString('fr-FR') : 'Date inconnue'}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
               </div>
            </div>
          )}
      </div>

      {/* CHATBOT AI */}
      <div className="fixed bottom-10 right-10 z-[100]">
        <button 
          onClick={() => setShowChat(!showChat)}
          className={`w-20 h-20 bg-slate-900 text-[#c8973a] rounded-[2rem] flex items-center justify-center shadow-[0_20px_50px_rgba(0,0,0,0.3)] hover:scale-110 transition-transform duration-500 border-4 border-[#0a5c45] relative group ${showChat ? 'rotate-90 bg-[#c8973a] border-white' : ''}`}>
          {showChat ? <X size={32} className="text-[#0a5c45]"/> : (
            <>
              <Sparkles size={32} className="group-hover:animate-pulse"/>
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-black px-2 py-1 rounded-full border-2 border-slate-900 shadow-xl">AI</span>
            </>
          )}
        </button>

        {showChat && (
          <div className="absolute bottom-24 right-0 w-[400px] bg-white rounded-[3rem] shadow-[0_40px_80px_rgba(0,0,0,0.4)] border border-slate-100 overflow-hidden flex flex-col animate-in slide-in-from-bottom-10 duration-500">
            <div className="bg-slate-900 p-8 text-white flex items-center justify-between border-b-8 border-[#0a5c45] relative">
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none"><Building size={100}/></div>
              <div className="z-10">
                <h4 className="font-black font-['Playfair_Display'] text-[#c8973a] text-2xl tracking-tighter">LAWNOVA AI</h4>
                <p className="text-[10px] tracking-[0.3em] uppercase font-black text-white/40 mt-1">Assistant Carrière Intelligent</p>
              </div>
              <div className="bg-[#0a5c45]/20 p-4 rounded-3xl border border-white/10 backdrop-blur z-10"><Sparkles size={24} className="text-[#c8973a]"/></div>
            </div>
            
            <div className="h-[400px] p-8 overflow-y-auto bg-slate-50 space-y-6 flex flex-col">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'bot' ? 'justify-start' : 'justify-end'}`}>
                  <div className={`p-5 rounded-[2rem] max-w-[90%] text-xs font-bold leading-relaxed shadow-sm ${msg.role === 'bot' ? 'bg-white border border-slate-200 text-slate-700 rounded-bl-none' : 'bg-[#0a5c45] text-white rounded-br-none shadow-[#0a5c45]/20'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-8 bg-white border-t border-slate-100">
              <p className="text-[9px] font-black text-slate-300 text-center uppercase tracking-[0.4em] mb-6">Expertise Juridique & Carrière</p>
              <div className="grid grid-cols-1 gap-3">
                <button onClick={() => sendChatMessage('Analyse ma paie ce mois')} className="w-full text-[10px] uppercase tracking-widest bg-emerald-50 text-[#0a5c45] hover:bg-[#0a5c45] hover:text-white px-5 py-3 rounded-2xl transition-all font-black border border-emerald-100">Impact des absences sur paie</button>
                <button onClick={() => sendChatMessage('Simulation Retraite')} className="w-full text-[10px] uppercase tracking-widest bg-slate-100 hover:bg-slate-800 hover:text-[#c8973a] px-5 py-3 rounded-2xl transition-all text-slate-500 font-black">Estimation Retraite CNR</button>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
