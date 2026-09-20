import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, User, ShieldCheck, ChevronRight, UserCircle, Briefcase } from 'lucide-react';

const TEST_ACCOUNTS = [
  { role: 'Admin',      username: 'admin@lawnova.dz',    password: 'Admin@2026',      color: 'bg-red-500', mode: 'admin', key: 'Admin' },
  { role: 'RH',         username: 'rh@lawnova.dz',       password: 'RH@2026',         color: 'bg-blue-500', mode: 'admin', key: 'RH' },
  { role: 'Comptable', username: 'comptable@lawnova.dz', password: 'Comptable@2026',  color: 'bg-purple-500', mode: 'admin', key: 'Comptable' },
  { role: 'Manager',   username: 'manager@lawnova.dz',   password: 'Manager@2026',    color: 'bg-amber-500', mode: 'admin', key: 'Manager' },
  { role: 'Trésorier',   username: 'tresorier@lawnova.dz', password: 'Tresorier@2026',  color: 'bg-emerald-600', mode: 'admin', key: 'Trésorier' },
  { role: 'Auditeur',    username: 'auditeur@lawnova.dz',  password: 'Auditeur@2026',   color: 'bg-orange-600', mode: 'admin', key: 'Auditeur' },
  { role: 'Inspecteur',  username: 'inspecteur@lawnova.dz',password: 'Inspecteur@2026', color: 'bg-gray-600',   mode: 'admin', key: 'Inspecteur' },
  { role: 'Salarié',    nom: 'Boudiaf', prenom: 'Mohamed', password: 'BOUDIAF@2026',    color: 'bg-green-500', mode: 'salarie', key: 'Salarié' },
];

export default function Login({ setUser }: { setUser: (u: any) => void }) {
  const isDemoMode = ((import.meta as any).env?.VITE_DEMO_MODE === 'true');
  const [mode, setMode] = useState<'admin' | 'salarie'>('admin');
  const [username, setUsername] = useState('');
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = mode === 'admin' 
        ? (isDemoMode ? { username } : { username, password })
        : (isDemoMode ? { nom, prenom } : { nom, prenom, password });
        
      const { data } = await axios.post('/api/auth/login', payload);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || t('common.failed_connection'));
    } finally { setLoading(false); }
  };

  const quickLogin = async (acc: any) => {
    setMode(acc.mode);
    let payload: any = {};
    if (acc.mode === 'admin') {
      setUsername(acc.username);
      payload = { username: acc.username };
    } else {
      setNom(acc.nom);
      setPrenom(acc.prenom);
      payload = { nom: acc.nom, prenom: acc.prenom };
    }

    if (isDemoMode) {
      setLoading(true);
      setError('');
      try {
        const { data } = await axios.post('/api/auth/login', payload);
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
        navigate('/');
      } catch (err: any) {
        setError(err.response?.data?.error || t('common.failed_connection'));
      } finally { setLoading(false); }
    } else {
      setPassword(acc.password);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-stretch bg-slate-50 overflow-hidden">
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-[#0a5c45] p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0a5c45] to-[#063b2c]"></div>
        <div className="relative">
          <div className="mb-6"><img src="/logo.png" alt="LAWNOVA" className="h-[120px] w-auto object-contain" /></div>
          <h1 className="text-5xl font-black text-white tracking-tight uppercase">LAWNOVA</h1>
          <p className="text-white/40 text-sm mt-1 uppercase tracking-widest font-black">{t('common.republic') || 'République Algérienne'}</p>
        </div>
        <div className="relative space-y-2 max-h-[50vh] overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-white/20">
          <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mb-2">{t('common.demo_accounts') || 'Comptes de démonstration'}</p>
          {TEST_ACCOUNTS.map(acc => (
            <button key={acc.role} onClick={() => quickLogin(acc)}
              className="w-full flex items-center gap-3 p-2 bg-white/5 hover:bg-white/10 rounded-xl transition border border-white/5 text-left">
              <span className={`w-8 h-8 ${acc.color} rounded-lg flex items-center justify-center text-white font-black text-[10px]`}>{acc.role[0]}</span>
              <div className="flex-1 min-w-0">
                <div className="text-white font-bold text-[11px] truncate">
                  {acc.mode === 'admin' ? acc.username : `${acc.nom} ${acc.prenom}`}
                </div>
                <div className="text-white/40 text-[9px] font-black uppercase tracking-widest">{t(`roles.${acc.key || acc.role}`)}</div>
              </div>
              <ChevronRight size={12} className="text-white/20" />
            </button>
          ))}
        </div>
        <div className="relative"><p className="text-white/30 text-[10px] font-bold uppercase tracking-widest">{t('common.full_republic_name') || 'République Algérienne Démocratique et Populaire'}</p></div>
      </div>
      <div className="flex-1 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <img src="/logo.png" alt="LAWNOVA" className="h-[80px] w-auto object-contain mx-auto mb-4" />
            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">LAWNOVA</h2>
            <p className="text-slate-500 text-sm font-medium">{t('common.portal_subtitle') || "Portail d'Administration Performante"}</p>
          </div>

          <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-8">
             <button 
               onClick={() => setMode('admin')}
               className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs transition-all ${mode === 'admin' ? 'bg-[#0a5c45] text-white shadow-lg' : 'text-slate-500 hover:bg-slate-200'}`}>
               <Briefcase size={14}/> {t('common.admin_access')}
             </button>
             <button 
               onClick={() => setMode('salarie')}
               className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs transition-all ${mode === 'salarie' ? 'bg-[#0a5c45] text-white shadow-lg' : 'text-slate-500 hover:bg-slate-200'}`}>
               <UserCircle size={14}/> {t('common.employee_access')}
             </button>
          </div>

          {error && <div className="mb-5 p-4 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-bold flex items-center gap-2"><span>⚠️</span> {error}</div>}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'admin' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">{t('common.unique_id') || 'Identifiant unique'}</label>
                <div className="relative">
                  <User size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="block w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0a5c45] focus:border-transparent outline-none font-bold" placeholder={t('common.identifiant') || "Identifiant"} required={mode === 'admin'} />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 animate-in slide-in-from-right-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-tighter">{t('common.your_last_name') || 'Votre NOM'}</label>
                  <input type="text" value={nom} onChange={e => setNom(e.target.value)} className="block w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0a5c45] focus:border-transparent outline-none font-bold placeholder:italic" placeholder={t('common.last_name_placeholder') || "Ex: NOM"} required={mode === 'salarie'} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-tighter">{t('common.your_first_name') || 'Votre PRÉNOM'}</label>
                  <input type="text" value={prenom} onChange={e => setPrenom(e.target.value)} className="block w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0a5c45] focus:border-transparent outline-none font-bold placeholder:italic" placeholder={t('common.first_name_placeholder') || "Ex: Prénom"} required={mode === 'salarie'} />
                </div>
              </div>
            )}
            
            {!isDemoMode && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">{t('common.password')}</label>
                <div className="relative">
                  <Lock size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="block w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0a5c45] focus:border-transparent outline-none font-bold" placeholder="••••••••••••" required={!isDemoMode} />
                </div>
                <p className="mt-1.5 text-[9px] text-slate-400 font-bold italic">💡 {t('common.default_pass_hint') || 'Par défaut: VOTRENOM@2026 (en majuscules)'}</p>
              </div>
            )}
            
            <button type="submit" disabled={loading} className="w-full bg-[#0a5c45] text-white font-black py-4 rounded-xl shadow-lg shadow-[#0a5c45]/20 hover:bg-[#084836] transition-all flex items-center justify-center gap-2">
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <ShieldCheck size={18} /> {isDemoMode ? "Entrer dans l'espace démo" : t('common.login_btn')}
                </>
              )}
            </button>
            <div style={{
              marginTop: "28px",
              paddingTop: "20px",
              borderTop: "1px solid rgba(255, 255, 255, 0.08)",
              textAlign: "center"
            }}>
              <p style={{
                fontFamily: "'Cormorant Garamond', 'Playfair Display', 'Georgia', serif",
                fontWeight: 300,
                fontStyle: "italic",
                fontSize: "12px",
                lineHeight: "1.6",
                color: "rgba(255, 255, 255, 0.45)",
                letterSpacing: "0.025em",
                margin: 0
              }}>
                LAWNOVA : L&apos;ERP RH de référence pour la performance<br/>
                de l&apos;administration publique algérienne.
              </p>
            </div>
          </form>
          <p className="mt-8 text-center text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]">LAWNOVA v3.0 — {t('common.excellence_footer') || 'Excellence Administrative'}</p>
        </div>
      </div>
    </div>
  );
}
