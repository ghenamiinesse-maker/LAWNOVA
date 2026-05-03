import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Calendar, User, Clock, CheckCircle, XCircle, 
  FileText, Plus, AlertCircle, ShieldCheck, UserCheck, X
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Absences() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [absences, setAbsences] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    employee_id: '', type: 'annual', 
    start_date: '', end_date: '', days_count: 1,
    reason: '', document_url: ''
  });
  const [user, setUser] = useState<any>(JSON.parse(localStorage.getItem('user') || '{}'));

  const fetchData = async () => {
    const [absRes, empRes] = await Promise.all([
      axios.get('/api/absences', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }}),
      axios.get('/api/employees/all', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }})
    ]);
    setAbsences(absRes.data);
    setEmployees(empRes.data);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await axios.post('/api/absences', formData, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    setShowModal(false);
    fetchData();
  };

  const validateAbsence = async (id: number, level: 'manager' | 'rh', status: string) => {
    const comment = prompt(`Commentaire pour ${status === 'Approuvé' ? 'approbation' : 'refus'} :`);
    await axios.patch(`/api/absences/${id}/validate`, { status, level, comment }, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    fetchData();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500" dir="ltr">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">{t('rh.absences.title')}</h1>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-slate-500 font-medium">{t('rh.absences.subtitle')}</p>
            <button 
              onClick={() => navigate('/legal-watch?query=الأمر 06-03')}
              className="px-2 py-0.5 bg-slate-100 hover:bg-primary-50 text-slate-500 hover:text-primary-600 rounded-lg text-[9px] font-black uppercase border border-slate-200 transition-all">
              📖 Ordonnance 06-03
            </button>
          </div>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 bg-primary-500 text-white px-8 py-4 rounded-2xl font-black shadow-xl shadow-primary-500/20 active:scale-95 transition-all"
        >
          <Plus size={20} />
          <span>{t('rh.absences.new_absence')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {absences.map((abs) => (
          <div key={abs.id} className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-8 group hover:border-primary-200 transition-all text-left">
            <div className="flex items-center space-x-6">
              <div className={`p-5 rounded-2xl ${abs.type === 'Injustifiée' ? 'bg-red-50 text-red-600' : 'bg-primary-50 text-primary-600'}`}>
                <Calendar size={32} />
              </div>
              <div className="space-y-1 text-left">
                <div className="flex items-center space-x-3">
                   <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">{abs.last_name || ''} {abs.first_name || ''} {abs.full_name_ar ? `(${abs.full_name_ar})` : ''}</h3>
                   <span className="text-[10px] font-black text-slate-400 bg-slate-50 px-2 py-1 rounded-lg">#{abs.matricule}</span>
                </div>
                <div className="flex flex-wrap items-center gap-6">
                    <div className="flex items-center space-x-2 text-xs font-bold text-slate-600">
                       <FileText size={14} className="text-primary-500" />
                       <span className="font-black">{t(`rh.absences.form.types.${abs.type.toLowerCase()}`, { defaultValue: abs.type })}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs font-bold text-slate-600">
                       <Clock size={14} className="text-slate-400" />
                       <span>{t('common.period')}: {abs.start_date} - {abs.end_date} ({abs.days_count} {t('common.day').toLowerCase()}s)</span>
                    </div>
                </div>
                {abs.reason && (
                  <p className="text-xs text-slate-400 mt-2 italic">"{abs.reason}"</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
                <div className="flex flex-col items-center gap-2">
                   <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Niveau 1: {t('roles.Manager')}</span>
                   <StatusBadge status={abs.manager_status} icon={UserCheck} t={t} />
                </div>
                <div className="flex flex-col items-center gap-2">
                   <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Niveau 2: {t('roles.RH')}</span>
                   <StatusBadge status={abs.rh_status} icon={ShieldCheck} t={t} />
                </div>

               <div className="h-12 w-px bg-slate-100 hidden xl:block"></div>

               {/* Validation Actions */}
               <div className="flex items-center gap-2">
                  {(['Manager', 'Admin'].includes(user.role)) && abs.manager_status === 'En attente' && (
                    <>
                      <button onClick={() => validateAbsence(abs.id, 'manager', 'Approuvé')} className="p-3 bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-500/20 hover:scale-110 transition-all"><CheckCircle size={18} /></button>
                      <button onClick={() => validateAbsence(abs.id, 'manager', 'Rejeté')} className="p-3 bg-red-500 text-white rounded-xl shadow-lg shadow-red-500/20 hover:scale-110 transition-all"><XCircle size={18} /></button>
                    </>
                  )}
                  {(['RH', 'Admin'].includes(user.role)) && abs.manager_status === 'Approuvé' && abs.rh_status === 'En attente' && (
                    <>
                      <button onClick={() => validateAbsence(abs.id, 'rh', 'Approuvé')} className="p-3 bg-primary-500 text-white rounded-xl shadow-lg shadow-primary-500/20 hover:scale-110 transition-all"><CheckCircle size={18} /></button>
                      <button onClick={() => validateAbsence(abs.id, 'rh', 'Rejeté')} className="p-3 bg-slate-400 text-white rounded-xl shadow-lg transition-all"><XCircle size={18} /></button>
                    </>
                  )}
               </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[3rem] w-full max-w-2xl shadow-2xl p-10 animate-in zoom-in duration-300">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">{t('rh.absences.new_absence')}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X size={24} className="text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">{t('rh.absences.form.employee_label')}</label>
                  <select required className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold text-slate-700 transition-all" value={formData.employee_id} onChange={e => setFormData({...formData, employee_id: e.target.value})}>
                    <option value="">{t('rh.absences.form.employee_placeholder')}</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.last_name || ''} {e.first_name || ''} ({e.matricule})</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">{t('rh.absences.form.type_label')}</label>
                  <select required className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold text-slate-700 transition-all" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
                    <option value="annual">{t('rh.absences.form.types.annual')}</option>
                    <option value="sick">{t('rh.absences.form.types.sick')}</option>
                    <option value="maternity">{t('rh.absences.form.types.maternity')}</option>
                    <option value="justified">{t('rh.absences.form.types.justified')}</option>
                    <option value="unjustified">{t('rh.absences.form.types.unjustified')}</option>
                    <option value="availability">{t('rh.absences.form.types.availability')}</option>
                    <option value="national_service">{t('rh.absences.form.types.national_service')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2 md:col-span-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">{t('rh.absences.form.start_date')}</label>
                  <input required type="date" className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold" value={formData.start_date} onChange={e => setFormData({...formData, start_date: e.target.value})} />
                </div>
                <div className="space-y-2 md:col-span-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">{t('rh.absences.form.end_date')}</label>
                  <input required type="date" className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold" value={formData.end_date} onChange={e => setFormData({...formData, end_date: e.target.value})} />
                </div>
                <div className="space-y-2 md:col-span-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">{t('rh.absences.form.total_days')}</label>
                  <input required type="number" min="1" className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold" value={formData.days_count} onChange={e => setFormData({...formData, days_count: parseInt(e.target.value)})} />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">{t('rh.absences.form.reason_label')}</label>
                <textarea className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold min-h-[100px]" placeholder={t('rh.absences.form.reason_placeholder')} value={formData.reason} onChange={e => setFormData({...formData, reason: e.target.value})} />
              </div>

              <div className="flex justify-end space-x-4 pt-8">
                <button type="button" onClick={() => setShowModal(false)} className="px-8 py-4 text-slate-400 font-black hover:bg-slate-50 rounded-2xl transition-all">{t('common.cancel') || 'Annuler'}</button>
                <button type="submit" className="px-10 py-4 bg-primary-500 text-white rounded-2xl font-black shadow-xl shadow-primary-500/20 hover:bg-primary-600 active:scale-95 transition-all">{t('rh.absences.form.submit')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status, icon: Icon, t }: any) {
  const styles = {
    'Approuvé': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Rejeté': 'bg-red-50 text-red-700 border-red-200',
    'En attente': 'bg-amber-50 text-amber-700 border-amber-200'
  }[status as string] || 'bg-slate-50 text-slate-400 border-slate-100';

  const label = {
    'Approuvé': t('common.status_approved'),
    'Rejeté': t('common.status_rejected'),
    'En attente': t('common.status_pending')
  }[status as string] || status;

  return (
    <div className={`px-4 py-2 rounded-xl flex items-center gap-2 border font-black text-[10px] uppercase tracking-wider ${styles}`}>
       <Icon size={12} />
       {label}
    </div>
  );
}
