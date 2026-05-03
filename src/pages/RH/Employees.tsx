import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  UserPlus, 
  Search, 
  Edit3, 
  Trash2, 
  X, 
  Check, 
  ChevronDown, 
  User, 
  Briefcase, 
  Heart, 
  CreditCard, 
  Phone,
  Filter,
  MoreVertical,
  Mail,
  MapPin,
  Calendar,
  TrendingUp,
  ShieldCheck,
  Calculator,
  ArrowRight,
  ShieldAlert,
  Coins,
  List as ListIcon,
  LayoutGrid,
  Clock,
  FileText,
  AlertCircle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { INDEMNITES_LABELS } from '../../utils/constants.paie';
import { calculerPaieComplete } from '../../utils/calculPaie';
import { generateRetraitePDF } from '../../utils/pdfExports';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

// --- DONNÉES CONSTANTES ---

const FOLIOS = [
  { value: '901', label: '901 — Fonctionnaires Permanent' },
  { value: '902', label: '902 — Contractuels Temps Plein' },
  { value: '904', label: '904 — Contractuels Temporaires' },
  { value: '912TC', label: '912 — Contractuels (Vacataires/Autres)' },
];

const GRADES_BY_FOLIO: Record<string, string[]> = {
  '901': [
    'Administrateur Territorial Principal',
    'Administrateur Territorial',
    'Ingénieur d\'État en Administration Territoriale',
    'Architecte en Administration Territoriale',
    'Ingénieur d\'État Principal en Informatique',
    'Technicien Supérieur en Administration Territoriale',
    'Technicien en Informatique',
    'Technicien en Gestion Technique et Urbaine',
    'Attaché Territorial Principal',
    'Attaché d\'Administration Territoriale',
    'Secrétaire de Direction Principal',
    'Secrétaire d\'Administration Territoriale',
    'Comptable Principal',
    'Assistant Ingénieur',
    'Agent d\'Administration Territoriale',
    'Agent de Bureau',
    'Agent de Saisie',
    'Inspecteur Principal d\'Hygiène Publique',
    'Agent d\'Hygiène et Salubrité Publique',
    'Chauffeur (Catégorie 1)',
    'Ouvrier Professionnel (Catégorie 2)'
  ],
  'others': [
    'Ouvrier Professionnel Niveau 1',
    'Agent de Service Niveau 1',
    'Gardien',
    'Chauffeur Niveau 1',
    'Ouvrier Professionnel Niveau 2',
    'Chauffeur Niveau 2',
    'Agent de Service Niveau 2',
    'Chauffeur Niveau 3',
    'Chef de Parc',
    'Ouvrier Professionnel Niveau 3',
    'Agent de Service Niveau 3',
    'Agent de Prévention Niveau 1',
    'Ouvrier Professionnel Niveau 4',
    'Agent de Prévention Niveau 2'
  ]
};

const POSTES_EXEMPLES = [
  'Délégué de l\'État Civil',
  'Agent de Guichet État Civil',
  'Chef de Service',
  'Chef de Bureau',
  'Chef de Branche',
  'Responsable Réseau',
  'Administrateur de Bases de Données',
  'Responsable Accueil et Orientation',
  'Chef de Groupe Technique et Urbain'
];

const INDICE_BY_CATEGORY: Record<string, number> = {
  '1': 400, '2': 419, '3': 440, '4': 463, '5': 488, '6': 515, '7': 548, '8': 579, '9': 618, '10': 653,
  '11': 698, '12': 737, '13': 778, '14': 821, '15': 866, '16': 913, '17': 962,
  'S1': 1130, 'S2': 1190, 'S3': 1255, 'S4': 1325, 'S5': 1400, 'S6': 1480, 'S7': 1680
};

const CATEGORIES = [
  ...Array.from({ length: 17 }, (_, i) => String(i + 1)),
  ...Array.from({ length: 7 }, (_, i) => `S${i + 1}`)
];

const POINTS_MATRIX: Record<string, number[]> = {
  '1': [20,40,60,80,100,120,140,160,180,200,220,240],
  '2': [21,42,63,84,105,126,147,168,189,210,230,251],
  '3': [22,44,66,88,110,132,154,176,198,220,242,264],
  '4': [23,46,69,93,116,139,162,185,208,232,255,278],
  '5': [24,49,73,98,122,146,171,195,220,244,268,293],
  '6': [26,52,77,103,129,155,180,206,232,258,283,309],
  '7': [27,55,82,110,137,164,192,219,247,274,301,329],
  '8': [29,58,87,116,145,174,203,232,261,290,318,347],
  '9': [31,62,93,124,155,185,216,247,278,309,340,371],
  '10': [33,65,98,131,163,196,229,261,294,327,359,392],
  '11': [35,70,105,140,175,209,244,279,314,349,384,419],
  '12': [37,74,111,147,184,221,258,295,332,369,405,442],
  '13': [39,78,117,156,195,233,272,311,350,389,428,467],
  '14': [41,82,123,164,205,246,287,328,369,411,452,493],
  '15': [43,87,130,173,217,260,303,346,390,433,476,520],
  '16': [46,91,137,183,228,274,320,365,411,457,502,548],
  '17': [48,96,144,192,241,289,337,385,433,481,529,577],
  'S1': [57,113,170,226,283,339,396,452,509,565,622,678],
  'S2': [60,119,179,238,298,357,417,476,536,595,655,714],
  'S3': [63,126,188,251,314,377,439,502,565,628,690,753],
  'S4': [66,133,199,265,331,398,464,530,596,663,729,795],
  'S5': [70,140,210,280,350,420,490,560,630,700,770,840],
  'S6': [74,148,222,296,370,444,518,592,666,740,814,888],
  'S7': [84,168,252,336,420,504,588,672,756,840,924,1008]
};

const SECTORS = ['Administration', 'Santé', 'Éducation', 'Communes', 'Technique', 'Sécurité', 'Justice'];
const FAMILY_STATUS = ['Célibataire', 'Marié(e)', 'Divorcé(e)', 'Veuf / Veuve'];
const BANKS_ALGERIA = ['BNA', 'BEA', 'CPA', 'BADR', 'BDL', 'CNEP', 'AGB', 'SGA', 'NATIXIS'];
const ECHELONS = Array.from({ length: 12 }, (_, i) => String(i + 1));

const emptyForm = {
  matricule: '', folio: '901',
  first_name: '', last_name: '', first_name_ar: '', last_name_ar: '', full_name_ar: '',
  gender: 'Masculin', birth_date: '', birth_place: '', nationality: 'Algérienne',
  service: '', sector: 'Administration', grade: '', category: '1', category_subdivision: 1,
  echelon: '1', post: '', contract_type: 'Titulaire',
  contract_start: '', contract_end: '', recruitment_date: '',
  indice_minimal: 400, points_echelon: 20, years_of_service: 0,
  is_part_time: 0, hours_worked: 173.33, hours_total: 173.33, elu_post: 'Membre APC',
  marital_status: 'Célibataire',
  family_status: 'Célibataire', children_count: 0, dependent_children_count: 0, has_single_salary_allowance: 0,
  payment_method: 'CCP',
  rib: '', ccp_number: '', bank_name: 'BNA', bank_account: '', bank_agency_code: '',
  iban_bank: '', iban_ccp: '',
  email_pro: '', email_perso: '', phone: '', address: '',
  social_services: 0, base_salary: 18900,
  job_type: 'Poste normal',
  indemnities_config: '{}'
};

// --- COMPOSANTS AUXILIAIRES ---

function Avatar({ name, className = "" }: { name: string; className?: string }) {
  const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const colors = ['bg-blue-500', 'bg-purple-500', 'bg-indigo-500', 'bg-emerald-500', 'bg-orange-500', 'bg-rose-500'];
  const charCodeSum = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return <div className={`flex items-center justify-center rounded-2xl text-white font-black ${colors[charCodeSum % colors.length]} ${className}`}>{initials}</div>;
}

function Section({ title, icon: Icon, color, open, onToggle, children }: any) {
  return (
    <div className={`rounded-[2.5rem] border border-slate-200 overflow-hidden bg-white shadow-sm transition-all ${open ? 'ring-2 ring-primary-500/20' : ''}`}>
      <button type="button" onClick={onToggle} className="w-full flex items-center justify-between p-6 hover:bg-slate-50 transition-colors">
        <div className="flex items-center gap-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color} text-white shadow-lg`}><Icon size={20} /></div>
          <h3 className="font-bold text-slate-800 text-lg">{title}</h3>
        </div>
        <ChevronDown size={20} className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="p-8 pt-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-top-2">{children}</div>}
    </div>
  );
}

function Field({ label, children, full, icon: Icon, dir }: any) {
  return (
    <div className={`space-y-1.5 ${full ? 'md:col-span-2 lg:col-span-3' : ''}`} dir={dir}>
      <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider ml-1 flex items-center gap-2">
        {Icon && <Icon size={12} />} {label}
      </label>
      {children}
    </div>
  );
}

const inp = "w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none text-sm font-bold text-slate-700 transition-all";
const sel = `${inp} cursor-pointer appearance-none bg-no-repeat bg-[right_1rem_center]`;

// --- PAGE PRINCIPALE ---

export default function Employees() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editEmployee, setEditEmployee] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState<any>(emptyForm);
  const [sections, setSections] = useState({ personal: true, professional: true, retraite: false, finance: true });
  const [loading, setLoading] = useState(false);
  const [simulation, setSimulation] = useState<any>(null);
  const [dbGrades, setDbGrades] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const set = (k: string, v: any) => setFormData((f: any) => ({ ...f, [k]: v }));

  const fetchEmployees = async (p = page, search = searchTerm) => {
    try {
      setLoading(true);
      const { data } = await axios.get(`${API}/employees`, { 
        params: { page: p, limit: 10, search },
        headers: hdrs() 
      });
      
      const empList = data.data || [];
      const pagin = data.pagination || { page: 1, pages: 1, total: 0 };

      setEmployees(empList.map((e: any) => ({
        ...e,
        indemnities_config: typeof e.indemnities_config === 'string' ? e.indemnities_config : JSON.stringify(e.indemnities_config || {})
      })));
      
      setPage(pagin.page);
      setTotalPages(pagin.pages);
      setTotalItems(pagin.total);
    } catch (err) { 
      console.error('Fetch error:', err);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchGrades = async () => {
      try {
        const { data } = await axios.get(`${API}/grades`, { headers: hdrs() });
        setDbGrades(data);
      } catch (err) { console.error('Grades fetch error:', err); }
    };

    fetchEmployees(1, searchTerm); 
    fetchGrades();
  }, [searchTerm]);

  // --- LOGIQUE DE SIMULATION ---
  useEffect(() => {
    if (!formData.category || !formData.folio) {
      setSimulation(null);
      return;
    }

    try {
      const config = JSON.parse(formData.indemnities_config || '{}');
      const actives: any = {};
      const VARIABLE_CODES = ['IDR', 'FDK', 'TJT', 'TDF', 'TMR'];
      Object.keys(config).forEach(k => { 
        if (config[k].active) {
          actives[k] = VARIABLE_CODES.includes(k) ? (Number(config[k].value) || 0) : true;
        }
      });

      const res = calculerPaieComplete({
        agentId: formData.matricule || '0',
        nom: formData.full_name_ar || 'Simulation',
        folio: formData.folio as any,
        categorie: parseInt(formData.category) || 1,
        indice: formData.indice_minimal || 0,
        points: formData.points_echelon || 0,
        indemnitesActives: actives,
        maritalStatus: formData.marital_status || formData.family_status || 'Célibataire'
      });
      setSimulation(res);
    } catch(e) { console.error('Sim error:', e); }
  }, [formData.category, formData.indice_minimal, formData.points_echelon, formData.indemnities_config, formData.folio]);

  // --- LOGIQUE D'AUTOMATISATION ---

  useEffect(() => {
    const cat = formData.category;
    const ech = formData.echelon;
    
    const nextIndice = INDICE_BY_CATEGORY[cat] || 0;
    const pointsList = POINTS_MATRIX[cat] || [];
    const nextPoints = pointsList[parseInt(ech) - 1] || 0;
    const sb = (nextIndice + nextPoints) * 45;
    
    setFormData(f => ({ 
      ...f, 
      indice_minimal: nextIndice, 
      points_echelon: nextPoints,
      base_salary: sb
    }));
  }, [formData.category, formData.echelon]);

  const getGrades = () => {
    const fromDb = dbGrades.filter(g => g.folio === formData.folio || (formData.folio !== '901' && g.folio !== '901'));
    if (fromDb.length > 0) return fromDb.map(g => ({ name: g.name, ref: g.legal_ref }));
    
    // Fallback static
    const staticList = formData.folio === '901' ? GRADES_BY_FOLIO['901'] : GRADES_BY_FOLIO['others'];
    return staticList.map(g => ({ name: g, ref: null }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.matricule || !formData.grade) return alert("⚠️ Veuillez remplir les champs obligatoires (Matricule, Grade)");

    // Validation CCP / Banque
    if (formData.payment_method === 'CCP' && formData.ccp_number) {
      const ccpRegex = /^\d{8}\/\d{2}$/;
      if (!ccpRegex.test(formData.ccp_number)) {
        return alert("⚠️ Format CCP invalide. Utilisez le format : XXXXXXXX/XX");
      }
    }
    if (formData.payment_method === 'BANQUE' && formData.bank_account) {
      if (formData.bank_account.length < 10) {
        return alert("⚠️ Numéro de compte bancaire invalide (minimum 10 chiffres)");
      }
    }
    
    setLoading(true);
    try {
      // Préparer le payload avec tous les nouveaux champs
      const payload = {
        ...formData,
        ref_salary: formData.base_salary || formData.ref_salary || 0,
        rib: formData.payment_method === 'CCP' ? formData.ccp_number : formData.bank_account,
      };

      if (editEmployee) {
        await axios.put(`${API}/employees/${editEmployee.id}/full`, payload, { headers: hdrs() })
          .catch(() => axios.put(`${API}/employees/${editEmployee.id}`, payload, { headers: hdrs() }));
      } else {
        await axios.post(`${API}/employees/full`, payload, { headers: hdrs() })
          .catch(() => axios.post(`${API}/employees`, payload, { headers: hdrs() }));
      }
      setShowModal(false);
      fetchEmployees();
    } catch (err: any) { 
      const msg = err.response?.data?.error || "Erreur lors de l'enregistrement";
      alert("❌ " + msg); 
    }
    finally { setLoading(false); }
  };

  const filtered = employees;

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-700" dir="ltr">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-[3rem] shadow-xl shadow-slate-100 border border-slate-100">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-primary-500 rounded-3xl flex items-center justify-center text-white shadow-xl shadow-primary-500/20"><User size={30} /></div>
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">{t('rh.employees.title')}</h1>
            <div className="flex items-center gap-2 mt-1">
               <p className="text-slate-400 font-bold">{t('rh.employees.subtitle')} — {totalItems} {t('dashboard.identified_agents')}</p>
               <button 
                  onClick={() => navigate('/legal-watch?query=المرسوم التنفيذي 08-04')}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-primary-50 text-slate-500 hover:text-primary-600 rounded-lg text-[9px] font-black uppercase border border-slate-200 transition-all">
                  📖 Décret 08-04
               </button>
               <button 
                  onClick={() => navigate('/legal-watch?query=المرسوم التنفيذي 11-334')}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-primary-50 text-slate-500 hover:text-primary-600 rounded-lg text-[9px] font-black uppercase border border-slate-200 transition-all">
                  📖 Décret 11-334
               </button>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-100 p-1.5 rounded-2xl">
            <button onClick={() => setViewMode('table')} className={`p-3 rounded-xl transition-all ${viewMode === 'table' ? 'bg-white text-primary-600 shadow-md' : 'text-slate-400'}`}><ListIcon size={20}/></button>
            <button onClick={() => setViewMode('grid')} className={`p-3 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-white text-primary-600 shadow-md' : 'text-slate-400'}`}><LayoutGrid size={20}/></button>
          </div>
          <button onClick={() => { setEditEmployee(null); setFormData(emptyForm); setShowModal(true); }} className="bg-primary-600 text-white px-8 py-4 rounded-[1.5rem] font-black flex items-center gap-3 hover:bg-primary-700 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-primary-500/30">
            <UserPlus size={20} strokeWidth={3} /> {t('rh.employees.new_employee')}
          </button>
        </div>
      </div>

      {/* Modern Filter Bar */}
      <div className="relative group max-w-2xl">
        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-primary-500 transition-colors" size={22} />
        <input type="text" placeholder={t('rh.employees.search_placeholder')} 
          className="w-full pl-16 pr-8 py-4 bg-white border border-slate-200 rounded-2xl outline-none shadow-sm focus:ring-4 focus:ring-primary-500/5 focus:border-primary-500 font-bold text-slate-700"
          value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
      </div>

      {/* Main Content Area */}
      {viewMode === 'table' ? (
        <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-100 overflow-hidden border border-slate-100">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                {[
                  t('rh.employees.table.id'),
                  t('common.matricule'),
                  t('rh.employees.table.agent'),
                  t('rh.employees.table.post'),
                  t('rh.employees.table.category'),
                  t('rh.employees.table.echelon'),
                  'Salaire Brut',
                  'Cotisation SS',
                  'IRG',
                  'Net à Payer',
                  t('rh.employees.table.folio'),
                  t('rh.employees.table.actions')
                ].map((h, i) => (
                  <th key={i} className="px-6 py-5 text-[11px] font-black text-slate-400 uppercase tracking-widest text-center">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((e, idx) => {
                let config = {};
                try { config = JSON.parse(e.indemnities_config || '{}'); } catch(err) {}
                const actives: any = {};
                const VARIABLE_CODES = ['IDR', 'FDK', 'TJT', 'TDF', 'TMR'];
                Object.keys(config).forEach(k => { 
                  if ((config as any)[k].active) {
                    actives[k] = VARIABLE_CODES.includes(k) ? (Number((config as any)[k].value) || 0) : true;
                  }
                });
                
                const res = calculerPaieComplete({
                  agentId: e.matricule, nom: e.full_name_ar || 'Agent', folio: e.folio, categorie: parseInt(e.category)||1,
                  indice: e.indice_minimal||0, points: e.points_echelon||0, indemnitesActives: actives
                });

                return (
                  <tr key={e.id} className="hover:bg-slate-50/50 transition-colors text-center group">
                    <td className="px-6 py-5 text-slate-300 font-mono text-xs">{idx + 1}</td>
                    <td className="px-6 py-5 font-black text-primary-600">{e.matricule}</td>
                    <td className="px-6 py-5 font-bold text-slate-700">{e.last_name || ''} {e.first_name || ''}</td>
                    <td className="px-6 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-tighter">{e.grade}</td>
                    <td className="px-6 py-5 text-sm font-black text-slate-600">{e.category}</td>
                    <td className="px-6 py-5 text-sm font-black text-slate-600">{e.echelon}</td>
                    <td className="px-6 py-5 font-black text-slate-800 text-sm whitespace-nowrap">{res?.gains?.brut?.toLocaleString() || 0} DA</td>
                    <td className="px-6 py-5 font-bold text-rose-500 text-xs whitespace-nowrap">-{res?.deductions?.CNAS?.toLocaleString() || 0} DA</td>
                    <td className="px-6 py-5 font-bold text-rose-500 text-xs whitespace-nowrap">-{res?.deductions?.IRG?.toLocaleString() || 0} DA</td>
                    <td className="px-6 py-5 font-black text-emerald-600 text-md bg-emerald-50 rounded-2xl m-2 inline-block px-4 py-2 shadow-sm border border-emerald-100">{res?.netAPayer?.toLocaleString() || 0} DA</td>
                    <td className="px-6 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">{e.folio}</td>
                    <td className="px-6 py-5 opacity-0 group-hover:opacity-100 flex justify-end gap-2">
                      <button onClick={() => { setEditEmployee(e); setFormData(e); setShowModal(true); }} className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all"><Edit3 size={16}/></button>
                      <button className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition-all"><Trash2 size={16}/></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-6">
          {filtered.map(e => (
            <div key={e.id} className="bg-white p-8 rounded-[3rem] shadow-lg border border-slate-100 hover:shadow-2xl transition-all relative group">
               <Avatar name={e.matricule} className="w-16 h-16 absolute -top-8 left-8 shadow-xl" />
               <div className="mt-4">
                  <p className="text-[10px] font-black text-primary-500 uppercase tracking-widest">{e.matricule}</p>
                  <h3 className="text-xl font-black text-slate-900">{e.last_name || ''} {e.first_name || ''}</h3>
                  <p className="text-xs font-bold text-slate-400 mt-1">{e.grade}</p>
               </div>
               <div className="mt-6 flex gap-4">
                  <div className="flex-1 bg-slate-50 p-4 rounded-3xl">
                     <p className="text-[9px] font-black text-slate-400 uppercase">Cat / Ech</p>
                     <p className="font-black text-slate-700">{e.category} / {e.echelon}</p>
                  </div>
                  <div className="flex-1 bg-slate-50 p-4 rounded-3xl">
                     <p className="text-[9px] font-black text-slate-400 uppercase">Sal. Base</p>
                     <p className="font-black text-slate-700">{(e.base_salary || 0).toLocaleString()} DA</p>
                  </div>
               </div>
               <button onClick={() => { setEditEmployee(e); setFormData(e); setShowModal(true); }} className="mt-6 w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-primary-600 transition-all opacity-0 group-hover:opacity-100">Fiche Agent</button>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white px-8 py-5 rounded-[2rem] border border-slate-100 shadow-sm">
          <div className="text-xs font-black text-slate-400 tracking-widest uppercase">
            Page {page} sur {totalPages} ({totalItems} agents)
          </div>
          <div className="flex gap-2">
            <button 
              disabled={page === 1}
              onClick={() => fetchEmployees(page - 1)}
              className="px-6 py-2.5 bg-slate-50 text-slate-600 rounded-xl font-bold text-xs disabled:opacity-30 hover:bg-slate-100 transition-all border border-slate-100"
            >
              PRÉCÉDENT
            </button>
            <button 
              disabled={page === totalPages}
              onClick={() => fetchEmployees(page + 1)}
              className="px-6 py-2.5 bg-primary-600 text-white rounded-xl font-bold text-xs disabled:opacity-30 hover:bg-primary-700 transition-all shadow-lg shadow-primary-500/20"
            >
              SUIVANT
            </button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[500] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-[4rem] shadow-2xl flex flex-col animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-10 bg-white border-b flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-black text-slate-900">{editEmployee ? t('rh.employees.form.update') : t('rh.employees.new_employee')}</h2>
                <div className="flex gap-4 mt-2">
                   <span className="text-[10px] bg-primary-100 text-primary-700 px-3 py-1 rounded-full font-black uppercase tracking-widest">{t('common.matricule')}: {formData.matricule || 'Auto'}</span>
                   <span className="text-[10px] bg-slate-100 text-slate-500 px-3 py-1 rounded-full font-black uppercase tracking-widest">{t('rh.employees.table.folio')}: {formData.folio}</span>
                </div>
              </div>
              <button onClick={() => setShowModal(false)} className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 hover:bg-red-500 hover:text-white transition-all"><X/></button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-10 space-y-8 bg-slate-50/50">
              {/* Personal Section */}
              <Section title={t('rh.employees.form.civil_status')} icon={User} color="bg-blue-500" open={sections.personal} onToggle={() => setSections(s => ({...s, personal: !s.personal}))}>
                <Field label={`${t('rh.employees.form.last_name')} & ${t('rh.employees.form.first_name')} (Latin) *`}><input className={inp} value={`${formData.last_name || ''} ${formData.first_name || ''}`} onChange={e => {
                  const parts = e.target.value.split(' ');
                  set('last_name', parts[0] || '');
                  set('first_name', parts.slice(1).join(' ') || '');
                }} placeholder="NOM Prénom" /></Field>
                <Field label={t('rh.employees.form.last_name_ar')} dir="rtl"><input className={inp} value={formData.last_name_ar} onChange={e => set('last_name_ar', e.target.value)} placeholder="اللقب بالعربية" /></Field>
                <Field label={t('rh.employees.form.first_name_ar')} dir="rtl"><input className={inp} value={formData.first_name_ar} onChange={e => set('first_name_ar', e.target.value)} placeholder="الاسم بالعربية" /></Field>
                <Field label={t('common.matricule')}><input className={inp} value={formData.matricule} onChange={e => set('matricule', e.target.value)} /></Field>
                <Field label={t('rh.employees.table.folio')}>
                  <select className={sel} value={formData.folio} onChange={e => set('folio', e.target.value)}>
                    {FOLIOS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </Field>
                <Field label={t('rh.employees.form.birth_date') + ' *'}><input type="date" className={inp} value={formData.birth_date} onChange={e => set('birth_date', e.target.value)} required /></Field>
                <Field label={t('rh.employees.form.gender')}>
                  <select className={sel} value={formData.gender} onChange={e => set('gender', e.target.value)}>
                    <option value="Masculin">{t('rh.employees.form.male')}</option>
                    <option value="Féminin">{t('rh.employees.form.female')}</option>
                  </select>
                </Field>

                {/* ── SITUATION FAMILIALE ── */}
                <Field label="Situation Familiale *" icon={Heart}>
                  <select required className={sel} value={formData.marital_status || formData.family_status || 'Célibataire'} onChange={e => { set('marital_status', e.target.value); set('family_status', e.target.value); }}>
                    {FAMILY_STATUS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="Nombre d'enfants à charge">
                  <input type="number" min={0} max={20} className={inp} value={formData.children_count} onChange={e => set('children_count', parseInt(e.target.value) || 0)} />
                </Field>
                {(formData.marital_status === 'Marié(e)' || formData.family_status === 'Marié(e)') && formData.children_count > 0 && (
                  <Field label="ℹ️ Allocations familiales" full>
                    <div className="w-full px-4 py-3 bg-amber-50 border border-amber-200 rounded-2xl text-sm font-bold text-amber-700 flex items-center gap-2">
                      <span>✅</span> Cet agent est éligible aux allocations familiales (marié + {formData.children_count} enfant{formData.children_count > 1 ? 's' : ''}).
                    </div>
                  </Field>
                )}
                <Field label="Lieu de naissance">
                  <input className={inp} value={formData.birth_place || ''} onChange={e => set('birth_place', e.target.value)} placeholder="Wilaya / Commune" />
                </Field>
                <Field label="Téléphone" icon={Phone}>
                  <input className={inp} value={formData.phone || ''} onChange={e => set('phone', e.target.value)} placeholder="0555 000 000" />
                </Field>
                <Field label="Email">
                  <input type="email" className={inp} value={formData.email || ''} onChange={e => set('email', e.target.value)} placeholder="email@exemple.com" />
                </Field>
                <Field label="Adresse" full>
                  <input className={inp} value={formData.address || ''} onChange={e => set('address', e.target.value)} placeholder="Adresse complète" />
                </Field>
              </Section>

              {/* Career Section */}
              <Section title={t('rh.employees.form.professional_info')} icon={Briefcase} color="bg-primary-500" open={sections.professional} onToggle={() => setSections(s => ({...s, professional: !s.professional}))}>
                <Field label={`${t('rh.employees.form.grade')} *`}>
                  <select className={sel} value={formData.grade} onChange={e => set('grade', e.target.value)}>
                    <option value="">Sélectionnez un grade...</option>
                    {getGrades().map(g => (
                      <option key={g.name} value={g.name}>
                        {g.name} {g.ref ? `(${g.ref})` : ''}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t('rh.employees.table.post')}>
                  <select className={sel} value={formData.post} onChange={e => set('post', e.target.value)}>
                    <option value="">Sélectionnez un poste...</option>
                    {POSTES_EXEMPLES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </Field>
                <Field label="Type de poste (Retraite)">
                  <select className={sel} value={formData.job_type || 'Poste normal'} onChange={e => set('job_type', e.target.value)}>
                    <option value="Poste normal">Poste normal (60 ans)</option>
                    <option value="Poste pénible">Poste pénible (55 ans)</option>
                    <option value="Poste dangereux">Poste dangereux (50 ans)</option>
                  </select>
                </Field>
                <Field label="Secteur"><select className={sel} value={formData.sector} onChange={e => set('sector', e.target.value)}>{SECTORS.map(s => <option key={s} value={s}>{s}</option>)}</select></Field>
                <Field label={t('rh.employees.table.category')}>
                  <select className={sel} value={formData.category} onChange={e => set('category', e.target.value)}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label={t('rh.employees.table.echelon')}>
                  <select className={sel} value={formData.echelon} onChange={e => set('echelon', e.target.value)}>
                    {ECHELONS.map(e => <option key={e} value={e}>{e}</option>)}
                  </select>
                </Field>
                <Field label={`${t('rh.retirements.table.seniority')} (Années)`}><input type="number" className={inp} value={formData.years_of_service} onChange={e => set('years_of_service', parseInt(e.target.value) || 0)} /></Field>
                <Field label="Date de Recrutement *"><input required type="date" className={inp} value={formData.recruitment_date} onChange={e => set('recruitment_date', e.target.value)} /></Field>
              </Section>

              {/* Retraite CNR Section */}
              <Section title="Retraite CNR" icon={Clock} color="bg-amber-500" open={sections.retraite} onToggle={() => setSections(s => ({...s, retraite: !s.retraite}))}>
                {(() => {
                  const today = new Date();
                  const bd = new Date(formData.birth_date || today);
                  const rd = new Date(formData.recruitment_date || today);
                  
                  // Use real values or fallback to simulation scenario if real values aren't fully set
                  let age = formData.birth_date ? Math.floor((today.getTime() - bd.getTime()) / (365.25 * 24 * 60 * 60 * 1000)) : 60;
                  
                  // Seniority is either the overridden years_of_service or calculated from recruitment
                  let sen = formData.years_of_service || (formData.recruitment_date ? Math.floor((today.getTime() - rd.getTime()) / (365.25 * 24 * 60 * 60 * 1000)) : 31);
                  
                  let legalAge = 60;
                  if (formData.job_type === 'Poste pénible') legalAge = 55;
                  if (formData.job_type === 'Poste dangereux') legalAge = 50;
                  if (formData.gender === 'Féminin') legalAge = Math.max(45, legalAge - 5); 

                  // Simulator specific logic
                  let diffYears = age - legalAge;
                  const isAnticipe = diffYears < 0;
                  
                  let baseTaux = Math.max(0, sen) * 2.5;
                  let finalTaux = Math.min(80, baseTaux); // Plafond légal : 80 %
                  
                  let lastBaseSalary = formData.base_salary || 85000; // Salaire de référence (Moyenne 60 derniers mois, fallback à 85k pour l'exemple target)
                  if (lastBaseSalary === 0) lastBaseSalary = 85000;
                  
                  let pensionAmount = lastBaseSalary * (finalTaux / 100);
                  
                  // Départ anticipé (-2 ans etc.) : Réduction proportionnelle (7.5% par an d'anticipation ou 15% pour 2 ans)
                  if (isAnticipe) {
                    const missingYears = Math.abs(diffYears);
                    const penaltyFactor = missingYears * 0.075; // 7.5% par an
                    pensionAmount = pensionAmount * (1 - Math.min(0.5, penaltyFactor));
                  }

                  const remYears = Math.max(0, legalAge - age);
                  const remMonths = 0; 
                  const remDays = 0;   
                  
                  let alertColor = "bg-emerald-50 text-emerald-600 border-emerald-200";
                  let alertIcon = <Check size={14}/>;
                  let alertText = "Départ dans plus de 2 ans / Prolongation";
                  if (remYears < 2 && remYears > 0) { alertColor = "bg-yellow-50 text-yellow-600 border-yellow-200"; alertIcon = <AlertCircle size={14}/>; alertText = "Départ dans moins de 2 ans"; }
                  if (remYears < 1 && remYears > 0) { alertColor = "bg-orange-50 text-orange-600 border-orange-200"; alertIcon = <AlertCircle size={14}/>; alertText = "Départ dans moins de 1 an"; }
                  if (remYears === 0 && age <= legalAge) { alertColor = "bg-red-50 text-red-600 border-red-200"; alertIcon = <AlertCircle size={14}/>; alertText = "Éligible au départ / Imminent"; }
                  if (diffYears > 0) { alertColor = "bg-blue-50 text-blue-600 border-blue-200"; alertIcon = <TrendingUp size={14}/>; alertText = `Prolongation de ${diffYears} an(s)`; }

                  return (
                    <div className="md:col-span-2 lg:col-span-3 space-y-6">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-white p-4 rounded-2xl border">
                          <p className="text-[10px] text-slate-400 font-black uppercase">Âge actuel</p>
                          <p className="text-xl font-black text-slate-800">{age} ans</p>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border">
                          <p className="text-[10px] text-slate-400 font-black uppercase">Années Service</p>
                          <p className="text-xl font-black text-slate-800">{sen} ans</p>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border">
                          <p className="text-[10px] text-slate-400 font-black uppercase">Âge Légal</p>
                          <p className="text-xl font-black text-primary-600">{legalAge} ans</p>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border">
                          <p className="text-[10px] text-slate-400 font-black uppercase">Anticipée</p>
                          <p className="text-xl font-black text-slate-800">{isAnticipe ? 'OUI' : 'NON'}</p>
                        </div>
                      </div>
                      
                      <div className={`p-4 rounded-xl border flex items-center gap-3 font-bold text-sm ${alertColor}`}>
                        {alertIcon} Statut Alerte : {alertText}
                      </div>

                      <div className="bg-slate-50 p-6 rounded-2xl border grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                           <p className="text-[10px] text-slate-400 font-black uppercase mb-1">Taux de Pension Acquis</p>
                           <p className="text-3xl font-black text-[#c8973a]">{finalTaux.toFixed(1)}%</p>
                        </div>
                        <div>
                           <p className="text-[10px] text-slate-400 font-black uppercase mb-1">Montant Mensuel Estimé</p>
                           <p className="text-3xl font-black text-emerald-600">{Math.round(pensionAmount).toLocaleString('fr-FR')} DA</p>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                         <div className="text-xs text-slate-500 font-bold max-w-sm">
                           La génération du dossier PDF nécessite la complétude de 8 documents officiels (Acte de naissance, Relevés de carrière, etc.).
                         </div>
                         <button type="button" onClick={() => generateRetraitePDF({ ...formData, age, seniority: sen, legalAge, taux: finalTaux, pensionAmount, remYears, remMonths, remDays })} className="px-6 py-3 bg-[#0a5c45] text-white font-black rounded-xl hover:bg-[#c8973a] transition-all flex items-center gap-2">
                           <FileText size={18}/> Exporter Dossier CNR PDF
                         </button>
                      </div>
                    </div>
                  );
                })()}
              </Section>
  
              {/* ── PAIEMENT CCP / BANQUE ── */}
              <div className="rounded-[2.5rem] border border-slate-200 overflow-hidden bg-white shadow-sm">
                <div className="p-6 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-violet-500 text-white shadow-lg"><CreditCard size={20} /></div>
                  <h3 className="font-bold text-slate-800 text-lg">Mode de paiement & Coordonnées bancaires *</h3>
                </div>
                <div className="p-8 pt-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <Field label="Mode de paiement *">
                    <select className={sel} value={formData.payment_method || 'CCP'} onChange={e => set('payment_method', e.target.value)}>
                      <option value="CCP">📮 CCP (Poste Algérienne)</option>
                      <option value="BANQUE">🏦 Compte Bancaire</option>
                    </select>
                  </Field>

                  {(formData.payment_method === 'CCP' || !formData.payment_method) && (
                    <Field label="Numéro CCP (format XXXXXXXX/XX) *" full>
                      <input
                        required
                        className={inp}
                        value={formData.ccp_number || ''}
                        onChange={e => { set('ccp_number', e.target.value); set('rib', e.target.value); }}
                        placeholder="12345678/01"
                        pattern="\d{8}/\d{2}"
                      />
                    </Field>
                  )}

                  {formData.payment_method === 'BANQUE' && (
                    <>
                      <Field label="Nom de la banque *">
                        <select className={sel} value={formData.bank_name || 'BNA'} onChange={e => set('bank_name', e.target.value)}>
                          {BANKS_ALGERIA.map(b => <option key={b} value={b}>{b}</option>)}
                        </select>
                      </Field>
                      <Field label="Numéro de compte (20 chiffres) *">
                        <input
                          required
                          className={inp}
                          value={formData.bank_account || ''}
                          onChange={e => { set('bank_account', e.target.value.replace(/\D/g, '').slice(0, 20)); set('rib', e.target.value); }}
                          placeholder="12345678901234567890"
                          maxLength={20}
                        />
                      </Field>
                      <Field label="Code agence">
                        <input
                          className={inp}
                          value={formData.bank_agency_code || ''}
                          onChange={e => set('bank_agency_code', e.target.value)}
                          placeholder="Code agence..."
                        />
                      </Field>
                    </>
                  )}
                </div>
              </div>

              {/* Indemnities Section */}
              <Section title="Configuration des Indemnités" icon={Coins} color="bg-emerald-500" open={sections.finance} onToggle={() => setSections(s => ({...s, finance: !s.finance}))}>
                <div className="md:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(INDEMNITES_LABELS).map(([code, label]: [string, any]) => {
                    let config = {};
                    try { config = JSON.parse(formData.indemnities_config || '{}'); } catch(err) {}
                     const isActive = (config as any)[code]?.active;
                    const isVariable = ['IDR', 'FDK', 'TJT', 'TDF', 'TMR'].includes(code);

                    return (
                      <div key={code} className={`p-4 rounded-2xl border transition-all flex flex-col gap-3 ${isActive ? 'bg-emerald-50 border-emerald-200 shadow-sm' : 'bg-white border-slate-100'}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isActive ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                              <ShieldAlert size={14} />
                            </div>
                            <div>
                              <p className="text-[10px] font-black uppercase text-slate-400">{code}</p>
                              <p className="font-bold text-slate-700 text-[11px] leading-tight">{label.fr || label.ar}</p>
                            </div>
                          </div>
                          <input 
                            type="checkbox" 
                            className="w-5 h-5 rounded border-slate-200 text-emerald-500 cursor-pointer"
                            checked={isActive || false}
                            onChange={(e) => {
                              const newConfig = { ...config, [code]: { ...(config as any)[code], active: e.target.checked } };
                              set('indemnities_config', JSON.stringify(newConfig));
                            }}
                          />
                        </div>
                        {isActive && isVariable && (
                          <div className="flex flex-col gap-1.5 pt-2 border-t border-emerald-100 animate-in fade-in slide-in-from-top-1">
                             <label className="text-[9px] font-black text-emerald-600 uppercase">Montant (DA)</label>
                             <input 
                                type="number"
                                className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-1.5 text-xs font-black text-slate-700 focus:ring-2 focus:ring-emerald-500 outline-none"
                                value={(config as any)[code]?.value || 0}
                                onChange={(e) => {
                                   const newConfig = { ...config, [code]: { ...(config as any)[code], value: Number(e.target.value) } };
                                   set('indemnities_config', JSON.stringify(newConfig));
                                }}
                             />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Section>

              {/* Simulation Section */}
              <div className="bg-slate-900 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-10 opacity-10"><Calculator size={150} /></div>
                <h3 className="text-xl font-black mb-8 flex items-center gap-3"><Calculator size={20} className="text-primary-400" /> Estimation de Paie Mensuelle</h3>
                
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 relative z-10">
                   <div className="space-y-1">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Salaire de Base</p>
                      <p className="text-2xl font-black text-white">{formData.base_salary?.toLocaleString()} DA</p>
                   </div>
                   <div className="space-y-1 border-l border-slate-800 pl-8">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Salaire Brut</p>
                      <p className="text-3xl font-black text-amber-400">{simulation?.gains.brut.toLocaleString() || '0'} DA</p>
                   </div>
                   <div className="space-y-1 border-l border-slate-800 pl-8">
                      <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Net à Payer (Ext.)</p>
                      <p className="text-4xl font-black text-emerald-400">{simulation?.netAPayer.toLocaleString() || '0'} DA</p>
                   </div>
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="flex justify-end gap-6 pt-6">
                <button type="button" onClick={() => setShowModal(false)} className="px-10 py-5 font-black uppercase text-slate-400 hover:text-slate-900 transition-colors">{t('monespace.admin_id') || 'Annuler'}</button>
                <button type="submit" disabled={loading} className="bg-primary-600 text-white px-10 py-5 rounded-3xl font-black shadow-2xl hover:bg-primary-700 transition-all">
                  {loading ? t('common.loading') : (editEmployee ? t('rh.employees.form.update') : t('rh.employees.form.save'))}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
