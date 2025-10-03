import React from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';

const FALLBACK_COVER = '/covers/coming-soon.jpg';

function useCover(src, fallback = FALLBACK_COVER) {
  const [img, setImg] = React.useState(src || fallback);
  React.useEffect(() => setImg(src || fallback), [src, fallback]);
  return { img, onError: () => setImg(fallback) };
}

const ease = [0.2, 0.8, 0.2, 1];

// Titles: plain white text; subtle drop shadow via Tailwind on elements below

const cardVariants = {
  rest: {
    scale: 1,
    y: 0,
    boxShadow: '0 6px 18px rgba(0,0,0,0.22)',
  },
  hover: {
    scale: 1,
    y: 0,
    boxShadow: '0 6px 18px rgba(0,0,0,0.22)',
    transition: { duration: 0.15, ease },
  },
};

const overlayVariants = {
  rest: { opacity: 0, y: 40, transition: { duration: 0.22, ease } },
  hover: { opacity: 1, y: 0, transition: { duration: 0.28, ease } },
};

const baseTitleVariants = {
  // Base title shows only at rest; fades out on hover
  rest: { opacity: 1, y: 0, transition: { duration: 0.16, ease } },
  hover: { opacity: 0, y: -4, transition: { duration: 0.16, ease } },
};

const titleVariants = {
  // Overlay title slides in slightly on hover (rest state hidden with overlay)
  rest: { y: 8, opacity: 0, transition: { duration: 0.18, ease } },
  hover: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 260, damping: 22 } },
};

const metaVariants = {
  rest: { opacity: 0, y: 16, transition: { duration: 0.18, ease } },
  hover: { opacity: 1, y: 0, transition: { duration: 0.24, ease, delay: 0.05 } },
};

function OverlayWorkCard({ title, cover, description = '', genres = [], href = '#', seriesHref = '#', className = '', noImage = false }) {
  const [hover, setHover] = React.useState(false);
  const [showSynopsis, setShowSynopsis] = React.useState(false);
  const [cursor, setCursor] = React.useState({ x: 140, y: 210 }); // viewport coords
  const hoverTimer = React.useRef(null);
  const cardRef = React.useRef(null);
  const { img, onError } = useCover(cover);
  const [suppressSynopsis, setSuppressSynopsis] = React.useState(false);
  const [latest, setLatest] = React.useState({ number: null, folder: null });
  const shortDescription = React.useMemo(() => {
    const s = (description || '').trim();
    if (s.length <= 160) return s;
    const cut = s.slice(0, 160);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > 80 ? cut.slice(0, lastSpace) : cut) + '…';
  }, [description]);
  const startSynopsisTimer = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setShowSynopsis(true), 1000);
  };
  const stopSynopsisTimer = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
    setShowSynopsis(false);
  };
  const deriveSlug = React.useCallback(() => {
    try {
      if (seriesHref && typeof seriesHref === 'string') {
        const m = seriesHref.match(/\/series\/([^/#?]+)/i);
        if (m && m[1]) return m[1];
      }
    } catch (_) {}
    // fallback: slugify title if no seriesHref
    return String(title || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
  }, [seriesHref, title]);

  // Load latest chapter info for label + fast redirect
  const loadLatest = React.useCallback(async () => {
    const slug = deriveSlug();
    // Try per-series manifest first
    try {
      const res = await fetch(`/chapters/${slug}/chapters.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const per = await res.json();
        if (per && Array.isArray(per.chapters) && per.chapters.length > 0) {
          const mapped = per.chapters.map((c) => ({
            number: c.number ?? c.no ?? c.n ?? 0,
            folder: c.route || c.folder || (typeof c.number !== 'undefined' ? `chapitre-${c.number}` : ''),
          }));
          const latestNum = Math.max(...mapped.map((ch) => Number(ch.number) || 0));
          const target = mapped.find((ch) => (Number(ch.number) || 0) === latestNum) || mapped[mapped.length - 1];
          if (latestNum > 0 && target?.folder) {
            setLatest({ number: latestNum, folder: target.folder });
            return { slug, number: latestNum, folder: target.folder };
          }
        }
      }
    } catch (_) { /* ignore */ }
    // Fallback to legacy chapters-data.json
    try {
      const res = await fetch(`/data/chapters-data.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const list = data && data[slug];
        if (Array.isArray(list) && list.length > 0) {
          const latestNum = Math.max(...list.map((ch) => Number(ch.number) || 0));
          const latestCh = list.find((ch) => (Number(ch.number) || 0) === latestNum) || list[list.length - 1];
          const folder = (latestCh && (latestCh.folder || latestCh.route)) ? (latestCh.folder || latestCh.route) : `chapitre-${latestNum}`;
          setLatest({ number: latestNum, folder });
          return { slug, number: latestNum, folder };
        }
      }
    } catch (_) { /* ignore */ }
    return null;
  }, [deriveSlug]);

  React.useEffect(() => {
    loadLatest();
  }, [loadLatest]);

  const handleLatestClick = async (e) => {
    e.preventDefault();
    const slug = deriveSlug();
    // If we already know the latest, go immediately
    if (latest && latest.folder) {
      window.location.assign(`/reader/${slug}/${latest.folder}`);
      return;
    }
    try {
      const res = await fetch(`/data/chapters-data.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('fetch failed');
      const data = await res.json();
      const list = data && data[slug];
      if (Array.isArray(list) && list.length > 0) {
        const latestNum = Math.max(...list.map((ch) => Number(ch.number) || 0));
        const latest = list.find((ch) => (Number(ch.number) || 0) === latestNum) || list[list.length - 1];
        const folder = (latest && (latest.folder || latest.route)) ? (latest.folder || latest.route) : `chapitre-${latestNum}`;
        const url = `/reader/${slug}/${folder}`;
        window.location.assign(url);
        return;
      }
    } catch (_) {
      // ignore and fallback
    }
    // Fallback to provided href if anything goes wrong
    if (href && typeof href === 'string') {
      window.location.assign(href);
    }
  };
  const buttonLabel = 'Lire le manga';
  return (
    <>
    <motion.article
      className={`group relative overflow-hidden rounded-xl ring-1 ring-black/5 bg-neutral-900 ${className}`}
      variants={cardVariants}
      initial="rest"
      animate={hover ? 'hover' : 'rest'}
      onMouseEnter={(e) => { setHover(true); startSynopsisTimer(); }}
  onMouseLeave={() => { setHover(false); stopSynopsisTimer(); setSuppressSynopsis(false); }}
      onMouseMove={(e) => {
        setCursor({ x: e.clientX, y: e.clientY });
      }}
      onFocus={() => {
        setHover(true);
        // Position default: card center in viewport
        if (cardRef.current) {
          const r = cardRef.current.getBoundingClientRect();
          setCursor({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
        }
        startSynopsisTimer();
      }}
      onBlur={() => { setHover(false); stopSynopsisTimer(); }}
      tabIndex={0}
      aria-label={title}
      ref={cardRef}
    >
      <div className="w-[280px] h-[420px]">
        {noImage ? (
          <div
            className="h-full w-full select-none pointer-events-none ring-1 ring-white/5"
            style={{
              backgroundImage: cover
                ? `linear-gradient(rgba(0,0,0,0.05), rgba(0,0,0,0.1)), url(${cover})`
                : 'radial-gradient(ellipse at center, rgba(255,255,255,0.06), rgba(0,0,0,0) 60%)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundColor: 'rgba(17,17,17,0.9)'
            }}
          />
        ) : (
          <img
            src={img}
            alt={title}
            onError={onError}
            className="h-full w-full object-cover select-none pointer-events-none"
            draggable={false}
          />
        )}
      </div>
      {/* Full-card link to the series page (kept above overlay but below CTA) */}
      <a
        href={seriesHref}
        aria-label={`Aller à la série ${title}`}
        tabIndex={-1}
        className="absolute inset-0 z-[2]"
      />
      {/* Delayed tooltip-like synopsis that follows the cursor */}
      {/* Base title bubble (rest state), centered at bottom; fades out on hover */}
      <motion.div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] pb-3 flex justify-center"
        variants={baseTitleVariants}
      >
        <h3 className="text-white text-sm font-semibold drop-shadow-sm m-0" title={title}>
          <span className="inline-block max-w-full rounded-md bg-black/30 backdrop-blur-[1px] ring-1 ring-white/15 px-3 py-1 text-center whitespace-normal break-words">
            {title}
          </span>
        </h3>
      </motion.div>
      
      {/* Hover overlay: decreasing gradient based on black at 50% opacity, simple and clean */}
      <motion.div
        className="absolute inset-x-0 bottom-0 z-[1] h-[58%] pb-4 pt-8 bg-gradient-to-t from-black/40 via-black/20 to-transparent text-white flex flex-col justify-end"
        variants={overlayVariants}
      >
        <div className="px-4">
          {/* Hover title inside overlay with consistent spacing to chips (mb-2 equals gap-2) */}
          <motion.h3
            variants={titleVariants}
            className="pointer-events-none mb-2 flex w-full justify-center text-[15px] font-semibold drop-shadow-sm"
          >
            <span className="inline-block max-w-full rounded-md bg-black/30 ring-1 ring-white/15 px-3 py-1 text-center whitespace-normal break-words">
              {title}
            </span>
          </motion.h3>
          <motion.div variants={metaVariants} className="mt-0 flex flex-wrap items-center justify-center gap-2">
            <div className="flex flex-wrap justify-center gap-2">
              {genres.slice(0, 6).map((g) => (
                <span key={g} className="rounded-md bg-black/30 px-2.5 py-1 text-xs font-medium text-white ring-1 ring-white/15 drop-shadow-sm">
                  {g}
                </span>
              ))}
            </div>
            <motion.a
              href={href}
              onClick={handleLatestClick}
              className="relative z-[4] mt-2 inline-flex items-center justify-center rounded-md bg-white px-4 py-2 text-sm font-semibold text-neutral-900 shadow-sm hover:bg-neutral-100 transform-gpu transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ring-1 ring-black/10 hover:ring-2 hover:ring-white/70"
              title="Lire le manga"
              whileHover={{ scale: 1.07, y: -3, boxShadow: '0 14px 22px rgba(0,0,0,0.22)' }}
              whileTap={{ scale: 0.98, y: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 22 }}
              onMouseEnter={() => { setSuppressSynopsis(true); stopSynopsisTimer(); }}
              onFocus={() => { setSuppressSynopsis(true); stopSynopsisTimer(); }}
              onMouseLeave={() => { setSuppressSynopsis(false); startSynopsisTimer(); }}
              onBlur={() => { setSuppressSynopsis(false); startSynopsisTimer(); }}
            >
              {buttonLabel}
            </motion.a>
          </motion.div>
        </div>
      </motion.div>
      <div className="pointer-events-none absolute inset-0 rounded-xl ring-inset ring-transparent group-focus-visible:ring-2 group-focus-visible:ring-white/60" />
    </motion.article>
    {shortDescription && typeof document !== 'undefined' && createPortal(
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={showSynopsis && !suppressSynopsis ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.16, ease }}
  className="pointer-events-none fixed z-[1000] rounded-md bg-black/55 ring-1 ring-white/15 text-white text-[13px] leading-snug p-2 shadow-xl w-[320px] max-w-none"
        style={{
          left: Math.max(8, Math.min(cursor.x + 12, (typeof window !== 'undefined' ? window.innerWidth : 9999) - 320 - 8)),
          top: Math.max(8, Math.min(cursor.y - 16, (typeof window !== 'undefined' ? window.innerHeight : 9999) - 80)),
        }}
      >
        <p className="m-0 whitespace-pre-line">{shortDescription}</p>
      </motion.div>,
      document.body
    )}
    </>
  );
}

export default function OverlayWorksGrid({ items = [], className = '' }) {
  const slugify = (s) =>
    String(s || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');

  return (
    <div
      className={[
        'grid gap-5 justify-start',
        'grid-cols-[repeat(auto-fill,minmax(280px,280px))]',
        className,
      ].join(' ')}
    >
      {items.map((it) => {
        const seriesHref = it.seriesHref ?? (it.slug ? `/series/${it.slug}` : `/series/${slugify(it.title)}`);
        return (
          <OverlayWorkCard
            key={it.title}
            title={it.title}
            cover={it.cover}
            description={it.description}
            genres={it.genres || []}
            href={it.href}
            seriesHref={seriesHref}
            noImage={!!it.noImage}
          />
        );
      })}
    </div>
  );
}

export { OverlayWorkCard };
