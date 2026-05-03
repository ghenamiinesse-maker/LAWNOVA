import { Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { WifiOff } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import Login from './Login';
import Dashboard from './Dashboard';
import Layout from '../components/Layout';
import Employees from './RH/Employees';
import Absences from './RH/Absences';
import AbsenceDashboard from './RH/AbsenceDashboard';
import PointageManuel from './RH/PointageManuel';
import BiometricSettings from './Settings/BiometricSettings';
import Payroll from './Comptable/Payroll';
import Reports from './Comptable/Reports';
import UsersAdmin from './Admin/Users';
import Retirements from './RH/Retirements';
import LegalWatch from './LegalWatch';
import FolioReports from './Comptable/FolioReports';
import LawnovaSystem from './LawnovaSystem';
import Missions from './Missions';
import MonEspace from './MonEspace';
import Rendement from './Comptable/Rendement';
import TresorerieDashboard from './Tresorerie/TresorerieDashboard';
import Virements from './Tresorerie/Virements';
import BudgetTotal from './Tresorerie/BudgetTotal';
import ComplianceDashboard from './ComplianceDashboard';
import OnboardingWizard from './OnboardingWizard';
import DeclarationsPage from './DeclarationsPage';
import SecurityAudit from './SecurityAudit';

// Roles allowed per route
const ROUTES_ROLES: Record<string, string[]> = {
  '/employees': ['Admin', 'RH', 'Manager', 'Auditeur', 'Inspecteur'],
  '/absences': ['Admin', 'RH', 'Manager'],
  '/absences/manage': ['Admin', 'RH', 'Manager'],
  '/pointage-manuel': ['Admin', 'RH'],
  '/payroll': ['Admin', 'RH', 'Comptable', 'Trésorier', 'Auditeur'],
  '/reports': ['Admin', 'Comptable', 'Auditeur', 'Inspecteur'],
  '/settings/biometric': ['Admin', 'RH', 'Manager'],
  '/admin/users': ['Admin'],
  '/retirements': ['Admin', 'RH'],
  '/legal-watch': ['Admin', 'RH', 'Comptable', 'Manager', 'Trésorier', 'Auditeur', 'Inspecteur', 'Salarié'],
  '/reports/folios': ['Admin', 'RH', 'Comptable', 'Trésorier', 'Auditeur'],
  '/missions': ['Admin', 'RH', 'Comptable', 'Manager', 'Trésorier', 'Auditeur', 'Inspecteur', 'Salarié'],
  '/ordres-mission': ['Admin', 'RH', 'Manager', 'Auditeur'],
  '/rendement': ['Admin', 'RH', 'Comptable', 'Auditeur'],
  '/virements': ['Admin', 'Comptable', 'Trésorier'],
  '/tresorerie': ['Admin', 'Trésorier', 'Auditeur'],
  '/budget-tresorerie': ['Admin', 'Trésorier', 'Auditeur'],
  '/compliance': ['Admin', 'RH', 'Comptable', 'Auditeur', 'Inspecteur'],
  '/onboarding': ['Admin', 'RH'],
  '/declarations': ['Admin', 'RH', 'Comptable', 'Inspecteur'],
  '/security-audit': ['Admin', 'Auditeur', 'Inspecteur'],
};

function ProtectedRoute({ user, path, children }: { user: any; path: string; children: React.ReactNode }) {
  const { t } = useTranslation();
  if (!user) return <Navigate to="/login" />;
  const allowed = ROUTES_ROLES[path];
  if (allowed && !allowed.includes(user.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="bg-white rounded-3xl shadow-xl p-12 text-center max-w-md">
          <div className="text-6xl mb-4">🚫</div>
          <h2 className="text-2xl font-black text-red-600 mb-2">{t('common.access_denied')}</h2>
          <p className="text-slate-500">{t('common.no_access_rights')}</p>
          <p className="text-slate-400 text-sm mt-1">{t('common.required_role')} {allowed.join(', ')}</p>
          <a href="/" className="mt-6 inline-block bg-primary-500 text-white px-6 py-2 rounded-xl font-bold hover:bg-primary-600 transition">
            {t('common.return_home')}
          </a>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

function Wrap({ user, setUser, path, children }: any) {
  return (
    <ProtectedRoute user={user} path={path}>
      <Layout user={user} setUser={setUser}>{children}</Layout>
    </ProtectedRoute>
  );
}

function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const { notify } = useNotification();
  const { i18n, t } = useTranslation();

  useEffect(() => {
    const lang = i18n.language || 'fr';
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    
    // Apply global font class to body
    if (lang === 'ar') {
      document.body.classList.add('font-arabic');
      document.body.classList.remove('font-sans');
    } else {
      document.body.classList.remove('font-arabic');
      document.body.classList.add('font-sans');
    }
  }, [i18n.language]);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (savedUser && token) {
      try { setUser(JSON.parse(savedUser)); } catch {}
    }
    setLoading(false);

    const handleOnline = () => {
      setIsOffline(false);
      notify(t('common.connection_restored'), 'success');
    };
    const handleOffline = () => {
      setIsOffline(true);
      notify(t('common.connection_lost'), 'warning');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [notify]);

  if (loading) return (
    <div className="h-screen w-screen flex flex-col items-center justify-center bg-primary-500 text-white">
      <div className="w-16 h-16 border-4 border-white/30 border-t-white rounded-full animate-spin mb-4"></div>
      <div className="text-xl font-black tracking-widest uppercase">LAWNOVA</div>
      <div className="text-primary-200 text-sm mt-1">{t('common.loading')}</div>
    </div>
  );

  return (
    <>
      {isOffline && (
        <div className="fixed top-0 left-0 w-full bg-red-600/90 backdrop-blur-sm text-white z-[10000] py-1.5 flex items-center justify-center gap-2 font-bold shadow-md text-sm transition-all duration-500">
          <WifiOff size={16} /> {t('common.offline_mode')}
        </div>
      )}
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login setUser={setUser} />} />
      <Route path="/" element={<Wrap user={user} setUser={setUser} path="/"><Dashboard user={user} /></Wrap>} />
      <Route path="/employees" element={<Wrap user={user} setUser={setUser} path="/employees"><Employees /></Wrap>} />
      <Route path="/absences" element={<Wrap user={user} setUser={setUser} path="/absences"><AbsenceDashboard /></Wrap>} />
      <Route path="/absences/manage" element={<Wrap user={user} setUser={setUser} path="/absences/manage"><Absences /></Wrap>} />
      <Route path="/pointage-manuel" element={<Wrap user={user} setUser={setUser} path="/pointage-manuel"><PointageManuel /></Wrap>} />
      <Route path="/settings/biometric" element={<Wrap user={user} setUser={setUser} path="/settings/biometric"><BiometricSettings /></Wrap>} />
      <Route path="/payroll" element={<Wrap user={user} setUser={setUser} path="/payroll"><Payroll user={user} /></Wrap>} />
      <Route path="/reports" element={<Wrap user={user} setUser={setUser} path="/reports"><Reports /></Wrap>} />
      <Route path="/retirements" element={<Wrap user={user} setUser={setUser} path="/retirements"><Retirements /></Wrap>} />
      <Route path="/legal-watch" element={<Wrap user={user} setUser={setUser} path="/legal-watch"><LegalWatch /></Wrap>} />
      <Route path="/missions" element={<Wrap user={user} setUser={setUser} path="/missions"><Missions user={user} /></Wrap>} />
      <Route path="/reports/folios" element={<Wrap user={user} setUser={setUser} path="/reports/folios"><FolioReports /></Wrap>} />
      <Route path="/lawnova-system" element={<Wrap user={user} setUser={setUser} path="/lawnova-system"><LawnovaSystem /></Wrap>} />
      <Route path="/admin/users" element={<Wrap user={user} setUser={setUser} path="/admin/users"><UsersAdmin /></Wrap>} />
      <Route path="/rendement" element={<Wrap user={user} setUser={setUser} path="/rendement"><Rendement /></Wrap>} />
      <Route path="/virements" element={<Wrap user={user} setUser={setUser} path="/virements"><Virements /></Wrap>} />
      <Route path="/tresorerie" element={<Wrap user={user} setUser={setUser} path="/tresorerie"><TresorerieDashboard /></Wrap>} />
      <Route path="/budget-tresorerie" element={<Wrap user={user} setUser={setUser} path="/budget-tresorerie"><BudgetTotal /></Wrap>} />
      <Route path="/compliance" element={<Wrap user={user} setUser={setUser} path="/compliance"><ComplianceDashboard /></Wrap>} />
      <Route path="/onboarding" element={<Wrap user={user} setUser={setUser} path="/onboarding"><OnboardingWizard /></Wrap>} />
      <Route path="/declarations" element={<Wrap user={user} setUser={setUser} path="/declarations"><DeclarationsPage /></Wrap>} />
      <Route path="/security-audit" element={<Wrap user={user} setUser={setUser} path="/security-audit"><SecurityAudit /></Wrap>} />
       <Route path="*" element={<Navigate to="/" />} />
    </Routes>
    </>
  );
}

export default App;
