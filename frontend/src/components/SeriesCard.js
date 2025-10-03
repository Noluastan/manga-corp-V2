import React from 'react';
import { Link } from 'react-router-dom';
import './SeriesCard.css';

// Base placeholder
const FALLBACK_BASE = '/covers/coming-soon.jpg';

// Normalisation de base (chemins locaux ou absolus)
export function normalizeCover(url) {
  if (!url || typeof url !== 'string') return FALLBACK_BASE;
  const trimmed = url.trim();
  if (!trimmed) return FALLBACK_BASE;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')) return trimmed;
  return `/covers/${trimmed}`;
}

// Convertit éventuellement une page ImgChest (https://imgchest.com/p/<id>) en URL CDN directe supposée (.jpg)
function resolveImgChest(u) {
  if (!u) return u;
  const m = u.match(/^https?:\/\/imgchest\.com\/p\/([a-z0-9]+)$/i);
  if (!m) return u;
  const id = m[1];
  // Heuristique de structure du CDN ImgChest: /files/aa/bb/cc/id.ext
  const a = id.slice(0,2), b = id.slice(2,4), c = id.slice(4,6);
  return `https://cdn.imgchest.com/files/${a}/${b}/${c}/${id}.jpg`;
}

// Prépare une liste de variantes à tester (jpg puis webp) si ImgChest
function buildVariants(src, fallback) {
  const list = [];
  if (src) {
    const resolved = resolveImgChest(src);
    list.push(resolved);
    // Si c'est une URL ImgChest transformée en .jpg, tenter aussi .webp
    if (/cdn\.imgchest\.com\/files\/.+\.jpg$/i.test(resolved)) {
      list.push(resolved.replace(/\.jpg$/i, '.webp'));
    }
  }
  if (fallback && !list.includes(fallback)) list.push(fallback);
  if (!list.includes(FALLBACK_BASE)) list.push(FALLBACK_BASE);
  return list;
}

export default function SeriesCard({
  title,
  cover,
  fallbackCover,
  link,
  editMode = false,
  onSetCover,
  tabIndex = 0,
}) {
  const primary = normalizeCover(cover);
  const secondary = fallbackCover ? normalizeCover(fallbackCover) : null;
  const [variants, setVariants] = React.useState(() => buildVariants(primary, secondary));
  const [activeIdx, setActiveIdx] = React.useState(0);
  const activeSrc = variants[activeIdx] || FALLBACK_BASE;

  React.useEffect(() => {
    const p = normalizeCover(cover);
    const s = fallbackCover ? normalizeCover(fallbackCover) : null;
    setVariants(buildVariants(p, s));
    setActiveIdx(0);
  }, [cover, fallbackCover]);

  function handleBgError() {
    setActiveIdx(i => {
      if (i < variants.length - 1) return i + 1;
      return i; // dernier déjà
    });
  }
  const cardClassName = 'series-card';

  return (
    <div className={cardClassName} tabIndex={tabIndex}>
      {/* Background image only, with hidden img for onError fallback */}
      <div className="series-bg" style={{ backgroundImage: `url(${activeSrc})` }} aria-hidden="true">
        <img src={activeSrc} alt="" style={{ display:'none' }} onError={handleBgError} />
      </div>

      {/* Bottom overlay for readability */}
      <div className="series-overlay">
        <h3 className="series-title">{title}</h3>
      </div>

      {!editMode && link && (
        <Link to={`${link}`} className="series-card-link-overlay" aria-label={`Ouvrir ${title}`} />
      )}
      {editMode && (
        <button className="set-cover-btn" onClick={(e) => { e.stopPropagation(); if (onSetCover) onSetCover(); }}>Set cover</button>
      )}
    </div>
  );
}
