import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Scale, BookOpen, AlertCircle, FileText, Calendar as CalendarIcon, 
  Search, Shield, Bell, Check, Share2, Download, RefreshCw, 
  ChevronRight, ArrowRight, ExternalLink, ChevronDown, ChevronUp, LayoutDashboard,
  Brain, Sparkles, CheckCircle, XCircle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

// Helper: convert snake_case impact_fields keys to readable French labels
function formatImpactKey(key: string): string {
  const labels: Record<string, string> = {
    hebergement_wilaya: 'Hébergement (Wilaya)',
    hebergement_hors_wilaya: 'Hébergement (Hors Wilaya)',
    per_diem_journalier: 'Per Diem journalier',
    frais_transport_km: 'Indemnité transport (DA/km)',
    pages_reference: 'Pages de référence (JO)',
    valeur_point_indice: 'Valeur du point indiciaire',
    VALEUR_POINT_INDICIAIRE: 'Valeur du point indiciaire',
    SNMG_MENSUEL: 'SNMG Mensuel',
    TAUX_CNAS: 'Taux CNAS (9%)',
    TAUX_CNAS_PATRONALE: 'Taux CNAS Patronal',
    page_titulaires: 'Page Titulaires',
    page_contractuels: 'Page Contractuels',
    note: 'Note',
    categories: 'Catégories concernées',
    de_0_a_5_ans: 'Taux — 0 à 5 ans',
    de_6_a_10_ans: 'Taux — 6 à 10 ans',
    de_11_a_15_ans: 'Taux — 11 à 15 ans',
    de_16_ans_et_plus: 'Taux — 16 ans et plus',
    base_calcul: 'Base de calcul',
  };
  return labels[key] || key.replace(/_/g, ' ');
}

function ImpactPanel({ raw, onChange, isEditable }: { raw: string; onChange?: (val: any) => void; isEditable?: boolean }) {
  let data: Record<string, any> = {};
  if (!raw) return null;
  try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return null; }
  if (!data || typeof data !== 'object') return null;
  const entries = Object.entries(data);
  if (entries.length === 0) return null;

  return (
    <div className="mt-4 p-5 bg-slate-50 border border-slate-200 rounded-2xl shadow-inner">
      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
        <Scale size={12} className="text-emerald-500" /> Paramètres d'Application (Impact)
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {entries.map(([k, v]) => (
          <div key={k} className="flex flex-col group">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">{formatImpactKey(k)}</span>
            {isEditable ? (
              <input 
                type="number"
                value={v}
                onChange={(e) => onChange?.({ ...data, [k]: Number(e.target.value) })}
                className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-bold text-emerald-600 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              />
            ) : (
              <div className="bg-white/50 border border-slate-100 rounded-lg px-3 py-2 text-sm font-bold text-slate-700 shadow-sm group-hover:bg-white transition-all">
                {Array.isArray(v) ? v.join(', ') : String(v)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function AIProposalCard({ text, onAction, userRole }: { text: any; onAction: () => void; userRole: string }) {
  const [comment, setComment] = useState('');
  const [updatedImpact, setUpdatedImpact] = useState<any>(null);
  const [simulation, setSimulation] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 6000);
  };

  const impact = updatedImpact || (text.impact_fields ? JSON.parse(text.impact_fields) : {});
  
  const runSimulation = async () => {
    setIsSimulating(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:3001/api/legal/texts/${text.id}/simulate`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Simulation failed');
      const d = await res.json();
      setSimulation(d);
    } catch (e: any) {
      showToast('error', 'Erreur lors de la simulation. Vérifiez la connexion au serveur.');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleApprove = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:3001/api/legal/texts/${text.id}/approve`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          comment, 
          updated_impact: userRole === 'Comptable' ? impact : undefined 
        })
      });
      if (res.ok) {
        const isAdmin = userRole === 'Admin';
        showToast('success', isAdmin
          ? '✅ Décret intégré au moteur de paie LAWNOVA avec succès !'
          : '✅ Validation transmise à l\'étape suivante avec succès.');
        setTimeout(() => onAction(), 1500);
      } else {
        const err = await res.json();
        showToast('error', `❌ Erreur : ${err.error}`);
      }
    } catch (e: any) {
      showToast('error', 'Erreur réseau. Le serveur est-il démarré ?');
    }
  };

  const handleReject = async () => {
    if (!comment.trim()) {
      showToast('error', 'Veuillez saisir un motif de rejet avant de continuer.');
      return;
    }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:3001/api/legal/texts/${text.id}/reject`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ comment })
      });
      if (res.ok) {
        showToast('success', 'Dossier rejeté. Le texte a été marqué comme non conforme.');
        setTimeout(() => onAction(), 1500);
      } else {
        const err = await res.json();
        showToast('error', `❌ Erreur : ${err.error}`);
      }
    } catch (e: any) {
      showToast('error', 'Erreur réseau.');
    }
  };

  const currentStage = text.approval_stage || 'ANALYZED';
  const canApprove = (userRole === 'RH' && currentStage === 'ANALYZED') ||
                     (userRole === 'Comptable' && currentStage === 'RH_APPROVED') ||
                     (userRole.includes('Admin') && currentStage === 'COMPTABLE_APPROVED');

  const steps = [
    { id: 'ANALYZED', label: 'Détection IA', date: text.created_at },
    { id: 'RH_APPROVED', label: 'RH (Pertinence)', date: text.rh_approved_at, user: text.rh_user_id },
    { id: 'COMPTABLE_APPROVED', label: 'Comptable (Chiffres)', date: text.comptable_approved_at, user: text.comptable_user_id },
    { id: 'INTEGRATED', label: 'Admin (Intégration)', date: text.admin_approved_at, user: text.admin_user_id }
  ];

  const getStepStatus = (id: string) => {
    const order = ['ANALYZED', 'RH_APPROVED', 'COMPTABLE_APPROVED', 'INTEGRATED'];
    const currentIdx = order.indexOf(currentStage);
    const stepIdx = order.indexOf(id);
    if (stepIdx < currentIdx || currentStage === 'INTEGRATED') return 'completed';
    if (stepIdx === currentIdx) return 'active';
    return 'pending';
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] shadow-2xl relative overflow-hidden group mb-8">
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-transparent to-rose-500/10 opacity-50"></div>
      <div className="p-8 relative z-10">
        
        {/* Toast Notification */}
        {toast && (
          <div className={`mb-6 p-4 rounded-2xl border flex items-center gap-3 text-sm font-bold animate-in slide-in-from-top-2 duration-300 ${
            toast.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}>
            {toast.type === 'success' ? <CheckCircle size={18} /> : <XCircle size={18} />}
            <span className="flex-1">{toast.message}</span>
            <button onClick={() => setToast(null)} className="opacity-50 hover:opacity-100 transition-opacity">×</button>
          </div>
        )}

        {/* Header Workflow */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border transition-all shadow-lg ${currentStage === 'INTEGRATED' ? 'bg-emerald-500 border-emerald-400 rotate-0' : 'bg-slate-800 border-slate-700 group-hover:rotate-6'}`}>
              <Brain className={currentStage === 'INTEGRATED' ? 'text-white' : 'text-emerald-400'} size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest border border-emerald-500/30 flex items-center gap-1">
                  <Sparkles size={10} /> Agent LAWNOVA v2
                </span>
                <span className="text-slate-500 text-[10px] font-black uppercase tracking-widest">• Dossier #{text.id}</span>
              </div>
              <h3 className="text-2xl font-black text-white">{text.title_fr}</h3>
              <p className="text-slate-400 text-sm font-mono mt-1 flex items-center gap-4">
                <span>{text.ref_decret} — Applicable : <span className={new Date(text.effective_date) < new Date(Date.now() + 7*24*60*60*1000) ? "text-rose-400 font-black animate-pulse" : "text-emerald-400"}>{text.effective_date}</span></span>
                {text.source_url && (
                  <a href={text.source_url} target="_blank" rel="noreferrer" className="text-emerald-400 hover:text-emerald-300 font-black uppercase text-[10px] flex items-center gap-1 border-b border-emerald-400/30 pb-0.5 transition-all">
                    <ExternalLink size={12} /> Voir Source JORADP
                  </a>
                )}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-2xl border border-slate-700 overflow-hidden">
            {steps.map((s, idx) => {
              const status = getStepStatus(s.id);
              return (
                <div key={s.id} className="flex items-center">
                  <div className={`flex flex-col items-center px-4 py-2 rounded-xl transition-all ${status === 'active' ? 'bg-emerald-500 text-white shadow-lg' : status === 'completed' ? 'text-emerald-400' : 'text-slate-500'}`}>
                    <span className="text-[9px] font-black uppercase tracking-tighter opacity-70">{s.label}</span>
                    {status === 'completed' ? <CheckCircle size={14} className="mt-0.5" /> : status === 'active' ? <RefreshCw size={14} className="mt-0.5 animate-spin-slow" /> : <div className="w-3.5 h-3.5 rounded-full border border-current mt-0.5" />}
                  </div>
                  {idx < steps.length - 1 && <div className="w-4 h-[1px] bg-slate-700" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Content Tabs area */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left panel : IA Analysis */}
          <div className="space-y-6">
            <div className="bg-slate-800/40 border border-slate-700/50 p-6 rounded-3xl relative">
              <div className="absolute -top-3 left-6 bg-slate-800 border border-slate-700 px-3 py-1 rounded-full text-[10px] font-black text-slate-300 uppercase tracking-widest flex items-center gap-2">
                <Brain size={14} className="text-emerald-400" /> Analyse IA & Impacts
              </div>
              <div className="mt-4 p-4 bg-emerald-500/5 rounded-2xl border border-emerald-500/10 mb-4">
                <div className="flex items-start gap-3">
                   <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                     <Sparkles size={16} />
                   </div>
                   <div>
                     <p className="text-emerald-50/90 text-sm leading-relaxed font-medium animate-in fade-in slide-in-from-left-2 duration-1000">
                       {text.summary_fr || "Cette mesure modifie les paramètres de paie conformément au décret cité. L'IA Lawnova analyse l'impact sur votre structure salariale."}
                     </p>
                     <div className="mt-4 flex flex-wrap items-center gap-2">
                       <span className="bg-slate-700/50 text-slate-300 text-[10px] font-bold px-2 py-1 rounded-md border border-slate-600 uppercase tracking-tighter">Interprétation IA</span>
                       <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-bold px-2 py-1 rounded-md border border-emerald-500/20 uppercase tracking-tighter">Expertise Métier</span>
                       <span className="ml-auto text-[8px] font-black text-slate-500 uppercase tracking-widest opacity-50">Lawnova AI Engine v2.6</span>
                     </div>
                   </div>
                </div>
              </div>
              
              <ImpactPanel 
                raw={text.impact_fields} 
                isEditable={userRole === 'Comptable' && currentStage === 'RH_APPROVED'}
                onChange={setUpdatedImpact}
              />
            </div>

            {/* Simulation Block */}
            <div className="bg-slate-800/40 border border-emerald-500/20 p-6 rounded-3xl relative">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
                  <LayoutDashboard size={16} className="text-emerald-400" /> Simulation de Paie (Rule 3)
                </h4>
                <button 
                  onClick={runSimulation}
                  disabled={isSimulating}
                  className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-lg text-xs font-bold border border-emerald-500/30 flex items-center gap-2 transition-all active:scale-95"
                >
                  {isSimulating ? <RefreshCw size={12} className="animate-spin" /> : <Sparkles size={12} />}
                  Lancer Test
                </button>
              </div>

              {simulation ? (
                <>
                  <div className="flex items-center gap-6">
                    <div className="flex-1 p-3 bg-slate-900 rounded-2xl border border-slate-700 text-center">
                      <span className="text-[9px] font-black text-slate-500 uppercase block mb-1">Moyenne Avant</span>
                      <span className="text-xl font-bold text-slate-400 line-through">45,000 DA</span>
                    </div>
                    <ArrowRight className="text-slate-600" />
                    <div className={`flex-1 p-3 rounded-2xl border text-center shadow-lg transition-all ${simulation.status === 'ANOMALIE' ? 'bg-rose-500/10 border-rose-500/30' : 'bg-emerald-500/10 border-emerald-500/30'}`}>
                      <span className={`text-[9px] font-black uppercase block mb-1 ${simulation.status === 'ANOMALIE' ? 'text-rose-500' : 'text-emerald-500'}`}>Moyenne Après</span>
                      <span className={`text-xl font-black ${simulation.status === 'ANOMALIE' ? 'text-rose-400' : 'text-emerald-400'}`}>{simulation.after?.toLocaleString()} DA</span>
                    </div>
                  </div>
                  {simulation.impactedCount !== undefined && (
                    <div className="mt-4 flex justify-center">
                      <span className="bg-slate-800 text-emerald-400 text-[10px] font-bold px-3 py-1 rounded-full border border-slate-700">
                        {simulation.impactedCount} salariés impactés par cette mesure
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-6 text-slate-500 text-xs italic">
                  Aucune simulation générée. Cliquez sur "Lancer Test" pour vérifier l'intégrité du calcul.
                </div>
              )}
            </div>
          </div>

          {/* Right panel : Decision Room */}
          <div className="bg-slate-800/60 p-6 rounded-[2rem] border border-slate-700 flex flex-col justify-between">
            <div>
              <h4 className="text-sm font-black text-white uppercase tracking-widest mb-4 flex items-center gap-2">
                <Shield size={16} className="text-emerald-400" /> Salle de Décision
              </h4>
              <div className="space-y-4 mb-6">
                {/* Historique de validation */}
                {text.rh_comment && (
                  <div className="bg-slate-900/50 p-3 rounded-2xl border-l-4 border-emerald-500">
                    <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-1">
                      <span>Avis RH</span>
                      <span>{text.rh_approved_at?.split('T')[0]}</span>
                    </div>
                    <p className="text-sm text-slate-300 italic">"{text.rh_comment}"</p>
                  </div>
                )}
                {text.comptable_comment && (
                  <div className="bg-slate-900/50 p-3 rounded-2xl border-l-4 border-blue-500">
                    <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-1">
                      <span>Avis Comptabilité</span>
                      <span>{text.comptable_approved_at?.split('T')[0]}</span>
                    </div>
                    <p className="text-sm text-slate-300 italic">"{text.comptable_comment}"</p>
                  </div>
                )}
              </div>

              {currentStage !== 'INTEGRATED' && (
                <div className="space-y-3">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Commentaires de validation ({userRole})</label>
                  <textarea 
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={canApprove ? "Saisissez votre avis technique ici..." : "En attente du rôle précédent..."}
                    disabled={!canApprove}
                    className="w-full bg-slate-900 border border-slate-700 rounded-2xl p-4 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed min-h-[100px]"
                  />
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-slate-700 flex flex-col sm:flex-row gap-3 mt-auto">
              {currentStage === 'INTEGRATED' ? (
                <div className="w-full bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-2xl flex items-center gap-3 text-emerald-400 shadow-inner">
                  <CheckCircle size={24} />
                  <div className="flex flex-col text-xs">
                    <span className="font-black uppercase tracking-widest">DOSSIER INTÉGRÉ</span>
                    <span>Modifié automatiquement le {text.admin_approved_at?.split('T')[0]} par Admin.</span>
                  </div>
                </div>
              ) : (
                <>
                  <button 
                    onClick={handleReject}
                    disabled={!canApprove}
                    className="flex-[1] px-6 py-3 bg-slate-800 hover:bg-rose-900/30 hover:border-rose-700 text-slate-300 hover:text-rose-300 font-bold rounded-2xl border border-slate-700 flex items-center justify-center gap-2 transition-all disabled:opacity-30 disabled:cursor-not-allowed active:scale-95"
                  >
                    <XCircle size={18} /> Rejeter
                  </button>
                  <button 
                    onClick={handleApprove}
                    disabled={!canApprove}
                    className={`flex-[2] px-6 py-3 font-black rounded-2xl flex items-center justify-center gap-2 transition-all shadow-xl active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed ${userRole === 'Admin' ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-900/40' : 'bg-white text-slate-900 hover:bg-slate-100 shadow-white/10'}`}
                  >
                    {userRole === 'Admin' ? <><Shield size={18} /> Intégrer au Moteur</> : <><CheckCircle size={18} /> Approuver l'Étape</>}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LegalWatch() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [data, setData] = useState<any>({ total: 0, categories: {}, recent: [] });
  const [notifications, setNotifications] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState('');
  const [allTexts, setAllTexts] = useState<any[]>([]);
  const [expandedId, setExpandedId] = useState<string | number | null>(null);
  const [aiProposals, setAiProposals] = useState<any[]>([]);

  const toggleExpand = (id: string | number) => setExpandedId(prev => prev === id ? null : id);
  
  const fallbackTexts = [
    { id: '1', ref_decret: 'Décret n° 21-137', date_texte: '2021-04-07', objet: 'SNMG - 20 000 DA', contenu_ar: 'يحدد الأجر الوطني الأدنى المضمون بـ 20.000 دج', source_url: 'https://www.joradp.dz/FTP/jo-arabe/2021/A2021026.pdf', impact_fields: '{"CONST_SNMG_MENSUEL": 20000}', module_id: 'Salaires' },
    { id: '2', ref_decret: 'Loi n° 24-08', date_texte: '2024-12-24', objet: 'Loi de finances 2025', contenu_ar: 'قانون المالية لسنة 2025', source_url: 'https://www.joradp.dz/FTP/jo-arabe/2024/A2024084.pdf', impact_fields: '{"abattements": "2025"}', module_id: 'Salaires', is_important: 1 }
  ];

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const rawRole = user.role || '';
    // Normalize role (removing prefixes like "Responsable", "Service", "Directeur" etc.)
    const normalized = rawRole.replace(/Service |Responsable |Chef de |Directeur | /g, '');
    setUserRole(normalized);
    
    fetchData();
    fetchAll();
    fetchNotifications();
  }, [searchParams]);

  const fetchAll = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:3001/api/legal/texts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const d = await res.json();
      const texts = Array.isArray(d) ? d : [];
      setAllTexts(texts);
      // Show in validation queue: new AI proposals (stage is set but NOT yet integrated)
      setAiProposals(texts.filter((t: any) => t.approval_stage && t.approval_stage !== 'INTEGRATED'));
    } catch (e) {
      console.error(e);
    }
  };

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:3001/api/legal/dashboard', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const d = await res.json();
      if (res.ok) {
        setData({
          total: d.total || 0,
          categories: d.categories || {},
          recent: d.recent || []
        });
      }
      setLoading(false);
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:3001/api/legal/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const d = await res.json();
      if (res.ok) setNotifications(Array.isArray(d) ? d : []);
    } catch (e) { console.error(e); }
  };

  const triggerMockDetection = async () => {
    const token = localStorage.getItem('token');
    await fetch('http://localhost:3001/api/legal/propose', {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title_fr: "Revalorisation du Point Indiciaire",
        ref_decret: "Arrêté n° 23-218",
        effective_date: "2026-05-01",
        impact_fields: { VALEUR_POINT_INDICIAIRE: 50 }
      })
    });
    fetchAll();
    fetchNotifications();
  };

  const categoryTiles = [
    { id: 'Salaires', name: t('legal.categories.salaries'), icon: FileText, color: 'bg-emerald-500' },
    { id: 'Retraite', name: t('legal.categories.retirement'), icon: Shield, color: 'bg-blue-500' },
    { id: 'Missions', name: t('missions.title'), icon: ArrowRight, color: 'bg-slate-700' },
  ];

  if (loading && (!data.recent || !data.recent.length)) {
    return <div className="p-8 text-center text-slate-500">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-8 rounded-[3rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Scale size={300} />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="bg-emerald-500 text-white px-3 py-1 rounded-full text-[10px] font-black tracking-widest">AGENT IA LAWNOVA</span>
              <span className="text-emerald-400 font-bold text-sm flex items-center gap-1">
                <Shield size={16} /> Validation Critique Active
              </span>
            </div>
            <h1 className="text-5xl font-black mb-3 leading-tight tracking-tighter">
              Observatoire Réglementaire
            </h1>
            <p className="text-slate-300 max-w-2xl text-lg font-medium">
              Veille JORADP autonome. Analyse d'impact automatisée pour la paie et la gestion RH.
            </p>
          </div>
          
          <div className="flex gap-3">
            {userRole.includes('Admin') && (
              <button 
                onClick={triggerMockDetection}
                className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-4 rounded-3xl font-black transition-all shadow-xl shadow-emerald-500/20 active:scale-95 flex items-center gap-3"
              >
                <Brain size={24} /> SIMULER DÉTECTION
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Validation Queue (AI Proposals) */}
        <div className="lg:col-span-3 space-y-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
              <Sparkles className="text-emerald-500" /> 
              File d'Attente de Validation 
              <span className="bg-slate-200 text-slate-600 text-xs px-2 py-1 rounded-lg">{aiProposals.length}</span>
            </h2>
          </div>

          {aiProposals.length === 0 ? (
            <div className="bg-slate-100 border-2 border-dashed border-slate-200 p-12 rounded-[2.5rem] text-center text-slate-400">
              <CheckCircle className="mx-auto mb-4 opacity-20" size={64} />
              <p className="font-bold">Aucune proposition en attente de validation.</p>
              <p className="text-sm">L'IA est en veille sur JORADP...</p>
            </div>
          ) : (
            aiProposals.map(proposal => (
              <AIProposalCard 
                key={proposal.id} 
                text={proposal} 
                userRole={userRole} 
                onAction={() => { fetchAll(); fetchNotifications(); }} 
              />
            ))
          )}

          {/* Library Section */}
          <div className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100">
            <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-3">
               <BookOpen className="text-emerald-600" /> Bibliothèque Officielle
               <span className="bg-slate-100 text-slate-500 text-xs px-2 py-1 rounded-lg font-mono">
                 {allTexts.filter(t => !t.approval_stage || t.approval_stage === 'INTEGRATED').length} textes
               </span>
            </h3>
            <div className="space-y-3">
              {allTexts
                .filter((t: any) => !t.approval_stage || t.approval_stage === 'INTEGRATED')
                .map((text: any) => (
                <div key={text.id} className="p-4 border border-slate-100 rounded-2xl hover:bg-slate-50 transition-all flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${text.approval_stage === 'INTEGRATED' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400 group-hover:bg-emerald-100 group-hover:text-emerald-600'}`}>
                      <FileText size={20} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-800">{text.objet || text.title_fr}</h4>
                        {text.approval_stage === 'INTEGRATED' && (
                          <span className="bg-emerald-100 text-emerald-700 text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest flex items-center gap-1">
                            <CheckCircle size={9} /> Via Agent IA
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-mono mb-1">{text.ref_decret} • {text.date_texte || text.publication_date}</p>
                      {text.summary_fr && (
                        <p className="text-[10px] text-slate-400 leading-tight italic line-clamp-2 mt-1">
                          <Sparkles size={10} className="inline mr-1 text-emerald-400/50" />
                          {text.summary_fr}
                        </p>
                      )}
                    </div>
                  </div>
                  {text.source_url ? (
                    <a href={text.source_url} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-emerald-500 transition-colors">
                      <ExternalLink size={20} />
                    </a>
                  ) : (
                    <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center text-slate-200">
                      <ExternalLink size={16} />
                    </div>
                  )}
                </div>
              ))}
              {allTexts.filter((t: any) => !t.approval_stage || t.approval_stage === 'INTEGRATED').length === 0 && (
                <p className="text-center text-slate-400 italic text-sm py-8">Aucun texte dans la bibliothèque.</p>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Notifications Panel */}
          <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100">
            <h3 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
              <Bell className="text-rose-500" /> Alertes Urgent
            </h3>
            <div className="space-y-3">
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-400 italic">Aucune alerte urgente.</p>
              ) : (
                notifications.map(n => (
                  <div key={n.id} className="bg-rose-50 border border-rose-100 p-4 rounded-2xl shadow-sm">
                    <h4 className="text-xs font-black text-rose-800 uppercase mb-1">{n.title}</h4>
                    <p className="text-[10px] text-rose-600 leading-tight mb-2">{n.message}</p>
                    <button onClick={() => fetchNotifications()} className="text-[10px] font-bold text-rose-400 hover:text-rose-800">MARQUER LU</button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Audit Trail (Inspector View) */}
          <div className="bg-slate-900 p-6 rounded-[2.5rem] shadow-xl text-white">
            <h3 className="text-lg font-black mb-4 flex items-center gap-2">
              <Scale className="text-amber-400" /> Journal d'Audit
            </h3>
            <div className="space-y-4 opacity-80">
              <div className="border-l-2 border-slate-700 pl-4 py-1">
                <span className="text-[9px] font-black text-slate-500 uppercase block">Aujourd'hui</span>
                <p className="text-[10px] font-bold">Synchronisation JORADP automatique réussie.</p>
              </div>
              <div className="border-l-2 border-emerald-500 pl-4 py-1">
                <span className="text-[9px] font-black text-slate-500 uppercase block">Hier</span>
                <p className="text-[10px] font-bold text-emerald-400">Intégration SNMG (25,000 DA) par Admin.</p>
              </div>
            </div>
            <button className="w-full mt-6 py-3 bg-white/10 hover:bg-white/20 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">
              Voir tout l'historique
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
