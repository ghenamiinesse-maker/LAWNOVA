import React, { useState, useRef } from 'react';
import { 
  User, 
  Briefcase, 
  Laptop, 
  CreditCard, 
  Shield, 
  ChevronRight, 
  CheckCircle,
  FileText,
  Mail,
  Copy,
  Download,
  X
} from 'lucide-react';
import { onboardingOrchestrator, OnboardingData } from '../services/onboardingOrchestrator';
import { OnboardingStep } from '../components/OnboardingStep';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * PAGE ONBOARDING ZÉRO-CLIC (Pilier 2)
 * Flux unifié pour le recrutement et l'intégration IT/Bancaire.
 */
const OnboardingWizard: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [onboardingFinished, setOnboardingFinished] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMsg, setProgressMsg] = useState('');
  const contractRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState<OnboardingData>({
    lastName: '', firstName: '', nif: '', numSS: '',
    title: '', department: '', hireDate: '', salaryBrut: 0,
    equipment: { laptop: true, phone: false, softwareAccess: ['LAWNOVA', 'Microsoft 365'] },
    rib: '', bankName: '',
    emailPro: '', role: 'Salarié'
  });

  const handleProcess = async () => {
    setLoading(true);
    try {
      await onboardingOrchestrator.processOnboarding(formData, (msg, prog) => {
        setProgressMsg(msg);
        setProgress(prog);
      });
      setOnboardingFinished(true);
    } catch (err) {
      alert('Erreur lors de l\'onboarding');
    } finally {
      setLoading(false);
    }
  };

  const generateContractPDF = async () => {
    if (!contractRef.current) return;
    const canvas = await html2canvas(contractRef.current);
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`Contrat_${formData.lastName}_${formData.firstName}.pdf`);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-12 animate-in fade-in zoom-in-95 duration-700">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-5xl font-black text-slate-900 tracking-tight flex items-center justify-center gap-4">
          Onboarding <span className="text-primary-600 italic">Zéro-Clic</span>
        </h1>
        <p className="text-slate-400 font-bold uppercase tracking-[0.3em] text-[10px]">
          Unified Data Flow & System Integration
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-12">
        {/* Sidebar Progress */}
        <div className="xl:col-span-1 space-y-6">
          <div className="bg-white rounded-[3rem] p-8 border border-slate-100 shadow-xl space-y-2">
            <OnboardingStep 
              stepNumber={1} 
              title="Profil RH" 
              description="Identité & Contrat" 
              status={currentStep > 1 ? 'completed' : 'active'} 
            />
            <OnboardingStep 
              stepNumber={2} 
              title="Logistique IT" 
              description="Équipement & Logiciels" 
              status={currentStep > 2 ? 'completed' : currentStep === 2 ? 'active' : 'pending'} 
            />
            <OnboardingStep 
              stepNumber={3} 
              title="Finance" 
              description="Compte Bancaire & Paie" 
              status={currentStep > 3 ? 'completed' : currentStep === 3 ? 'active' : 'pending'} 
            />
          </div>

          <div className="bg-slate-900 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden group">
             <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary-600/20 blur-[60px] rounded-full"></div>
             <Shield className="mb-6 opacity-40" size={32} />
             <h4 className="text-sm font-black uppercase tracking-widest mb-4 leading-relaxed">Conformité Sécurisée</h4>
             <p className="text-[10px] font-medium text-white/40 leading-relaxed uppercase tracking-widest">
                Toutes les données sont chiffrées et conformes à la protection des données personnelles (Algérie).
             </p>
          </div>
        </div>

        {/* Main Form Area */}
        <div className="xl:col-span-3 bg-white rounded-[4rem] p-12 border border-slate-100 shadow-2xl space-y-12">
          {/* Progress Bar Top */}
          <div className="w-full h-1.5 bg-slate-50 rounded-full overflow-hidden">
             <div 
               className="h-full bg-primary-500 transition-all duration-700"
               style={{ width: `${(currentStep / 3) * 100}%` }}
             ></div>
          </div>

          {/* Form Sections */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
            {currentStep === 1 && (
              <>
                <SectionHeader icon={<User size={18}/>} title="Identité de l'Agent" />
                <Input label="NOM" value={formData.lastName} onChange={v => setFormData({...formData, lastName: v})} placeholder="Ex: BOUGRINE" />
                <Input label="PRÉNOM" value={formData.firstName} onChange={v => setFormData({...formData, firstName: v})} placeholder="Ex: Lotfi" />
                <Input label="NIF (Numéro Identification Fiscale)" value={formData.nif} onChange={v => setFormData({...formData, nif: v})} />
                <Input label="N° SÉCURITÉ SOCIALE" value={formData.numSS} onChange={v => setFormData({...formData, numSS: v})} />
                
                <div className="md:col-span-2"><SectionHeader icon={<Briefcase size={18}/>} title="Affectation Professionnelle" /></div>
                <Input label="INTITULÉ DU POSTE" value={formData.title} onChange={v => setFormData({...formData, title: v})} />
                <Select label="DÉPARTEMENT" value={formData.department} options={['RH', 'Comptabilité', 'Technique', 'Administration']} onChange={v => setFormData({...formData, department: v})} />
                <Input type="date" label="DATE D'EMBAUCHE" value={formData.hireDate} onChange={v => setFormData({...formData, hireDate: v})} />
                <Input type="number" label="SALAIRE BRUT (DZD)" value={formData.salaryBrut.toString()} onChange={v => setFormData({...formData, salaryBrut: +v})} />
              </>
            )}

            {currentStep === 2 && (
              <>
                <SectionHeader icon={<Laptop size={18}/>} title="Configuration IT" />
                <Checkbox label="Ordinateur Portable (MacBook/Dell)" checked={formData.equipment.laptop} onChange={v => setFormData({...formData, equipment: {...formData.equipment, laptop: v}})} />
                <Checkbox label="Téléphone Mobile Professionnel" checked={formData.equipment.phone} onChange={v => setFormData({...formData, equipment: {...formData.equipment, phone: v}})} />
                
                <div className="md:col-span-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 block">Logiciels & Accès</label>
                  <div className="flex flex-wrap gap-3">
                    {['LAWNOVA ERP', 'Microsoft 365', 'Slack', 'Jira', 'VPN'].map(app => (
                      <span key={app} className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600">
                        {app}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-2"><SectionHeader icon={<Shield size={18}/>} title="Accès Système" /></div>
                <Input label="EMAIL PROFESSIONNEL" value={formData.emailPro} onChange={v => setFormData({...formData, emailPro: v})} placeholder="l.bougrine@lawnova.dz" />
                <Select label="RÔLE APPLICATIF" value={formData.role} options={['Admin', 'RH', 'Comptable', 'Salarié']} onChange={v => setFormData({...formData, role: v})} />
              </>
            )}

            {currentStep === 3 && (
              <>
                <div className="md:col-span-2"><SectionHeader icon={<CreditCard size={18}/>} title="Coordonnées Bancaires" /></div>
                <div className="md:col-span-2">
                  <Input label="RIB / CCP NUMÉRO (20 CHIFFRES)" value={formData.rib} onChange={v => setFormData({...formData, rib: v})} />
                </div>
                <Input label="NOM DE LA BANQUE" value={formData.bankName} onChange={v => setFormData({...formData, bankName: v})} placeholder="Ex: BEA, BDL, Algérie Poste" />
                
                <div className="md:col-span-2 bg-primary-50 p-8 rounded-[2.5rem] border border-primary-100 flex items-start gap-6">
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-primary-600 shadow-sm">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h5 className="font-black text-slate-900 mb-1">Résumé Administratif</h5>
                    <p className="text-xs font-medium text-slate-500 leading-relaxed">
                      L'agent sera automatiquement intégré au **Folio 901** (Permanent) avec un salaire brut de **{formData.salaryBrut.toLocaleString()} DA**.
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between pt-10 border-t border-slate-50">
            <button 
              onClick={() => setCurrentStep(prev => prev - 1)}
              disabled={currentStep === 1 || loading}
              className={`px-10 py-5 rounded-[2rem] font-black text-xs uppercase tracking-widest transition-all ${currentStep === 1 ? 'opacity-0' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
            >
              Retour
            </button>
            
            {currentStep < 3 ? (
              <button 
                onClick={() => setCurrentStep(prev => prev + 1)}
                className="px-10 py-5 bg-slate-900 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-slate-900/20"
              >
                Continuer <ChevronRight size={16} />
              </button>
            ) : (
              <button 
                onClick={handleProcess}
                disabled={loading}
                className="px-12 py-5 bg-primary-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-primary-700 hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-primary-600/30 disabled:opacity-50"
              >
                {loading ? 'Traitement en cours...' : 'Finaliser Onboarding'} <CheckCircle size={18} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* --- SUCCESS MODAL / EMAIL SIMULATION --- */}
      {onboardingFinished && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-2xl z-[500] flex items-center justify-center p-6 bg-animate">
           <div className="bg-white w-full max-w-4xl rounded-[5rem] shadow-[0_0_100px_rgba(37,99,235,0.4)] overflow-hidden flex flex-col items-center p-20 relative animate-in zoom-in-95 duration-700">
              <button onClick={() => setOnboardingFinished(false)} className="absolute top-10 right-10 w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-900 hover:text-white transition-all"><X size={24}/></button>
              
              <div className="w-24 h-24 bg-emerald-50 text-emerald-600 rounded-[3rem] flex items-center justify-center mb-10 shadow-inner">
                <CheckCircle size={48} strokeWidth={3} />
              </div>

              <h2 className="text-4xl font-black text-slate-900 text-center mb-4 italic">Onboarding Réussi !</h2>
              <p className="text-slate-400 text-center font-bold uppercase tracking-widest text-xs mb-12">
                Recrutement orchestré pour {formData.firstName} {formData.lastName}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full mb-12">
                 <div className="p-8 bg-slate-50 rounded-[3rem] border border-slate-100 flex items-center gap-6">
                    <Mail className="text-primary-600" size={24} />
                    <div>
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Email de bienvenue</p>
                       <p className="font-black text-slate-900">{formData.emailPro}</p>
                    </div>
                 </div>
                 <button onClick={() => alert('Lien copié !')} className="p-8 border-2 border-dashed border-slate-200 rounded-[3rem] flex items-center justify-center gap-4 hover:bg-slate-50 transition-all group">
                    <Copy className="text-slate-300 group-hover:text-primary-600" size={24} />
                    <span className="text-xs font-black uppercase text-slate-400 group-hover:text-primary-600">Copier lien d'accès</span>
                 </button>
              </div>

              <div className="w-full flex flex-col sm:flex-row gap-6">
                 <button 
                  onClick={generateContractPDF}
                  className="flex-1 py-6 bg-slate-900 text-white rounded-[2.5rem] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:scale-105 transition-all shadow-xl shadow-slate-900/20"
                 >
                    <Download size={18} /> Télécharger Contrat
                 </button>
                 <button 
                  onClick={() => alert('Impression du pack de bienvenue...')}
                  className="flex-1 py-6 bg-primary-600 text-white rounded-[2.5rem] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:scale-105 transition-all shadow-xl shadow-primary-600/20"
                 >
                    <Zap size={18} /> Imprimer Pack Bienvenue
                 </button>
              </div>

              {/* Hidden Template for PDF Generation */}
              <div className="hidden">
                 <div ref={contractRef} className="p-20 bg-white text-slate-900 space-y-10" style={{ width: '800px' }}>
                    <div className="text-center space-y-2 border-b-2 border-slate-900 pb-10">
                       <h1 className="text-4xl font-bold uppercase">Contrat de Travail</h1>
                       <p className="text-sm font-medium">République Algérienne Démocratique et Populaire</p>
                       <p className="text-xl font-bold">LAWNOVA - Administration Système</p>
                    </div>
                    <div className="space-y-6 pt-10">
                       <p>Entre l'employeur **APC Aïn Sefra**, représenté par le service RH,</p>
                       <p>Et le futur agent **{formData.lastName} {formData.firstName}**,</p>
                       <p>Il a été convenu ce qui suit :</p>
                       <div className="pl-10 space-y-4 font-bold">
                          <p>1. Poste : {formData.title}</p>
                          <p>2. Département : {formData.department}</p>
                          <p>3. Date de début : {formData.hireDate}</p>
                          <p>4. Salaire de base : {formData.salaryBrut.toLocaleString()} DA</p>
                       </div>
                       <p className="pt-20">Fait à Aïn Sefra, le {new Date().toLocaleDateString()}</p>
                       <div className="flex justify-between pt-20">
                          <div className="text-center">Le Responsable RH<br/>(Signature)</div>
                          <div className="text-center">L'Agent<br/>(Signature)</div>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* Progress Overlay during loading */}
      {loading && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-xl z-[400] flex flex-col items-center justify-center p-12">
           <div className="w-80 h-3 bg-slate-100 rounded-full overflow-hidden mb-8">
              <div className="h-full bg-primary-600 transition-all duration-300" style={{ width: `${progress}%` }}></div>
           </div>
           <p className="text-xl font-black text-slate-900 italic animate-pulse">{progressMsg}</p>
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-4">Calcul moteur et assignation accès...</p>
        </div>
      )}
    </div>
  );
};

// UI UTILITIES
const SectionHeader: React.FC<{ icon: React.ReactNode; title: string }> = ({ icon, title }) => (
  <div className="flex items-center gap-3 text-primary-600 border-b border-primary-100 pb-4 mb-2">
    {icon}
    <h3 className="text-xs font-black uppercase tracking-[0.2em]">{title}</h3>
  </div>
);

const Input: React.FC<{ label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }> = ({ label, value, onChange, placeholder, type = 'text' }) => (
  <div className="space-y-2">
    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</label>
    <input 
      type={type}
      value={value} 
      onChange={e => onChange(e.target.value)} 
      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold text-slate-700 placeholder:text-slate-300 transition-all"
      placeholder={placeholder}
    />
  </div>
);

const Select: React.FC<{ label: string; value: string; options: string[]; onChange: (v: string) => void }> = ({ label, value, options, onChange }) => (
  <div className="space-y-2">
    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</label>
    <select 
      value={value} 
      onChange={e => onChange(e.target.value)} 
      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold text-slate-700 appearance-none transition-all cursor-pointer"
    >
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  </div>
);

const Checkbox: React.FC<{ label: string; checked: boolean; onChange: (v: boolean) => void }> = ({ label, checked, onChange }) => (
  <button 
    onClick={() => onChange(!checked)}
    className={`p-6 rounded-3xl border transition-all flex items-center justify-between group ${checked ? 'bg-primary-50 border-primary-200' : 'bg-white border-slate-100'}`}
  >
    <span className={`text-[11px] font-black uppercase tracking-widest transition-colors ${checked ? 'text-primary-700' : 'text-slate-400'}`}>{label}</span>
    <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${checked ? 'bg-primary-600 text-white' : 'bg-slate-50 text-slate-200'}`}>
       {checked && <CheckCircle size={18} />}
    </div>
  </button>
);

const Zap: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
);

export default OnboardingWizard;
