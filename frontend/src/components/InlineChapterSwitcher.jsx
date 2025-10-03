import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function InlineChapterSwitcher() {
  const location = useLocation();
  const navigate = useNavigate();

  // Expect /reader/:series/:chapter
  const parts = location.pathname.split('/').filter(Boolean);
  const isReader = parts[0] === 'reader' && parts.length >= 3;
  const series = isReader ? parts[1] : null;
  const chapter = isReader ? parts[2] : null;

  const [chapterList, setChapterList] = React.useState([]); // {folder, number, title}
  const [currentIndex, setCurrentIndex] = React.useState(-1);
  const [open, setOpen] = React.useState(false);
  const wrapRef = React.useRef(null);

  React.useEffect(() => {
    if (!isReader) return;
    let cancelled = false;
    async function load() {
      try {
        let items = [];
        let folder = chapter;
        let numeric = undefined;
        // Try per-series chapters.json
        try {
          const res = await fetch(`/chapters/${series}/chapters.json?t=${Date.now()}`, { cache: 'no-store' });
          if (res.ok) {
            const per = await res.json();
            const list = Array.isArray(per?.chapters) ? per.chapters : [];
            items = list.map(c => ({ folder: c.route || c.folder, number: Number(c.number), title: c.title || c.name }));
            const byFolder = list.find(c => (c.route || c.folder) === chapter);
            const byNumber = (() => {
              const m = String(chapter).match(/(\d+)/);
              if (!m) return undefined;
              const num = parseInt(m[1], 10);
              numeric = num;
              return list.find(c => Number(c.number) === num);
            })();
            const chosen = byFolder || byNumber;
            if (chosen) folder = chosen.route || chosen.folder || folder;
          }
        } catch {}

        // Fallback to global data
        if (items.length === 0) {
          try {
            const res = await fetch(`/data/chapters-data.json?t=${Date.now()}`, { cache: 'no-store' });
            if (res.ok) {
              const data = await res.json();
              const list = data?.[series];
              if (Array.isArray(list)) {
                items = list.map(c => ({ folder: c.folder, number: Number(c.number), title: c.title || c.name }));
                // numeric
                if (!numeric) {
                  const m = String(chapter).match(/(\d+)/);
                  if (m) numeric = parseInt(m[1], 10);
                }
              }
            }
          } catch {}
        }

        if (!cancelled) {
          setChapterList(items);
          let idx = items.findIndex(it => String(it.folder) === String(folder));
          if (idx < 0 && typeof numeric === 'number') {
            idx = items.findIndex(it => Number(it.number) === Number(numeric));
          }
          setCurrentIndex(idx);
        }
      } finally {}
    }
    load();
    return () => { cancelled = true; };
  }, [isReader, series, chapter]);

  // Close on outside click
  React.useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [open]);

  if (!isReader) return null;

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < chapterList.length - 1;
  const goPrev = () => { if (!hasPrev) return; const t = chapterList[currentIndex - 1]; if (t?.folder) navigate(`/reader/${series}/${t.folder}`); };
  const goNext = () => { if (!hasNext) return; const t = chapterList[currentIndex + 1]; if (t?.folder) navigate(`/reader/${series}/${t.folder}`); };

  const cur = chapterList[currentIndex];
  const label = cur
    ? (cur.title && String(cur.title).trim() ? cur.title : (cur.number != null && !Number.isNaN(cur.number) ? `Chapitre ${cur.number}` : cur.folder))
    : String(chapter);

  return (
    <div className="nav-chapter-switcher" ref={wrapRef}>
      <button type="button" className="navcs-btn" onClick={goPrev} disabled={!hasPrev} aria-label="Chapitre précédent" title="Chapitre précédent">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M15 6L9 12l6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
      <div className="navcs-pill">
        <div
          className="navcs-info"
          role="button"
          tabIndex={0}
          onClick={() => setOpen(v => !v)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(v => !v); }
          }}
        >
          <span className="navcs-label">Chapitre</span>
          <div className="navcs-name" title={label}>{label}</div>
        </div>
        {chapterList.length > 0 && (
          <button type="button" className="navcs-select" aria-haspopup="true" aria-expanded={open ? 'true' : 'false'} onClick={(e) => { e.stopPropagation(); setOpen(v => !v); }} title="Choisir un chapitre">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        )}
        {open && (
          <div className="navcs-dropdown" role="listbox">
            {chapterList.map((c, i) => {
              const text = c.title && String(c.title).trim() ? c.title : (c.number != null && !Number.isNaN(c.number) ? `Chapitre ${c.number}` : c.folder);
              const active = i === currentIndex;
              return (
                <button key={`${c.folder || i}`} type="button" className={active ? 'active' : ''} aria-selected={active ? 'true' : 'false'} onClick={() => { setOpen(false); if (c.folder) navigate(`/reader/${series}/${c.folder}`); }}>
                  {text}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <button type="button" className="navcs-btn" onClick={goNext} disabled={!hasNext} aria-label="Chapitre suivant" title="Chapitre suivant">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
    </div>
  );
}
