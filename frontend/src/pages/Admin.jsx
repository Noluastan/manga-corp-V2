import React, { useEffect, useState } from 'react';
import './Admin.css';

// Use same-origin by default so production behind Nginx reverse proxy works without extra config.
// In development, setupProxy.js will proxy /api to http://localhost:4000
const API = process.env.REACT_APP_ADMIN_API || '';

export default function Admin() {
  // Token uniquement en mémoire (pas de persistance)
  const [token, setToken] = useState('');
  const [login, setLogin] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [series, setSeries] = useState([]);
  const [form, setForm] = useState({ seriesSlug: '', chapterFolder: '' });
  const [files, setFiles] = useState([]);
  // Panel: rendre inaccessible un chapitre
  const [flags, setFlags] = useState({}); // { [seriesSlug]: { [chapterFolder]: boolean } }
  const [disableSeries, setDisableSeries] = useState('');
  const [disableChapter, setDisableChapter] = useState('');
  const [chaptersForSeries, setChaptersForSeries] = useState([]); // [{folder, number?, title?}]
  const [busyToggle, setBusyToggle] = useState(false);
  const [apiHealth, setApiHealth] = useState({ ok: false, checked: false });

  useEffect(() => { setToken(''); }, []);

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/api/series`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setSeries(d.series || []))
      .catch(() => {});
  }, [token]);

  // Ping API health for quick diagnostics
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch(`${API}/api/health`, { cache: 'no-store' });
        if (!cancelled) setApiHealth({ ok: r.ok, checked: true });
      } catch {
        if (!cancelled) setApiHealth({ ok: false, checked: true });
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Charger les flags actuels (lecture via l'API backend pour éviter le cache)
  useEffect(() => {
    const loadFlags = async () => {
      try {
        const r = await fetch(`${API}/api/chapters/flags`, { cache: 'no-store' });
        if (!r.ok) return;
        const j = await r.json();
        if (j && typeof j === 'object') setFlags(j);
      } catch {}
    };
    loadFlags();
  }, []);

  // Quand une série est sélectionnée dans le panel de désactivation, charger sa liste de chapitres
  useEffect(() => {
    if (!disableSeries) { setChaptersForSeries([]); setDisableChapter(''); return; }
    let cancelled = false;
    const loadChapters = async () => {
      try {
        // Essayer d'abord le manifest par série
        const res = await fetch(`/chapters/${disableSeries}/chapters.json?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const per = await res.json();
          const list = Array.isArray(per?.chapters) ? per.chapters : [];
          const mapped = list.map(ch => ({ folder: ch.route || ch.folder, number: ch.number, title: ch.title || ch.name }));
          if (!cancelled) setChaptersForSeries(mapped);
          return;
        }
      } catch {}
      // Sinon fallback vers data globale
      try {
        const res2 = await fetch(`/data/chapters-data.json?t=${Date.now()}`, { cache: 'no-store' });
        if (res2.ok) {
          const data = await res2.json();
          const list = Array.isArray(data?.[disableSeries]) ? data[disableSeries] : [];
          const mapped = list.map(ch => ({ folder: ch.folder, number: ch.number, title: ch.title || ch.name }));
          if (!cancelled) setChaptersForSeries(mapped);
        }
      } catch {}
    };
    loadChapters();
    return () => { cancelled = true; };
  }, [disableSeries]);

  const doLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const r = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(login),
      });
      if (!r.ok) throw new Error('Identifiants invalides');
      const { token: t } = await r.json();
      setToken(t);
      setLogin({ username: '', password: '' });
    } catch (err) {
      setError(err.message || 'Erreur de connexion');
    }
  };

  const logout = () => {
    setToken('');
    setFiles([]);
    setForm({ seriesSlug: '', chapterFolder: '' });
  };

  const upload = async (e) => {
    e.preventDefault();
    if (!form.seriesSlug || !form.chapterFolder || files.length === 0) return alert('Champs incomplets');
    const fd = new FormData();
    fd.append('seriesSlug', form.seriesSlug);
    fd.append('chapterFolder', form.chapterFolder);
    for (const f of files) fd.append('files', f, f.name);
    const r = await fetch(`${API}/api/chapters/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
    const data = await r.json();
    if (!r.ok) return alert(data.error || 'Erreur upload');
    alert(`Upload OK (${data.uploaded} fichiers). Index mis à jour.`);
    setFiles([]);
  };

  const toggleDisabled = async () => {
    if (!disableSeries || !disableChapter) return alert('Veuillez sélectionner la série et le chapitre');
    const current = !!(flags?.[disableSeries]?.[disableChapter]);
    setBusyToggle(true);
    try {
      const r = await fetch(`${API}/api/chapters/flags`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ seriesSlug: disableSeries, chapterFolder: disableChapter, disabled: !current }),
      });
      // Try to read JSON error; fallback to text; include status code for easier debug
      let payload = null;
      try { payload = await r.json(); } catch {
        try { payload = await r.text(); } catch {}
      }
      if (!r.ok) {
        const detail = (payload && typeof payload === 'object' && payload.error) ? payload.error : (typeof payload === 'string' ? payload : '');
        throw new Error(detail ? `HTTP ${r.status} — ${detail}` : `Erreur lors de la mise à jour (HTTP ${r.status})`);
      }
      // Mettre à jour localement
      setFlags(prev => {
        const next = { ...prev };
        if (!next[disableSeries]) next[disableSeries] = {};
        next[disableSeries] = { ...next[disableSeries], [disableChapter]: !current };
        return next;
      });
      alert(!current ? 'Chapitre rendu inaccessible.' : 'Chapitre réactivé.');
    } catch (e) {
      console.error('Toggle flags error:', e);
      alert(e.message || 'Erreur lors de la mise à jour');
    } finally {
      setBusyToggle(false);
    }
  };

  if (!token) {
    return (
      <main className="admin-container">
        <h1 style={{ marginBottom: 8, color: '#7878bd' }}>Espace Admin</h1>
        <p className="hint">Page réservée à l’équipe. Veuillez vous connecter.</p>
        <form onSubmit={doLogin} style={{ display: 'grid', gap: 10, maxWidth: 520 }}>
          <div className="field">
            <label>Utilisateur</label>
            <input className="input" placeholder="Utilisateur" value={login.username} onChange={e => setLogin(s => ({ ...s, username: e.target.value }))} />
          </div>
          <div className="field">
            <label>Mot de passe</label>
            <input className="input" placeholder="Mot de passe" type="password" value={login.password} onChange={e => setLogin(s => ({ ...s, password: e.target.value }))} />
          </div>
          {error && <div style={{ color: '#e11d48', fontSize: 13 }}>{error}</div>}
          <button type="submit">Se connecter</button>
        </form>
      </main>
    );
  }

  return (
    <main className="admin-container">
      <div className="admin-header">
        <h1 style={{ color: '#7878bd' }}>Admin — Ajouter un chapitre</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div title={`API: ${API}`} style={{ fontSize: 12, color: apiHealth.ok ? '#10b981' : '#f59e0b' }}>
            API {apiHealth.checked ? (apiHealth.ok ? 'OK' : 'indisponible') : '...'}
          </div>
          <button onClick={logout} title="Déconnexion">Déconnexion</button>
        </div>
      </div>

      <form onSubmit={upload} style={{ marginTop: 16, display: 'grid', gap: 12 }}>
        <div className="row">
          <div className="col field">
            <label>Série existante</label>
            <select className="input" value={form.seriesSlug} onChange={e => setForm(s => ({ ...s, seriesSlug: e.target.value }))}>
              <option value="">— choisir —</option>
              {series.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="separator">ou</div>
          <div className="col field">
            <label>Nouvelle série (slug)</label>
            <input className="input"
              value={form.seriesSlug}
              onChange={e => setForm(s => ({ ...s, seriesSlug: e.target.value.trim().toLowerCase().replace(/\s+/g, '-') }))}
              placeholder="ex: wind-breaker"
            />
          </div>
        </div>

        <div className="field">
          <label>Dossier du chapitre (ex: 096 Intelligence collective)</label>
          <input className="input" value={form.chapterFolder} onChange={e => setForm(s => ({ ...s, chapterFolder: e.target.value }))} />
        </div>

        <div className="field">
          <label>Images du chapitre</label>
          <input className="input" type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.avif" multiple onChange={(e) => setFiles(Array.from(e.target.files || []))} />
        </div>

        <button type="submit">Uploader et indexer</button>
      </form>

      {/* Panel: Rendre inaccessible un chapitre */}
      <hr style={{ margin: '24px 0', borderColor: '#3a3a4a' }} />
      <h2 style={{ color: '#7878bd', marginBottom: 8 }}>Admin — Rendre inaccessible un chapitre</h2>
      <div style={{ display: 'grid', gap: 12 }}>
        <div className="row">
          <div className="col field">
            <label>Choisir une série</label>
            <select className="input" value={disableSeries} onChange={e => { setDisableSeries(e.target.value); setDisableChapter(''); }}>
              <option value="">— choisir —</option>
              {series.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="col field">
            <label>Choisir un chapitre</label>
            <select className="input" value={disableChapter} onChange={e => setDisableChapter(e.target.value)} disabled={!disableSeries || chaptersForSeries.length === 0}>
              <option value="">— choisir —</option>
              {chaptersForSeries.map((ch) => {
                const lab = ch.title?.trim() ? ch.title : (ch.number != null ? `Chapitre ${ch.number}` : ch.folder);
                return <option key={ch.folder} value={ch.folder}>{lab} — [{ch.folder}]</option>;
              })}
            </select>
          </div>
        </div>

        {disableSeries && disableChapter && (
          <div className="field">
            <label>Statut actuel</label>
            <div style={{ fontSize: 14 }}>
              {flags?.[disableSeries]?.[disableChapter] ? (
                <span style={{ color: '#f59e0b' }}>Inaccessible (désactivé)</span>
              ) : (
                <span style={{ color: '#10b981' }}>Accessible</span>
              )}
            </div>
          </div>
        )}

        <div>
          <button type="button" onClick={toggleDisabled} disabled={!disableSeries || !disableChapter || busyToggle}>
            {flags?.[disableSeries]?.[disableChapter] ? 'Rendre accessible' : 'Rendre inaccessible'}
          </button>
        </div>
      </div>
    </main>
  );
}
