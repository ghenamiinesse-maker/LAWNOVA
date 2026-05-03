import { ReactNode, useState } from 'react';
import Sidebar from './Sidebar';
import { LogOut, Bell, Search, ChevronDown, X, Info, AlertTriangle, Clock, CheckSquare, Languages } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

interface LayoutProps {
  children: ReactNode;
  user: any;
  setUser: (u: any) => void;
}

export default function Layout({ children, user, setUser }: LayoutProps) {
  const navigate = useNavigate();
  const { i18n, t } = useTranslation();
  const [activeTab, setActiveTab] = useState('Jour');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);

  const toggleLanguage = () => {
    const newLang = i18n.language === 'fr' ? 'ar' : 'fr';
    i18n.changeLanguage(newLang);
  };

  useEffect(() => {
    if (user) fetchNotifications();
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const res = await axios.get(`${API}/notifications`, { headers: hdrs() });
      // Filter only unread on frontend if backend doesn't, but backend returns all 50
      setNotifications(res.data.filter((n: any) => n.status === 'unread'));
    } catch (e) { console.error('Error fetching notifs:', e); }
  };

  const markAsRead = async (id: number) => {
    try {
      await axios.patch(`${API}/notifications/${id}/read`, {}, { headers: hdrs() });
      setNotifications(notifications.filter(n => n.id !== id));
    } catch (e) { console.error(e); }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="flex h-screen bg-[#f8f6f1] overflow-hidden font-sans text-slate-800">
      <Sidebar user={user} />
      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-[#e2ede9] flex items-center justify-between px-8 z-20 shrink-0">
          
          {/* Left: Title & Date */}
          <div className="flex flex-col">
            <h2 className="text-xl font-bold font-['Playfair_Display'] text-[#0a5c45] tracking-tight leading-none">{t('dashboard.title')}</h2>
            <p className="text-xs text-gray-500 mt-1 capitalize">
              {new Date().toLocaleDateString(i18n.language === 'ar' ? 'ar-DZ' : 'fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>

          {/* Center: Tabs */}
          <div className="hidden md:flex bg-[#d4efe7]/30 p-1 rounded-xl items-center border border-[#d4efe7]/50">
            {['day', 'week', 'month'].map((p) => (
              <button 
                key={p}
                onClick={() => setActiveTab(p)}
                className={`px-5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeTab === p 
                    ? 'bg-white text-[#0a5c45] shadow-sm shadow-gray-200/50' 
                    : 'text-gray-500 hover:text-[#0a5c45]'
                }`}
              >
                {t(`common.${p}`)}
              </button>
            ))}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-5">
            
            {/* Search */}
            <div className="hidden lg:flex items-center px-4 py-2 bg-[#f8f6f1] rounded-xl border border-gray-100/50 focus-within:ring-2 focus-within:ring-[#d4efe7] focus-within:bg-white transition-all">
               <Search size={16} className="text-gray-400 mr-2" />
               <input type="text" placeholder={t('common.search')} className="bg-transparent border-none outline-none text-sm w-40 placeholder:text-gray-400" />
            </div>

            {/* Language Switcher */}
            <button 
              onClick={toggleLanguage}
              className="flex items-center gap-2 px-3 py-2 bg-[#f8f6f1] hover:bg-[#d4efe7]/50 rounded-xl border border-gray-100/50 transition-all text-[#0a5c45] font-bold text-xs"
            >
              <Languages size={16} />
              <span>{i18n.language === 'fr' ? 'عربي' : 'FR'}</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifs(!showNotifs)}
                className="relative p-2 text-gray-400 hover:text-[#0a5c45] transition-all bg-[#f8f6f1] rounded-xl">
                <Bell size={18} />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white border-2 border-white">
                    {notifications.length}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="absolute top-full right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 z-[100] animate-in fade-in slide-in-from-top-2 overflow-hidden">
                  <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                    <p className="font-bold text-[#0a5c45] text-sm">{t('common.notifications_alerts')}</p>
                    <button onClick={() => setShowNotifs(false)}><X size={14} className="text-slate-400"/></button>
                  </div>
                  <div className="max-h-96 overflow-y-auto divide-y divide-slate-50">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs font-medium">{t('common.no_notifications')}</div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="p-4 hover:bg-slate-50 transition-colors relative group">
                          <div className="flex gap-3">
                            <div className={`p-2 rounded-lg ${n.title.includes('Retraite') ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-600'}`}>
                              {n.title.includes('Retraite') ? <Clock size={14}/> : <Info size={14}/>}
                            </div>
                            <div className="flex-1 text-left">
                              <p className="text-xs font-black text-slate-800">{t(n.title)}</p>
                              <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">{n.message}</p>
                              <p className="text-[9px] text-[#c8973a] mt-2 font-bold">{new Date(n.created_at).toLocaleDateString()}</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => markAsRead(n.id)}
                            className="absolute top-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-slate-200 rounded-md text-slate-400">
                            <CheckSquare size={12}/>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                  {notifications.length > 0 && (
                    <div className="p-3 bg-slate-50 text-center border-t border-slate-100">
                       <button onClick={() => navigate('/rh/retirements')} className="text-[10px] font-black text-[#0a5c45] hover:underline">{t('common.view_details')}</button>
                    </div>
                  )}
                </div>
              )}
            </div>
            
            <div className="h-6 w-px bg-gray-200 mx-2 hidden sm:block"></div>

            {/* Profile Chip */}
            <div className="flex items-center gap-3 cursor-pointer group">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold text-gray-800 leading-none group-hover:text-[#0a5c45] transition-colors">{user?.name || t('roles.Admin')}</p>
                <p className="text-[10px] font-medium text-[#c8973a] mt-1 uppercase tracking-wider">{t(`roles.${user?.role || 'Admin'}`)}</p>
              </div>
              <div className="h-9 w-9 bg-[#0e7a5c] text-white rounded-xl flex items-center justify-center font-bold text-sm shadow-sm">
                {(user?.name || 'A')[0].toUpperCase()}S
              </div>
              <ChevronDown size={14} className="text-gray-400 group-hover:text-[#0a5c45] transition-colors" />
            </div>

            <button 
              onClick={handleLogout}
              className="p-2 ml-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
              title={t('common.logout')}
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto px-[32px] py-[28px] relative">
           <div className="max-w-[1400px] mx-auto pb-4">
              {children}
           </div>
        </main>
      </div>
    </div>
  );
}
