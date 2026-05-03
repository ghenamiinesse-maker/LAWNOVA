import {
  LayoutDashboard, Users, Wallet, FileText, ClipboardCheck,
  Settings, Fingerprint, BarChart3,
  UserCog, Eye, AlertOctagon, UserMinus, Scale, MonitorPlay, PlaneTakeoff, Calculator, MessageSquare, ShieldCheck, FileSpreadsheet, UserPlus
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

interface NavItem {
  name: string;
  icon: any;
  href: string;
  badge?: string;
  section: 'NAVIGATION' | 'PAIE & RAPPORTS';
}

const navigation: Record<string, NavItem[]> = {
  Admin: [
    { name: 'dashboard', icon: LayoutDashboard, href: '/', section: 'NAVIGATION' },
     { name: 'decision_portal', icon: MonitorPlay, href: '/lawnova-system', section: 'NAVIGATION' },
     { name: 'treasury_dashboard', icon: BarChart3, href: '/tresorerie', section: 'NAVIGATION' },
     { name: 'agents_dir', icon: Users, href: '/employees', section: 'NAVIGATION' },
    { name: 'onboarding', icon: UserPlus, href: '/onboarding', section: 'NAVIGATION' },
    { name: 'absences', icon: ClipboardCheck, href: '/absences', section: 'NAVIGATION' },
    { name: 'pointage manuel', icon: ClipboardCheck, href: '/pointage-manuel', section: 'NAVIGATION' },
    { name: 'calculate_payroll', icon: Wallet, href: '/payroll', section: 'PAIE & RAPPORTS' },
    { name: 'legal_docs', icon: FileSpreadsheet, href: '/declarations', section: 'PAIE & RAPPORTS' },
    { name: 'folio_reports', icon: FileText, href: '/reports/folios', section: 'PAIE & RAPPORTS' },
    { name: 'compliance', icon: ShieldCheck, href: '/compliance', section: 'NAVIGATION' },
    { name: 'legal_watch', icon: Scale, href: '/legal-watch', section: 'NAVIGATION' },
    { name: 'security_audit', icon: ShieldCheck, href: '/security-audit', section: 'NAVIGATION' },
    { name: 'access_control', icon: UserCog, href: '/admin/users', section: 'PAIE & RAPPORTS' },
    { name: 'settings', icon: Settings, href: '/settings', section: 'PAIE & RAPPORTS' },
  ],
  RH: [
    { name: 'agents_dir', icon: Users, href: '/employees', section: 'NAVIGATION' },
    { name: 'absences', icon: ClipboardCheck, href: '/absences', section: 'NAVIGATION' },
    { name: 'pointage manuel', icon: ClipboardCheck, href: '/pointage-manuel', section: 'NAVIGATION' },
    { name: 'retirements', icon: UserMinus, href: '/retirements', section: 'NAVIGATION' },
     { name: 'onboarding', icon: UserPlus, href: '/onboarding', section: 'NAVIGATION' },
     { name: 'performance', icon: Calculator, href: '/rendement', section: 'PAIE & RAPPORTS' },
    { name: 'calculate_payroll', icon: Wallet, href: '/payroll', section: 'PAIE & RAPPORTS' },
    { name: 'legal_docs', icon: FileSpreadsheet, href: '/declarations', section: 'PAIE & RAPPORTS' },
    { name: 'missions', icon: PlaneTakeoff, href: '/missions', section: 'NAVIGATION' },
    { name: 'compliance', icon: ShieldCheck, href: '/compliance', section: 'NAVIGATION' },
    { name: 'legal_watch', icon: Scale, href: '/legal-watch', section: 'NAVIGATION' },
  ],
  Comptable: [
    { name: 'calculate_payroll', icon: Wallet, href: '/payroll', section: 'PAIE & RAPPORTS' },
    { name: 'legal_docs', icon: FileSpreadsheet, href: '/declarations', section: 'PAIE & RAPPORTS' },
    { name: 'states', icon: FileText, href: '/reports', section: 'PAIE & RAPPORTS' },
    { name: 'bank_transfers', icon: MonitorPlay, href: '/virements', section: 'PAIE & RAPPORTS' },
    { name: 'folio_reports', icon: FileText, href: '/reports/folios', section: 'PAIE & RAPPORTS' },
    { name: 'missions', icon: PlaneTakeoff, href: '/missions', section: 'NAVIGATION' },
    { name: 'legal_watch', icon: Scale, href: '/legal-watch', section: 'NAVIGATION' },
  ],
  Manager: [
    { name: 'dashboard', icon: LayoutDashboard, href: '/', section: 'NAVIGATION' },
     { name: 'absences', icon: ClipboardCheck, href: '/absences', section: 'NAVIGATION' },
    { name: 'missions', icon: PlaneTakeoff, href: '/missions', section: 'NAVIGATION' },
    { name: 'biometric', icon: Fingerprint, href: '/settings/biometric', section: 'PAIE & RAPPORTS' },
    { name: 'legal_watch', icon: Scale, href: '/legal-watch', section: 'NAVIGATION' },
  ],
  'Tr\u00E9sorier': [
    { name: 'treasury_dashboard', icon: LayoutDashboard, href: '/tresorerie', section: 'NAVIGATION' },
    { name: 'budget_total', icon: Calculator, href: '/budget-tresorerie', section: 'NAVIGATION' },
    { name: 'bank_transfers', icon: MonitorPlay, href: '/virements', section: 'PAIE & RAPPORTS' },
    { name: 'calculate_payroll', icon: Wallet, href: '/payroll', section: 'PAIE & RAPPORTS' },
    { name: 'folio_reports', icon: FileText, href: '/reports/folios', section: 'PAIE & RAPPORTS' },
    { name: 'missions', icon: PlaneTakeoff, href: '/missions', section: 'NAVIGATION' },
    { name: 'legal_watch', icon: Scale, href: '/legal-watch', section: 'NAVIGATION' },
  ],
  Auditeur: [
    { name: 'agents_dir', icon: Users, href: '/employees', section: 'NAVIGATION' },
     { name: 'missions', icon: PlaneTakeoff, href: '/missions', section: 'NAVIGATION' },
    { name: 'calculate_payroll', icon: Wallet, href: '/payroll', section: 'PAIE & RAPPORTS' },
    { name: 'folio_reports', icon: FileText, href: '/reports/folios', section: 'PAIE & RAPPORTS' },
    { name: 'decision_portal', icon: MonitorPlay, href: '/lawnova-system', section: 'NAVIGATION' },
    { name: 'compliance', icon: ShieldCheck, href: '/compliance', section: 'NAVIGATION' },
    { name: 'legal_watch', icon: Scale, href: '/legal-watch', section: 'NAVIGATION' },
    { name: 'security_audit', icon: ShieldCheck, href: '/security-audit', section: 'NAVIGATION' },
  ],
  Inspecteur: [
    { name: 'inspection_reports', icon: AlertOctagon, href: '/reports', section: 'PAIE & RAPPORTS' },
    { name: 'agents_dir', icon: Users, href: '/employees', section: 'NAVIGATION' },
    { name: 'legal_docs', icon: FileSpreadsheet, href: '/declarations', section: 'PAIE & RAPPORTS' },
    { name: 'missions', icon: PlaneTakeoff, href: '/missions', section: 'NAVIGATION' },
    { name: 'compliance', icon: ShieldCheck, href: '/compliance', section: 'NAVIGATION' },
    { name: 'legal_watch', icon: Scale, href: '/legal-watch', section: 'NAVIGATION' },
    { name: 'security_audit', icon: ShieldCheck, href: '/security-audit', section: 'NAVIGATION' },
  ],
  'Salari\u00E9': [
    { name: 'dashboard', icon: LayoutDashboard, href: '/', section: 'NAVIGATION' },
    { name: 'my_file', icon: UserCog, href: '/?tab=fichier', section: 'NAVIGATION' },
    { name: 'my_slips', icon: FileText, href: '/?tab=salaire', section: 'PAIE & RAPPORTS' },
    { name: 'declare_absence', icon: ClipboardCheck, href: '/?tab=conges', section: 'NAVIGATION' },
    { name: 'rh_requests', icon: MessageSquare, href: '/?tab=requetes', section: 'NAVIGATION' },
    { name: 'legal_watch', icon: Scale, href: '/legal-watch', section: 'NAVIGATION' },
  ],
};

export default function Sidebar({ user }: { user: any }) {
  const { t, i18n } = useTranslation();
  const role = user?.role as keyof typeof navigation;
  const menuItems = navigation[role] || navigation['Admin'];

  const section1 = menuItems.filter(i => i.section === 'NAVIGATION');
  const section2 = menuItems.filter(i => i.section === 'PAIE & RAPPORTS');

  return (
    <aside className="w-64 bg-[#0a5c45] text-white flex flex-col h-full shadow-2xl z-30 shrink-0" dir={i18n.language === 'ar' ? 'rtl' : 'ltr'}>
      
      {/* Logo */}
      <div className="p-6 flex items-center gap-3 border-b border-white/10">
        <div className="w-8 h-8 bg-[#c8973a] rounded flex items-center justify-center shadow-lg shrink-0">
           <span className="font-serif font-bold text-white text-xl leading-none">L</span>
        </div>
        <div>
          <h1 className="text-xl font-bold font-serif uppercase tracking-tight leading-none">LAWNOVA</h1>
          <p style={{
            fontFamily: "'Cormorant Garamond', 'Playfair Display', 'Georgia', serif",
            fontWeight: 300,
            fontStyle: "italic",
            fontSize: "11px",
            lineHeight: "1.5",
            color: "rgba(255, 255, 255, 0.65)",
            letterSpacing: "0.02em",
            marginTop: "6px",
            paddingBottom: "2px",
            textAlign: "center"
          }}>
            LAWNOVA : L&apos;ERP RH de référence pour la performance
            de l&apos;administration publique algérienne.
          </p>
        </div>
      </div>

      {/* User block */}
      <div className="px-5 py-4 border-b border-white/5 bg-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#c8973a] text-white flex items-center justify-center font-bold font-serif text-sm shadow-md shrink-0 border border-white/20">
            {(user?.name || 'A')[0].toUpperCase()}S
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm leading-tight truncate font-sans text-white/95">{user?.name || t('roles.Admin')}</div>
            <span className="text-[10px] text-[#c8973a] uppercase tracking-wider block mt-0.5">{t('sidebar.supervised_access')}</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 overflow-y-auto font-sans">
        
        {/* Section 1 */}
        {section1.length > 0 && (
          <div className="mb-6">
            <p className="px-2 text-[10px] font-bold text-white/50 uppercase tracking-[0.15em] mb-3">{t('sidebar.navigation')}</p>
            <div className="space-y-1">
              {section1.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.href}
                  end={item.href === '/'}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-3 py-2.5 transition-colors duration-150 text-sm font-medium
                    ${isActive
                      ? 'bg-[#c8973a] text-white rounded-lg shadow-md'
                      : 'text-white/65 hover:bg-white/10 hover:text-white rounded-lg'
                    }
                  `}
                >
                  {({ isActive }) => (
                    <>
                      <item.icon size={18} className="shrink-0" strokeWidth={isActive ? 2.5 : 2} />
                      <span>{t(`sidebar.${item.name}`)}</span>
                      {item.badge && (
                        <span className="ml-auto bg-white/20 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{item.badge}</span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        )}

        {/* Section 2 */}
        {section2.length > 0 && (
          <div>
            <p className="px-2 text-[10px] font-bold text-white/50 uppercase tracking-[0.15em] mb-3">{t('sidebar.payroll_reports')}</p>
            <div className="space-y-1">
              {section2.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.href}
                  end={item.href === '/'}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-3 py-2.5 transition-colors duration-150 text-sm font-medium
                    ${isActive
                      ? 'bg-[#c8973a] text-white rounded-lg shadow-md'
                      : 'text-white/65 hover:bg-white/10 hover:text-white rounded-lg'
                    }
                  `}
                >
                  {({ isActive }) => (
                    <>
                      <item.icon size={18} className="shrink-0" strokeWidth={isActive ? 2.5 : 2} />
                      <span>{t(`sidebar.${item.name}`)}</span>
                      {item.badge && (
                        <span className="ml-auto bg-white/20 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{item.badge}</span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className="p-4 bg-black/20 border-t border-white/5">
        <div className="flex items-center gap-2 px-2 py-1">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse ring-4 ring-emerald-400/20 shrink-0"></div>
          <div>
            <div className="text-[10px] font-bold text-white/90 uppercase tracking-wide">{t('footer.secure_server')}</div>
            <div className="text-[10px] font-medium text-white/50">{t('footer.optimal_operation')}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
