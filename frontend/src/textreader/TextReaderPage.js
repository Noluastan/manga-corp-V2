import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import './textReader.css';

// Try to fetch text content from a few simple conventions
async function fetchChapterText(series, chapter) {
  const candidates = [
    `/chapters/${series}/${chapter}/content.txt`,
    `/chapters/${series}/${chapter}.txt`,
    `/chapters-text/${series}/${chapter}.txt`,
  ];
  for (const url of candidates) {
    try {
      const res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) return await res.text();
    } catch {}
  }
  // Fallback to a JSON mapping if present
  try {
    const res = await fetch(`/data/text-chapters.json?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      const key = `${series}/${chapter}`;
      if (typeof data[key] === 'string') return data[key];
    }
  } catch {}
  return '';
}

export default function TextReaderPage() {
  const { series, chapter } = useParams();
  const navigate = useNavigate();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [dark, setDark] = useState(() => {
    try { return JSON.parse(localStorage.getItem('textReader.dark') || 'false'); } catch { return false; }
  });

  useEffect(() => {
    localStorage.setItem('textReader.dark', JSON.stringify(dark));
  }, [dark]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchChapterText(series, chapter).then((txt) => {
      if (!cancelled) {
        setContent(txt);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [series, chapter]);

  const title = useMemo(() => {
    try {
      return decodeURIComponent(String(chapter).replace(/[-_]/g, ' '));
    } catch {
      return String(chapter);
    }
  }, [chapter]);

  // naive prev/next based on first number found in chapter param
  const num = useMemo(() => {
    const m = String(chapter).match(/(\d+)/);
    return m ? parseInt(m[1], 10) : null;
  }, [chapter]);

  const goPrev = () => {
    if (num == null) return;
    const prev = num - 1;
    if (prev >= 1) navigate(`/text/${series}/chapitre-${prev}`);
  };
  const goNext = () => {
    if (num == null) return;
    const next = num + 1;
    navigate(`/text/${series}/chapitre-${next}`);
  };

  const paras = useMemo(() => {
    if (!content) return [];
    // Split on blank lines to get paragraphs
    return content
      .replace(/\r\n/g, '\n')
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [content]);

  return (
    <div className={`text-reader ${dark ? 'dark' : ''}`}>
      <header className="tr-header">
        <h1 className="tr-title">{title}</h1>
        <button className="tr-dark-toggle" onClick={() => setDark((d) => !d)} aria-label="Basculer mode sombre">
          {dark ? 'Mode clair' : 'Mode sombre'}
        </button>
      </header>

      <main className="tr-main" role="main">
        {loading ? (
          <div className="tr-loading">Chargement…</div>
        ) : paras.length > 0 ? (
          <article className="tr-article">
            {paras.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </article>
        ) : (
          <article className="tr-article">
            <p>Contenu indisponible pour ce chapitre.</p>
          </article>
        )}
      </main>

      <footer className="tr-footer">
        <div className="tr-nav">
          <button className="tr-btn" onClick={goPrev} disabled={num == null || num <= 1}>Page précédente</button>
          <button className="tr-btn" onClick={goNext} disabled={num == null}>Page suivante</button>
        </div>
        <div className="tr-back">
          <Link to={`/series/${series}`} className="tr-link">◀ Retour à la série</Link>
        </div>
      </footer>
    </div>
  );
}
