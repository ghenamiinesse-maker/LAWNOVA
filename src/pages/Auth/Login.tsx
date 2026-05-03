import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { ShieldCheck, Loader2 } from 'lucide-react';

export default function Login() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Admin@Lawnova2024');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await axios.post('http://localhost:3001/api/auth/login', {
        username,
        password
      });

      login(res.data.token, res.data.user);
      window.location.href = '/'; // React Router or force reload to dashboard
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erreur de connexion au serveur.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex text-left font-['DM_Sans']">
      
      {/* Left Banner */}
      <div className="w-1/2 bg-[#1a4731] flex flex-col justify-center items-center text-white relative overflow-hidden hidden md:flex">
         <div className="absolute top-0 right-0 w-96 h-96 bg-[#d4a853]/10 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3"></div>
         <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#d4a853]/10 rounded-full blur-3xl -translate-x-1/3 translate-y-1/3"></div>
         
         <div className="relative z-10 flex flex-col items-center">
            <div className="w-32 h-32 bg-white flex items-center justify-center rounded-3xl shadow-2xl mb-8">
               <span className="text-6xl font-black font-serif text-[#1a4731]">L</span>
            </div>
            <h1 className="text-5xl font-black font-['Playfair_Display'] tracking-tight mb-2">LAWNOVA</h1>
            <p className="text-emerald-200/80 uppercase tracking-[0.3em] font-black text-sm">Portail RH Élite</p>
         </div>
      </div>

      {/* Right Login Form */}
      <div className="w-full md:w-1/2 flex items-center justify-center bg-slate-50 p-8">
         <div className="w-full max-w-md space-y-10">
            <div className="text-center md:text-left">
               <h2 className="text-3xl font-black text-slate-900 tracking-tight">Accès Sécurisé</h2>
               <p className="text-slate-500 font-bold mt-2">Veuillez vous authentifier pour continuer.</p>
            </div>

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-600 rounded-2xl font-bold flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                 <span>⚠️</span> {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-6">
               <div className="space-y-2">
                 <label className="text-[10px] uppercase tracking-widest font-black text-slate-400 ml-1">Identifiant / Username</label>
                 <input 
                   type="text" 
                   value={username}
                   onChange={e => setUsername(e.target.value)}
                   className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-black text-slate-900 focus:outline-[#1a4731] focus:ring-4 focus:ring-[#1a4731]/10 transition-all"
                   required
                 />
               </div>

               <div className="space-y-2">
                 <label className="text-[10px] uppercase tracking-widest font-black text-slate-400 ml-1">Mot de passe</label>
                 <input 
                   type="password" 
                   value={password}
                   onChange={e => setPassword(e.target.value)}
                   className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-black text-slate-900 focus:outline-[#1a4731] focus:ring-4 focus:ring-[#1a4731]/10 transition-all tracking-widest"
                   required
                 />
               </div>

               <button 
                 type="submit" 
                 disabled={isLoading}
                 className="w-full bg-[#1a4731] hover:bg-[#113021] text-white p-5 rounded-2xl font-black uppercase tracking-widest transition-all flex items-center justify-center gap-3 active:scale-95 disabled:opacity-70"
               >
                 {isLoading ? <Loader2 className="animate-spin" size={20}/> : <ShieldCheck size={20}/>}
                 {isLoading ? 'Authentification...' : 'Connexion au portail'}
               </button>
            </form>

            <div className="text-center">
              <p className="text-xs font-bold text-slate-400">Accès restreint au personnel autorisé.</p>
              <p className="text-[10px] uppercase font-black tracking-widest text-[#d4a853] mt-2">V 3.0 PostgreSQL Edition</p>
            </div>
         </div>
      </div>

    </div>
  );
}
