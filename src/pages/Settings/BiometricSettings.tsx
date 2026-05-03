import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Fingerprint, Wifi, WifiOff, Upload, RefreshCw, Download, CheckCircle, XCircle, Clock, AlertTriangle, Settings2, Users, Building2, Save } from 'lucide-react';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

const STATUS_STYLE: Record<string, string> = {
  'PRESENT': 'bg-green-100 text-green-700 border-green-200',
  'ABSENT': 'bg-red-100 text-red-700 border-red-200',
  'RETARD': 'bg-orange-100 text-orange-700 border-orange-200',
  'Non pointé': 'bg-gray-100 text-gray-500 border-gray-200',
};

export default function BiometricSettings() {
  const [settings, setSettings] = useState<any>({
    device_ip: '192.168.1.100', device_port: 4370, protocol: 'HTTP',
    api_url: '', api_token: '', sync_frequency: 'daily', expected_check_in: '08:00', is_enabled: 0,
  });
  const [companySettings, setCompanySettings] = useState<any>({
    wilaya: 'NAAMA', organisme_nom: '', ordonnateur_adresse: '', rib_emetteur: '',
  });
  const [companySaved, setCompanySaved] = useState(false);
  const [tab, setTab] = useState<'attendance' | 'import' | 'config' | 'company'>('attendance');
  const [attendance, setAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const [importLog, setImportLog] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchSettings();
    fetchCompanySettings();
    fetchAttendance();
    const interval = setInterval(fetchAttendance, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await axios.get(`${API}/settings/biometric`, { headers: hdrs() });
      if (data) setSettings((prev: any) => ({ ...prev, ...data }));
    } catch {}
  };

  const fetchCompanySettings = async () => {
    try {
      const { data } = await axios.get(`${API}/settings/company`, { headers: hdrs() });
      if (data) setCompanySettings(data);
    } catch {}
  };

  const saveCompanySettings = async () => {
    setLoading(true);
    try {
      await axios.post(`${API}/settings/company`, companySettings, { headers: hdrs() });
      setCompanySaved(true);
      setTimeout(() => setCompanySaved(false), 3000);
    } catch (err: any) {
      alert(`Erreur : ${err.response?.data?.error || 'Sauvegarde échouée'}`);
    } finally { setLoading(false); }
  };

  const fetchAttendance = async () => {
    try {
      const { data } = await axios.get(`${API}/biometric/attendance/today`, { headers: hdrs() });
      setAttendance(data);
    } catch {}
  };

  const saveSettings = async () => {
    setLoading(true);
    try {
      await axios.post(`${API}/settings/biometric`, settings, { headers: hdrs() });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally { setLoading(false); }
  };

  const testConnection = async () => {
    setTestResult('Test en cours...');
    try {
      const url = `http://${settings.device_ip}:${settings.device_port}/ping`;
      await axios.get(url, { timeout: 3000 });
      setTestResult('✅ Connexion réussie à la pointeuse !');
    } catch {
      setTestResult('❌ Impossible de joindre la pointeuse (hors ligne ou IP incorrecte)');
    }
  };

  // Parse CSV/TXT import
  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text.trim().split('\n').filter(Boolean);
      const records: any[] = [];

      lines.forEach((line) => {
        // Support CSV and TAB delimited
        const parts = line.split(/[,;\t]+/).map(p => p.trim().replace(/"/g, ''));
        if (parts.length < 3) return;
        // Try to detect format: matricule, date, time, type?
        const rec: any = {};
        if (parts[0]?.match(/^\d{4,}/)) {
          rec.matricule = parts[0];
          rec.date = parts[1] || new Date().toISOString().split('T')[0];
          rec.check_in = parts[2] || '';
          rec.check_out = parts[3] || '';
          const t = (parts[4] || 'PRESENT').toUpperCase();
          rec.status = ['PRESENT', 'ABSENT', 'RETARD'].includes(t) ? t : 'PRESENT';
        }
        if (rec.matricule) records.push(rec);
      });
      setImportPreview(records);
    };
    reader.readAsText(file);
  };

  const submitImport = async () => {
    if (!importPreview.length) return;
    setLoading(true);
    try {
      const { data } = await axios.post(`${API}/biometric/import`, { records: importPreview }, { headers: hdrs() });
      setImportLog(`✅ Import réussi : ${data.imported} enregistrements importés${data.errors?.length ? `, ${data.errors.length} erreurs : ${data.errors.join(', ')}` : ''}`);
      setImportPreview([]);
      if (fileRef.current) fileRef.current.value = '';
      fetchAttendance();
    } catch (err: any) {
      setImportLog(`❌ Erreur : ${err.response?.data?.error || 'Import échoué'}`);
    } finally { setLoading(false); }
  };

  const statsPresent = attendance.filter(a => a.status === 'PRESENT').length;
  const statsAbsent = attendance.filter(a => a.status === 'ABSENT').length;
  const statsRetard = attendance.filter(a => a.status === 'RETARD').length;
  const statsNP = attendance.filter(a => a.status === 'Non pointé').length;

  const TABS = [
    { key: 'attendance', label: 'Présences Temps Réel', icon: Users },
    { key: 'import', label: 'Import Fichier', icon: Upload },
    { key: 'config', label: 'Configuration Pointeuse', icon: Settings2 },
    { key: 'company', label: 'Paramètres Entreprise', icon: Building2 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3">
            <Fingerprint className="text-primary-500" size={32} /> Pointeuse Biométrique
          </h1>
          <p className="text-slate-500">Gestion des présences et intégration pointeuse</p>
        </div>
        <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm border ${settings.is_enabled ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-600 border-red-200'}`}>
          {settings.is_enabled ? <Wifi size={16} /> : <WifiOff size={16} />}
          {settings.is_enabled ? 'Pointeuse connectée' : 'Pointeuse déconnectée'}
        </div>
      </div>

      {/* Stats résumé */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Présents', value: statsPresent, icon: CheckCircle, style: 'text-green-600 bg-green-50 border-green-200' },
          { label: 'Absents', value: statsAbsent, icon: XCircle, style: 'text-red-600 bg-red-50 border-red-200' },
          { label: 'Retards', value: statsRetard, icon: Clock, style: 'text-orange-600 bg-orange-50 border-orange-200' },
          { label: 'Non pointés', value: statsNP, icon: AlertTriangle, style: 'text-gray-600 bg-gray-50 border-gray-200' },
        ].map(({ label, value, icon: Icon, style }) => (
          <div key={label} className={`rounded-2xl border-2 p-5 ${style}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-black uppercase tracking-wider opacity-70">{label}</span>
              <Icon size={20} />
            </div>
            <div className="text-4xl font-black">{value}</div>
            <div className="text-xs mt-1 opacity-60">{new Date().toLocaleDateString('fr-DZ')}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-0">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key as any)}
            className={`flex items-center gap-2 px-5 py-3 font-bold text-sm rounded-t-xl -mb-px transition border border-b-0 ${tab === key ? 'bg-white border-slate-200 text-primary-600' : 'text-slate-500 hover:text-slate-700 border-transparent'}`}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {/* Tab: Présences */}
      {tab === 'attendance' && (
        <div className="bg-white rounded-2xl shadow border border-slate-100 overflow-hidden">
          <div className="p-4 flex items-center justify-between border-b">
            <h2 className="font-black text-slate-800">Tableau de présence — {new Date().toLocaleDateString('fr-DZ', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
            <button onClick={fetchAttendance} className="flex items-center gap-2 text-primary-600 font-bold text-sm hover:bg-primary-50 px-3 py-2 rounded-xl transition">
              <RefreshCw size={14} /> Actualiser
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b">
                <tr>
                  {['Matricule', 'Nom & Prénom', 'Service', 'Statut', 'Entrée', 'Sortie', 'Retard'].map(h =>
                    <th key={h} className="px-4 py-3 text-left text-xs font-black text-slate-500 uppercase tracking-wider">{h}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {attendance.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-mono font-bold text-primary-600">{emp.matricule}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">{emp.last_name?.toUpperCase()} {emp.first_name}</td>
                    <td className="px-4 py-3 text-slate-500">{emp.service}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full border text-xs font-black ${STATUS_STYLE[emp.status] || STATUS_STYLE['Non pointé']}`}>
                        {emp.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm text-slate-600">{emp.check_in || '—'}</td>
                    <td className="px-4 py-3 font-mono text-sm text-slate-600">{emp.check_out || '—'}</td>
                    <td className="px-4 py-3">
                      {emp.minutes_late > 0 ? (
                        <span className="text-orange-600 font-bold text-sm">{emp.minutes_late} min</span>
                      ) : emp.status === 'PRESENT' ? (
                        <span className="text-green-500 text-sm">À l'heure</span>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-3 border-t bg-slate-50 flex justify-end">
            <button className="flex items-center gap-2 text-slate-600 font-bold text-sm hover:bg-slate-100 px-3 py-2 rounded-xl transition">
              <Download size={14} /> Exporter rapport journalier
            </button>
          </div>
        </div>
      )}

      {/* Tab: Import */}
      {tab === 'import' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-black text-slate-800 mb-4 flex items-center gap-2"><Upload size={20} />Importer un fichier pointeuse</h2>
            <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-8 text-center">
              <Fingerprint size={40} className="mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500 font-bold mb-1">Glissez ou sélectionnez un fichier</p>
              <p className="text-xs text-slate-400 mb-4">Formats supportés : CSV, TXT, Excel (colonnes : matricule, date, entrée, sortie, statut)</p>
              <input ref={fileRef} type="file" accept=".csv,.txt,.xlsx,.xls" className="hidden" onChange={handleFileImport} />
              <button onClick={() => fileRef.current?.click()}
                className="bg-primary-500 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-primary-600 transition">
                Choisir un fichier
              </button>
            </div>

            {/* Format exemple */}
            <div className="mt-4 p-4 bg-gray-50 rounded-xl">
              <p className="text-xs font-black text-gray-500 mb-2">FORMAT CSV ATTENDU :</p>
              <code className="text-xs font-mono text-gray-600">
                matricule,date,heure_entree,heure_sortie,statut<br/>
                901001,2026-03-29,07:55,17:02,PRESENT<br/>
                901002,2026-03-29,08:22,17:00,RETARD<br/>
                902001,2026-03-29,,,ABSENT
              </code>
            </div>
          </div>

          {/* Prévisualisation */}
          {importPreview.length > 0 && (
            <div className="bg-white rounded-2xl border border-primary-200 overflow-hidden">
              <div className="p-4 bg-primary-50 border-b border-primary-200 flex items-center justify-between">
                <h3 className="font-black text-primary-800">{importPreview.length} ligne(s) détectée(s) — Prévisualisation</h3>
                <button onClick={submitImport} disabled={loading}
                  className="bg-primary-500 text-white px-5 py-2 rounded-xl font-bold hover:bg-primary-600 transition disabled:opacity-60 flex items-center gap-2">
                  <Upload size={16} /> {loading ? 'Import...' : 'Confirmer l\'import'}
                </button>
              </div>
              <div className="overflow-x-auto max-h-64">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 sticky top-0">
                    <tr>
                      {['Matricule', 'Date', 'Entrée', 'Sortie', 'Statut'].map(h =>
                        <th key={h} className="px-3 py-2 text-left text-xs font-black text-slate-500 uppercase">{h}</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {importPreview.slice(0, 50).map((rec, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-mono font-bold text-primary-600">{rec.matricule}</td>
                        <td className="px-3 py-2">{rec.date}</td>
                        <td className="px-3 py-2 font-mono">{rec.check_in || '—'}</td>
                        <td className="px-3 py-2 font-mono">{rec.check_out || '—'}</td>
                        <td className="px-3 py-2">
                          <span className={`px-2 py-0.5 rounded-full border text-xs font-black ${STATUS_STYLE[rec.status] || STATUS_STYLE['Non pointé']}`}>
                            {rec.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {importLog && (
            <div className={`p-4 rounded-xl font-bold text-sm ${importLog.startsWith('✅') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
              {importLog}
            </div>
          )}
        </div>
      )}

      {/* Tab: Configuration */}
      {tab === 'config' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <h2 className="font-black text-slate-800 flex items-center gap-2"><Settings2 size={20} />Configuration de la pointeuse biométrique</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { label: "Adresse IP de la pointeuse", key: 'device_ip', placeholder: '192.168.1.100' },
              { label: "Port de connexion", key: 'device_port', type: 'number', placeholder: '4370' },
            ].map(f => (
              <div key={f.key} className="space-y-1">
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider">{f.label}</label>
                <input type={f.type || 'text'} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary-300 outline-none"
                  value={settings[f.key] || ''} onChange={e => setSettings((s: any) => ({ ...s, [f.key]: e.target.value }))}
                  placeholder={f.placeholder} />
              </div>
            ))}
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-500 uppercase tracking-wider">Protocole</label>
              <select className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-primary-300 outline-none"
                value={settings.protocol} onChange={e => setSettings((s: any) => ({ ...s, protocol: e.target.value }))}>
                <option>HTTP</option><option>HTTPS</option><option>SDK</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-500 uppercase tracking-wider">URL API (override)</label>
              <input className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary-300 outline-none"
                value={settings.api_url || ''} onChange={e => setSettings((s: any) => ({ ...s, api_url: e.target.value }))}
                placeholder="http://..." />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-500 uppercase tracking-wider">Token d'authentification</label>
              <input type="password" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary-300 outline-none"
                value={settings.api_token || ''} onChange={e => setSettings((s: any) => ({ ...s, api_token: e.target.value }))}
                placeholder="Bearer token..." />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-500 uppercase tracking-wider">Fréquence de synchronisation</label>
              <select className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-primary-300 outline-none"
                value={settings.sync_frequency} onChange={e => setSettings((s: any) => ({ ...s, sync_frequency: e.target.value }))}>
                <option value="realtime">Temps réel</option>
                <option value="hourly">Toutes les heures</option>
                <option value="daily">Quotidien</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-500 uppercase tracking-wider">Heure d'arrivée attendue</label>
              <input type="time" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary-300 outline-none"
                value={settings.expected_check_in || '08:00'} onChange={e => setSettings((s: any) => ({ ...s, expected_check_in: e.target.value }))} />
            </div>
            <div className="flex items-center gap-3 pt-4">
              <input type="checkbox" id="enabled" className="w-5 h-5 accent-primary-500"
                checked={!!settings.is_enabled} onChange={e => setSettings((s: any) => ({ ...s, is_enabled: e.target.checked ? 1 : 0 }))} />
              <label htmlFor="enabled" className="text-sm font-black text-slate-700">Activer l'intégration biométrique</label>
            </div>
          </div>

          {testResult && (
            <div className={`p-3 rounded-xl text-sm font-bold ${testResult.includes('✅') ? 'bg-green-50 text-green-700' : testResult.includes('❌') ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'}`}>
              {testResult}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button onClick={testConnection} className="flex items-center gap-2 border border-primary-300 text-primary-700 px-5 py-2.5 rounded-xl font-bold hover:bg-primary-50 transition">
              <Wifi size={16} /> Tester la connexion
            </button>
            <button onClick={saveSettings} disabled={loading}
              className="flex items-center gap-2 bg-primary-500 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-primary-600 transition disabled:opacity-60">
              {saved ? <CheckCircle size={16} /> : <Settings2 size={16} />}
              {saved ? 'Sauvegardé !' : loading ? 'Sauvegarde...' : 'Sauvegarder la configuration'}
            </button>
          </div>

          {/* Endpoint API doc */}
          <div className="mt-4 p-5 bg-slate-900 rounded-2xl">
            <p className="text-slate-300 text-xs font-black mb-3 uppercase tracking-wider">Endpoint API — Synchronisation pointeuse</p>
            <code className="text-green-400 text-xs font-mono leading-relaxed">
              POST http://localhost:3001/api/biometric/sync<br/>
              <span className="text-slate-400">// Corps de la requête (batch) :</span><br/>
              {'{'}<br/>
              &nbsp;&nbsp;"device_id": "POINTEUSE_001",<br/>
              &nbsp;&nbsp;"records": [<br/>
              &nbsp;&nbsp;&nbsp;&nbsp;{'{'}"matricule": "901001", "date": "2026-03-29",<br/>
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;"heure": "08:05", "statut": "PRESENT"{'}'}<br/>
              &nbsp;&nbsp;]<br/>
              {'}'}
            </code>
          </div>
        </div>
      )}

      {/* Tab: Paramètres Entreprise */}
      {tab === 'company' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <div>
            <h2 className="font-black text-slate-800 text-lg flex items-center gap-2 mb-1">
              <Building2 size={22} className="text-primary-500" /> Paramètres de l&apos;Entreprise
            </h2>
            <p className="text-slate-500 text-sm">Ces informations sont utilisées pour générer les Avis de Virement officiels.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              { label: 'Wilaya (ex: NAAMA)', key: 'wilaya', placeholder: 'NAAMA' },
              { label: "Nom de l'Organisme", key: 'organisme_nom', placeholder: 'Commune de Méchria' },
              { label: "Adresse de l'Ordonnateur", key: 'ordonnateur_adresse', placeholder: '12 Rue de la Paix, Méchria, Naâma' },
              { label: 'RIB Compte Émetteur', key: 'rib_emetteur', placeholder: '002 00001 0000000000 00' },
            ].map(f => (
              <div key={f.key} className="space-y-1">
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider">{f.label}</label>
                <input
                  type="text"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-300 outline-none"
                  value={companySettings[f.key] || ''}
                  onChange={e => setCompanySettings((s: any) => ({ ...s, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                />
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-700">
            <span className="font-black">ℹ️ Note :</span> Ces données apparaîtront dans l'en-tête de tous les PDFs d'Avis de Virement (Trésorerie de la Wilaya de <strong>{companySettings.wilaya || '...'}</strong>).
          </div>

          <div className="pt-2">
            <button
              onClick={saveCompanySettings}
              disabled={loading}
              className="flex items-center gap-2 bg-primary-500 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-primary-600 transition disabled:opacity-60"
            >
              {companySaved ? <CheckCircle size={16} /> : <Save size={16} />}
              {companySaved ? '✅ Sauvegardé !' : loading ? 'Sauvegarde...' : 'Sauvegarder les paramètres'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
