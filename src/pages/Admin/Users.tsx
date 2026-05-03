import { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, Plus, Pencil, Trash2, Shield, X, Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const API = 'http://localhost:3001/api';
const ROLES = ['Admin', 'RH', 'Comptable', 'Salarié', 'Manager', 'Auditeur', 'Inspecteur', 'Trésorier'];
const ROLE_COLORS: Record<string, string> = {
  Admin: 'bg-red-100 text-red-800 border-red-200',
  RH: 'bg-blue-100 text-blue-800 border-blue-200',
  Comptable: 'bg-purple-100 text-purple-800 border-purple-200',
  'Salarié': 'bg-green-100 text-green-800 border-green-200',
  Manager: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Auditeur: 'bg-orange-100 text-orange-800 border-orange-200',
  Inspecteur: 'bg-gray-100 text-gray-800 border-gray-200',
  'Trésorier': 'bg-pink-100 text-pink-800 border-pink-200',
};
const ROLE_PERMISSIONS: Record<string, string[]> = {
  Admin: ['Accès complet', 'Contrôle d\'accès (RBAC)', 'Paramètres système', 'Veille Juridique (JORADP)'],
  RH: ['Répertoire Agents (901/902/912-TP)', 'Congés & Absences', 'Retraites CNR', 'Rendement (Mourdoubia)', 'Préparation Paie', 'Frais de Mission', 'Veille Juridique'],
  Comptable: ['Validation Paie (Finale)', 'États Comptables', 'Virements bancaires', 'Cotisations CNAS', 'Retenues IRG', 'Rapports Folios', 'Veille Juridique'],
  Manager: ['Tableau de Bord Équipe', 'Validation des Absences', 'Frais de Mission', 'Pointeuse Biométrique', 'Veille Juridique'],
  Trésorier: ['Paiement & Virements', 'Consultation Paie (Lecture)', 'Budget Organisation', 'Rapports Folios', 'Frais de Mission', 'Veille Juridique'],
  Auditeur: ['Lecture : Agents, Paie, Comptabilité', 'Portail Décisionnel', 'Historique des Actions', 'Veille Juridique'],
  Inspecteur: ['Rapports d\'Inspection', 'Agents (Lecture limitée)', 'Veille Juridique'],
  Salarié: ['Ma Fiche Agent', 'Mes Bulletins (PDF)', 'Déclarer Absences', 'Solde Congés', 'Frais de Mission', 'Veille Juridique'],
};

const emptyForm = { username: '', password: '', full_name: '', role: 'RH', department: '', email: '', is_active: 1 };

export default function UsersAdmin() {
  const { t } = useTranslation();
  const [users, setUsers] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [form, setForm] = useState(emptyForm);
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try { setUsers((await axios.get(`${API}/users`, { headers })).data); } catch {}
  };

  const openCreate = () => { setEditUser(null); setForm(emptyForm); setShowPwd(false); setModalOpen(true); };
  const openEdit = (u: any) => {
    setEditUser(u);
    setForm({ username: u.username, password: '', full_name: u.full_name, role: u.role, department: u.department || '', email: u.email || '', is_active: u.is_active });
    setShowPwd(false);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editUser) {
        const payload: any = { ...form };
        if (!payload.password) delete payload.password;
        await axios.put(`${API}/users/${editUser.id}`, payload, { headers });
        setMsg({ text: t('admin.users.msg.updated'), type: 'success' });
      } else {
        await axios.post(`${API}/users`, form, { headers });
        setMsg({ text: t('admin.users.msg.created'), type: 'success' });
      }
      fetchUsers();
      setModalOpen(false);
    } catch (err: any) {
      setMsg({ text: err.response?.data?.error || t('common.server_error'), type: 'error' });
    } finally {
      setLoading(false);
      setTimeout(() => setMsg(null), 4000);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(t('admin.users.delete_confirm', { name }))) return;
    await axios.delete(`${API}/users/${id}`, { headers });
    fetchUsers();
  };

  const toggleActive = async (u: any) => {
    await axios.put(`${API}/users/${u.id}`, { ...u, is_active: u.is_active ? 0 : 1 }, { headers });
    fetchUsers();
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center gap-3">
            <Shield className="text-primary-500" size={28} /> {t('admin.users.title')}
          </h1>
          <p className="text-gray-500 mt-1">{t('admin.users.subtitle')}</p>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 bg-primary-500 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-primary-600 transition shadow-lg">
          <Plus size={18} /> {t('admin.users.new_user')}
        </button>
      </div>

      {msg && (
        <div className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold ${msg.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {msg.type === 'success' ? <CheckCircle size={18} /> : <XCircle size={18} />} {msg.text}
        </div>
      )}

      {/* Tableau des rôles */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {ROLES.map(role => (
          <div key={role} className={`rounded-xl border-2 p-4 ${ROLE_COLORS[role === 'Administrateur' ? 'Admin' : role] || ROLE_COLORS[role]}`}>
            <div className="font-black text-sm mb-2">{role}</div>
            <ul className="space-y-0.5">
              {(ROLE_PERMISSIONS[role] || []).map(p => (
                <li key={p} className="text-xs flex items-center gap-1.5 opacity-80">
                  <span className="w-1 h-1 rounded-full bg-current"></span> {p}
                </li>
              ))}
            </ul>
            <div className="mt-3 font-bold text-xs">
              {users.filter(u => u.role === role).length} {t('admin.users.account_count')}
            </div>
          </div>
        ))}
      </div>

      {/* Liste utilisateurs */}
      <div className="bg-white rounded-2xl shadow border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-primary-500 text-white">
            <tr>
              {[t('admin.users.table.user'), t('admin.users.table.role'), t('admin.users.table.dept'), 'Email', t('admin.users.table.last_login'), t('common.status'), t('common.actions')].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50 transition">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-black text-sm">
                      {(u.full_name || 'U')[0]}
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 text-sm">{u.full_name}</div>
                      <div className="text-xs text-gray-400">{u.username}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full border text-xs font-bold ${ROLE_COLORS[u.role === 'Administrateur' ? 'Admin' : u.role] || ROLE_COLORS[u.role] || ''}`}>{u.role}</span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">{u.department || '—'}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{u.email || '—'}</td>
                <td className="px-4 py-3 text-xs text-gray-400">
                  {u.last_login ? new Date(u.last_login).toLocaleString('fr-DZ') : t('common.never')}
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => toggleActive(u)}
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {u.is_active ? t('admin.users.table.active') : t('admin.users.table.inactive')}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(u)} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => handleDelete(u.id, u.full_name)} className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-black text-gray-900">
                {editUser ? t('admin.users.modal.edit') : t('admin.users.modal.create')}
              </h2>
              <button onClick={() => setModalOpen(false)} className="p-2 rounded-lg hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-bold text-gray-700 mb-1">{t('admin.users.form.full_name')}</label>
                  <input value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} required
                    className="w-full border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary-300 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">{t('admin.users.form.username')}</label>
                  <input value={form.username} onChange={e => setForm({...form, username: e.target.value})} required
                    disabled={!!editUser}
                    className="w-full border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary-300 outline-none disabled:bg-gray-50" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">
                    {t('admin.users.form.password')} {editUser && <span className="text-xs text-gray-400">({t('admin.users.form.pwd_hint')})</span>}
                  </label>
                  <div className="relative">
                    <input type={showPwd ? 'text' : 'password'} value={form.password} onChange={e => setForm({...form, password: e.target.value})}
                      required={!editUser}
                      className="w-full border rounded-xl px-3 py-2 pr-10 text-sm focus:ring-2 focus:ring-primary-300 outline-none" />
                    <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-2.5 text-gray-400">
                      {showPwd ? <EyeOff size={16}/> : <Eye size={16}/>}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">{t('admin.users.table.role')}</label>
                  <select value={form.role} onChange={e => setForm({...form, role: e.target.value})}
                    className="w-full border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary-300 outline-none">
                    {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">{t('admin.users.table.dept')}</label>
                  <input value={form.department} onChange={e => setForm({...form, department: e.target.value})}
                    className="w-full border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary-300 outline-none" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-bold text-gray-700 mb-1">Email</label>
                  <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
                    className="w-full border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary-300 outline-none" />
                </div>
                {editUser && (
                  <div className="col-span-2 flex items-center gap-3">
                    <input type="checkbox" id="is_active" checked={!!form.is_active} onChange={e => setForm({...form, is_active: e.target.checked ? 1 : 0})}
                      className="w-4 h-4 accent-primary-500" />
                    <label htmlFor="is_active" className="text-sm font-bold text-gray-700">{t('admin.users.form.active_account')}</label>
                  </div>
                )}
              </div>

              {/* Permissions aperçu */}
              {form.role && (
                <div className={`rounded-xl border p-3 ${ROLE_COLORS[form.role]}`}>
                  <div className="font-bold text-xs mb-1">{t('admin.users.form.role_perms', { role: form.role })}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(ROLE_PERMISSIONS[form.role] || []).map(p => (
                      <span key={p} className="bg-white/60 rounded-full px-2 py-0.5 text-xs">{p}</span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)}
                  className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-xl font-bold hover:bg-gray-50 transition">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={loading}
                  className="flex-1 bg-primary-500 text-white py-2.5 rounded-xl font-bold hover:bg-primary-600 transition disabled:opacity-60">
                  {loading ? t('common.saving') : editUser ? t('common.update') : t('common.create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
