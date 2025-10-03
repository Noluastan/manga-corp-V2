import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import './Reader.css';
import { ReaderSettingsProvider, useReaderSettings } from './reader/ReaderSettingsContext';
import ReaderOptionsPanel from './reader/ReaderOptionsPanel';
import './reader/reader.css';

// Small helper component that tries multiple candidate URLs for a given page
function PageImage({ candidates, alt, onLoaded, className, style }) {
  const [idx, setIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const src = candidates[idx];
  useEffect(() => {
    // reset loaded when source changes
    setLoaded(false);
  }, [src]);
  return (
    <img
      src={src}
      alt={alt}
      decoding="async"
      loading="eager"
      onLoad={(e) => { setLoaded(true); onLoaded && onLoaded(e); }}
      onError={() => setIdx((i) => (i < candidates.length - 1 ? i + 1 : i))}
      className={[className, loaded ? 'is-loaded' : ''].filter(Boolean).join(' ')}
      style={style}
    />
  );
}

function ReaderInner(){
  const { series, chapter } = useParams();
  const navigate = useNavigate();
  const [pages, setPages] = useState([]); // array of candidate arrays
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState(false); // chapter disabled guard
  const [flagsLoaded, setFlagsLoaded] = useState(false);
  const { settings } = useReaderSettings();
  const [panelOpen, setPanelOpen] = useState(false);
  const [progress, setProgress] = useState(0); // 0-100
  const [imgDims, setImgDims] = useState({}); // key -> {w,h}
  const [chapterList, setChapterList] = useState([]); // [{folder, number, title?}]
  const [currentChapterIndex, setCurrentChapterIndex] = useState(-1);
  const [openChDrop, setOpenChDrop] = useState(false);
  const chWrapRef = React.useRef(null);
  const prefetchAbortRef = React.useRef({ token: 0 });

  // Load disable flags and determine if current route is blocked
  useEffect(() => {
    let cancelled = false;
    setFlagsLoaded(false);
    setBlocked(false);
    (async () => {
      try {
        const res = await fetch(`/data/chapters-flags.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) { if (!cancelled) setFlagsLoaded(true); return; }
        const data = await res.json();
        let isBlocked = false;
        const seriesMap = data?.[series];
        if (seriesMap && typeof seriesMap === 'object') {
          // Try exact match, then case-insensitive match on keys
          if (seriesMap[chapter]) {
            isBlocked = !!seriesMap[chapter];
          } else {
            const lower = String(chapter).toLowerCase();
            for (const k of Object.keys(seriesMap)) {
              if (String(k).toLowerCase() === lower) { isBlocked = !!seriesMap[k]; break; }
            }
          }
        }
        if (!cancelled) { setBlocked(!!isBlocked); setFlagsLoaded(true); }
      } catch {
        if (!cancelled) setFlagsLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, [series, chapter]);

  // Lightweight image prefetcher using <link rel="prefetch"> for caching
  const prefetchUrls = React.useCallback((urls = []) => {
    const head = document.head || document.getElementsByTagName('head')[0];
    const links = [];
    for (const u of urls) {
      if (!u) continue;
      try {
        const l = document.createElement('link');
        l.rel = 'prefetch';
        l.as = 'image';
        l.href = u;
        head.appendChild(l);
        links.push(l);
      } catch {}
    }
    // Cleanup after a short delay so the DOM isn't cluttered; browser keeps cache entries
    window.setTimeout(() => {
      for (const l of links) {
        try { l.remove(); } catch {}
      }
    }, 8000);
  }, []);

  // Resolve and prefetch first few pages of a target chapter
  const prefetchChapterResources = React.useCallback(async (seriesSlug, folderHint, numberHint) => {
    // Bump token to invalidate older runs
    const tk = ++prefetchAbortRef.current.token;
    const baseRoots = new Set();
    const addRoot = (v) => { if (v && typeof v === 'string') baseRoots.add(`/chapters/${seriesSlug}/${v}`); };
    const raw = String(folderHint || '');
    addRoot(raw);
    addRoot(raw.toLowerCase());
    addRoot(raw.replace(/[-_]+/g, ' '));
    try {
      const nd = raw.normalize('NFD').replace(/\p{Diacritic}/gu, '');
      if (nd && nd !== raw) addRoot(nd);
    } catch {}
    const n = Number(numberHint) || (() => {
      const m = raw.match(/(\d+)/); return m ? parseInt(m[1], 10) : undefined;
    })();
    if (n) {
      addRoot(`Chapitre ${n}`);
      addRoot(`chapitre ${n}`);
      addRoot(`chapitre-${n}`);
      addRoot(`chapitre_${n}`);
      addRoot(`Chapter ${n}`);
      addRoot(`chapter-${n}`);
    }

    // Try per-series manifest for explicit files
    try {
      const res = await fetch(`/chapters/${seriesSlug}/chapters.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const per = await res.json();
        const list = Array.isArray(per?.chapters) ? per.chapters : [];
        const target = list.find(ch => (ch.route || ch.folder) === folderHint) || (n ? list.find(ch => Number(ch.number) === n) : null);
        if (target) {
          const files = Array.isArray(target.files) ? target.files.map(String) : [];
          const roots = Array.from(baseRoots);
          if (files.length > 0 && roots.length > 0) {
            const firstN = files.slice(0, 4); // prefetch first 4 pages
            const urls = firstN.map(f => `${roots[0]}/${f}`);
            // Abort check
            if (tk !== prefetchAbortRef.current.token) return;
            prefetchUrls(urls);
            return;
          }
        }
      }
    } catch {}

    // Fallback: prefetch a couple of likely candidates for first 3 pages
    const roots = Array.from(baseRoots);
    const urls = [];
    const maxPages = 3;
    for (let i = 1; i <= maxPages; i++) {
      for (const br of roots.slice(0, 1)) { // only the most likely root
        const candidates = buildCandidatesFor(br, i);
        // Take top 2 candidates to limit 404s (usually .jpg and .png)
        urls.push(...candidates.slice(0, 2));
      }
    }
    if (tk !== prefetchAbortRef.current.token) return;
    prefetchUrls(urls);
  }, [prefetchUrls]);

  // Construct a prioritized list of filename patterns we will try
  const buildCandidatesFor = (base, i) => {
    const n = String(i);
    const n2 = n.padStart(2, '0');
    const n3 = n.padStart(3, '0');
    const stems = [
      `${n}`, `${n2}`, `${n3}`,
      `page-${n}`, `page-${n2}`, `page-${n3}`
    ];
  const exts = ['jpg', 'png', 'jpeg', 'webp', 'svg', 'JPG', 'PNG', 'JPEG', 'WEBP', 'SVG'];
    const all = [];
    for (const stem of stems) {
      for (const ext of exts) {
        all.push(`${base}/${stem}.${ext}`);
      }
    }
    return all;
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setPages([]);
    setIndex(0);
    setImgDims({});

    async function load() {
      if (blocked) { setLoading(false); return; }
      try {
        // Prefer per-series chapters.json for explicit files order when present
        const perRes = await fetch(`/chapters/${series}/chapters.json?t=${Date.now()}`, { cache: 'no-store' });
        let count = 0;
        let folder = chapter; // default: take URL folder as-is
        let numeric = undefined;
        let explicitFiles = undefined;
        let items = [];
        if (perRes.ok) {
          try {
            const per = await perRes.json();
            const list = Array.isArray(per?.chapters) ? per.chapters : [];
            items = list.map(ch => ({ folder: ch.route || ch.folder, number: Number(ch.number), title: ch.title || ch.name }));
            const byFolder = list.find(ch => (ch.route || ch.folder) === chapter);
            const byNumber = (() => {
              const m = String(chapter).match(/(\d+)/);
              if (!m) return undefined;
              const num = parseInt(m[1], 10);
              numeric = num;
              return list.find(ch => Number(ch.number) === num);
            })();
            const chosen = byFolder || byNumber;
            if (chosen) {
              folder = chosen.route || chosen.folder || folder;
              count = Number(chosen.pages) || 0;
              if (!numeric && typeof chosen.number === 'number') numeric = chosen.number;
              if (Array.isArray(chosen.files) && chosen.files.length > 0) explicitFiles = chosen.files.map(String);
            }
          } catch {}
        }
        // Fallback to global data if needed
        if (!explicitFiles) {
          const res = await fetch(`/data/chapters-data.json?t=${Date.now()}`, { cache: 'no-store' });
          if (res.ok) {
            try {
              const data = await res.json();
              const list = data[series];
              if (Array.isArray(list)) {
                // build items if not set from per-series
                if (items.length === 0) items = list.map(ch => ({ folder: ch.folder, number: ch.number, title: ch.title || ch.name }));
                const byFolder = list.find(ch => ch.folder === chapter);
                const byNumber = (() => {
                  const m = String(chapter).match(/(\d+)/);
                  if (!m) return undefined;
                  const num = parseInt(m[1], 10);
                  numeric = num;
                  return list.find(ch => ch.number === num);
                })();
                const chosen = byFolder || byNumber;
                if (chosen) {
                  folder = chosen.folder || folder;
                  count = Number(chosen.pages) || 0;
                }
              }
            } catch {}
          }
        }

        // Build a set of plausible folder variants under /chapters
        const variants = new Set();
        const add = (v) => { if (v && typeof v === 'string') variants.add(v); };

        const raw = String(folder || '');
        add(raw);
        add(raw.toLowerCase());
        add(raw.replace(/[-_]+/g, ' '));
        // Add a normalized no-diacritics variant for safety
        try {
          const nd = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          if (nd && nd !== raw) add(nd);
        } catch {}
        // Extract numeric part if possible
        if (!numeric) {
          const m = raw.match(/(\d+)/);
          if (m) numeric = parseInt(m[1], 10);
        }
        if (numeric) {
          add(`Chapitre ${numeric}`);
          add(`chapitre ${numeric}`);
          add(`chapitre-${numeric}`);
          add(`chapitre_${numeric}`);
          add(`Chapter ${numeric}`);
          add(`chapter-${numeric}`);
        }

  const baseRoots = Array.from(variants).map(v => `/chapters/${series}/${v}`);

        // If we don't know count, heuristically try up to 50 pages
        let nextPages = [];
        if (explicitFiles && explicitFiles.length > 0) {
          // Build candidates from explicit file list in order
          nextPages = explicitFiles.map((f) => baseRoots.map((br) => `${br}/${f}`));
        } else {
          const total = count && count > 0 ? count : 50;
          for (let i = 1; i <= total; i++) {
            // For each page number, flatten candidates across all base roots, preserving priority
            const merged = [];
            for (const br of baseRoots) {
              merged.push(...buildCandidatesFor(br, i));
            }
            nextPages.push(merged);
          }
        }

        if (!cancelled) {
          setPages(nextPages);
          // Set chapter list and current index for navigation
          try {
            // Normalize items and compute current index by folder first, then numeric
            const norm = Array.isArray(items) ? items.filter(Boolean) : [];
            setChapterList(norm);
            let curIdx = norm.findIndex(it => String(it.folder) === String(folder));
            if (curIdx < 0 && typeof numeric === 'number') {
              curIdx = norm.findIndex(it => Number(it.number) === Number(numeric));
            }
            setCurrentChapterIndex(curIdx);
          } catch {}
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
      }, [series, chapter, blocked]);

  // Keep the original pages order regardless of reading direction
  const orderedPages = useMemo(() => pages, [pages]);

  // Grouping: each page is its own group; webtoon stacks all groups vertically
  const groupedPages = useMemo(() => orderedPages.map((p) => [p]), [orderedPages]);

  const visibleCount = useMemo(() => groupedPages.length, [groupedPages]);

  // Compute style that fits within limits while preserving aspect ratio
  const getStyleFor = (key) => {
    const base = { width: 'auto', height: 'auto', maxWidth: '100%' };
    const limH = settings.limitHeight ? settings.limitHeightPx : null;
    const limW = settings.limitWidth ? settings.limitWidthPx : null;
    if (!limH && !limW) return base;

    const dims = imgDims[String(key)];
    if (!dims) {
      // Before natural size is known, apply safe constraints
      if (limH && !limW) return { ...base, maxHeight: `${limH}px` };
      if (!limH && limW) return { ...base, width: `${limW}px` };
      // both present: prioritize preventing vertical overflow until we know ratio
      return { ...base, maxHeight: `${limH}px` };
    }
    const { w, h } = dims;
    if (!w || !h) return base;
    const ratio = w / h;
    let targetWidth = Infinity;
    if (limW) targetWidth = Math.min(targetWidth, limW);
    if (limH) targetWidth = Math.min(targetWidth, Math.round(limH * ratio));
    const style = { ...base };
    if (Number.isFinite(targetWidth)) style.width = `${targetWidth}px`;
    if (limH) style.maxHeight = `${limH}px`;
    return style;
  };

  const onImgLoaded = (key) => (e) => {
    const el = e.currentTarget || e.target;
    const nw = el.naturalWidth;
    const nh = el.naturalHeight;
    if (nw && nh) {
      setImgDims((prev) => ({ ...prev, [String(key)]: { w: nw, h: nh } }));
    }
  };

  const next = () => {
    const atEnd = index >= Math.max(visibleCount - 1, 0);
    if (atEnd) {
      if (hasNextChapter) {
        goNextChapter();
      }
      return;
    }
    setIndex(i => Math.min(i + 1, Math.max(visibleCount - 1, 0)));
  };
  const prev = () => setIndex(i => Math.max(i-1, 0));

  // Chapter navigation
  const hasPrevChapter = currentChapterIndex > 0;
  const hasNextChapter = currentChapterIndex >= 0 && currentChapterIndex < chapterList.length - 1;
  const goPrevChapter = () => {
    if (!hasPrevChapter) return;
    const target = chapterList[currentChapterIndex - 1];
    if (target?.folder) navigate(`/reader/${series}/${target.folder}`);
  };
  const goNextChapter = () => {
    if (!hasNextChapter) return;
    const target = chapterList[currentChapterIndex + 1];
    if (target?.folder) navigate(`/reader/${series}/${target.folder}`);
  };
  const chapterLabel = useMemo(() => {
    const cur = chapterList[currentChapterIndex];
    if (!cur) return String(chapter);
    if (cur.title && String(cur.title).trim()) return cur.title;
    if (cur.number != null && !Number.isNaN(cur.number)) return `Chapitre ${cur.number}`;
    return cur.folder || String(chapter);
  }, [chapterList, currentChapterIndex, chapter]);

  // Prefetch the next chapter's first pages in the background for faster navigation
  useEffect(() => {
    if (!hasNextChapter) return;
    const target = chapterList[currentChapterIndex + 1];
    if (!target) return;
    prefetchChapterResources(series, target.folder, target.number);
  }, [hasNextChapter, chapterList, currentChapterIndex, series, prefetchChapterResources]);

  useEffect(() => {
  const goNext = () => next();
  const goPrev = () => prev();
    const onKey = (e) => {
      // ignore when typing in inputs or with modifiers
      const tag = (e.target && e.target.tagName) || '';
      const inForm = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
      if (inForm || e.altKey || e.ctrlKey || e.metaKey) return;

      const isLTR = settings.readingDir === 'ltr';
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        return isLTR ? goNext() : goPrev();
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        return isLTR ? goPrev() : goNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settings.readingDir, visibleCount]);

  // Allow navbar to toggle the settings panel via CustomEvents
  useEffect(() => {
    const onToggle = () => setPanelOpen(v => !v);
    const onOpen = () => setPanelOpen(true);
    const onClose = () => setPanelOpen(false);
    window.addEventListener('reader:toggleSettings', onToggle);
    window.addEventListener('reader:openSettings', onOpen);
    window.addEventListener('reader:closeSettings', onClose);
    return () => {
      window.removeEventListener('reader:toggleSettings', onToggle);
      window.removeEventListener('reader:openSettings', onOpen);
      window.removeEventListener('reader:closeSettings', onClose);
    };
  }, []);

  // Reading progress: scroll-based for webtoon, index-based for simple
  useEffect(() => {
    if (settings.mode === 'webtoon') {
      const compute = () => {
        const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
        const denom = Math.max(1, scrollHeight - clientHeight);
        const scrolled = Math.min(100, Math.max(0, (scrollTop / denom) * 100));
        setProgress(scrolled);
      };
      compute();
      window.addEventListener('scroll', compute, { passive: true });
      window.addEventListener('resize', compute);
      return () => {
        window.removeEventListener('scroll', compute);
        window.removeEventListener('resize', compute);
      };
    } else {
      // simple mode: derive from current index
      const denom = Math.max(1, visibleCount - 1);
      const pct = Math.min(100, Math.max(0, (index / denom) * 100));
      setProgress(pct);
    }
  }, [settings.mode, index, visibleCount]);

  // Close chapter dropdown on outside click
  useEffect(() => {
    if (!openChDrop) return;
    const onClick = (e) => {
      if (!chWrapRef.current) return;
      if (!chWrapRef.current.contains(e.target)) setOpenChDrop(false);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [openChDrop]);

  return (
    <div className="reader-wrap">
      {flagsLoaded && blocked ? (
        <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ maxWidth: 720, textAlign: 'center', background: 'rgba(0,0,0,0.5)', padding: 24, borderRadius: 12 }}>
            <h2 style={{ marginBottom: 12 }}>Chapitre indisponible</h2>
            <p style={{ lineHeight: 1.6 }}>
              Ce chapitre est désormais disponible dans l’édition officielle. Soutenez l’auteur en l’achetant !
            </p>
            <div style={{ marginTop: 16, display: 'flex', gap: 12, justifyContent: 'center' }}>
              <Link to={`/series/${series}`} className="first-chapter-btn" title="Retour à la série">Retour à la série</Link>
            </div>
          </div>
        </div>
      ) : null}
      {/* Progress bar fixed at top */}
      <div className="reader-progress" aria-hidden="true">
        <div className="reader-progress__bar" style={{ width: `${progress}%` }} />
      </div>
      {/* Settings button moved to the global navbar (top-right) */}
      <div className={`reader-root ${panelOpen ? 'panel-open' : 'panel-hidden'}`}>
        <ReaderOptionsPanel />
        <main className="reader-canvas">
          {flagsLoaded && blocked ? null : loading ? (
            <div>Chargement...</div>
          ) : (visibleCount > 0 ? (
            settings.mode === 'webtoon' ? (
              <div className="page-wrap" key={`${series}:${chapter}:webtoon`} style={{ gap: 16, flexDirection: 'column', alignItems: 'center' }}>
                {groupedPages.map((grp, gi) => (
                  <PageImage
                    key={`${series}:${chapter}:${gi}`}
                    candidates={grp[0]}
                    alt={`page ${gi+1}`}
                    onLoaded={onImgLoaded(`${chapter}:${gi}`)}
                    className={`page-img`}
                    style={getStyleFor(`${chapter}:${gi}`)}
                  />
                ))}
              </div>
            ) : (
                <div className="page-wrap" key={`${series}:${chapter}:simple`} style={{ gap: 12 }}>
                {/* Left/right click zones only in simple mode */}
                {settings.mode === 'simple' && (() => {
                  const isLTR = settings.readingDir === 'ltr';
                  const atStart = index <= 0;
                  const atEnd = index >= Math.max(visibleCount - 1, 0);
                  const leftIsNext = isLTR; // LTR: left → next
                  const rightIsPrev = isLTR; // LTR: right → prev
                  // Only render zones when they are actionable to avoid any visual artifact
                  const canLeft = leftIsNext ? (!atEnd || hasNextChapter) : !atStart;
                  const canRight = rightIsPrev ? !atStart : (!atEnd || hasNextChapter);
                  if (!canLeft && !canRight) return null;
                  return (
                    <>
                      {canLeft && (
                        <button
                          type="button"
                          className="click-zone left"
                          aria-label={leftIsNext ? (atEnd ? (hasNextChapter ? 'Chapitre suivant' : 'Fin du chapitre') : 'Page suivante') : 'Page précédente'}
                          onClick={leftIsNext ? next : prev}
                        />
                      )}
                      {canRight && (
                        <button
                          type="button"
                          className="click-zone right"
                          aria-label={rightIsPrev ? 'Page précédente' : (atEnd ? (hasNextChapter ? 'Chapitre suivant' : 'Fin du chapitre') : 'Page suivante')}
                          onClick={rightIsPrev ? prev : next}
                        />
                      )}
                    </>
                  );
                })()}
                {groupedPages[index].map((cands, j) => (
                  <PageImage
                    key={`${series}:${chapter}:${index}:${j}`}
                    candidates={cands}
                    alt={`page ${index+1}-${j+1}`}
                    onLoaded={onImgLoaded(`${chapter}:${index}-${j}`)}
                    className={`page-img`}
                    style={getStyleFor(`${chapter}:${index}-${j}`)}
                  />
                ))}
              </div>
            )
          ) : (
            <div>Aucune page trouvée pour ce chapitre.</div>
          ))}
        </main>
      </div>
      {/* Footer page numbers removed in favor of progress bar */}
    </div>
  );
}

export default function Reader() {
  return (
    <ReaderSettingsProvider>
      <ReaderInner />
    </ReaderSettingsProvider>
  );
}
