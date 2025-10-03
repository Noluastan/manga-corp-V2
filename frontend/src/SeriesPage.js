import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import './SeriesPage.css';

// Data for series
const seriesData = {
  'gokurakugai': {
    title: 'Gokurakugai',
    alternativeTitle: 'ゴクラクガイ',
    author: 'Yuto Sano',
    artist: 'Yuto Sano',
    description: "Des nettoyeurs traquent les aberrations qui menacent la ville. Un duo charismatique navigue entre mystères et affrontements dans un univers sombre et stylisé.",
    cover: 'https://i.imgur.com/XsL7T3A.jpg',
  banner: 'https://i.imgur.com/N3hCn8s.jpeg',
    tags: ['Surnaturel', 'Action', 'Mystère'],
    status: 'En cours',
  year: '2022',
    rating: 8.8,
    genres: ['Action', 'Surnaturel', 'Seinen']
  },
  'tomodachi-game': {
    title: 'Tomodachi Game',
    alternativeTitle: '',
    author: 'Mikoto Yamaguchi',
    artist: 'Yûki Satô',
    description: "Yuuichi et ses amis se retrouvent piégés dans un jeu mortel où l'amitié et l'argent sont mis à l'épreuve. Qui peut-on vraiment faire confiance ?",
    cover: '/covers/new-item/Tomodachi Game.jpg',
  banner: 'https://i.imgur.com/GWRv3Ip.jpeg',
    tags: ['Psychologique','Thriller','Drame','Seinen'],
  status: 'Fini',
  year: '2013',
    rating: 0,
    genres: ['Psychologique','Thriller','Drame','Seinen']
  },
  'roshidere': {
    title: 'Roshidere',
    alternativeTitle: 'Alya Sometimes Hides Her Feelings in Russian',
    author: 'SunSunSun',
    artist: 'Saho Tanamachi',
    description: "Alya, une étudiante russe froide et distante, murmure parfois des mots doux en russe. Mais ce qu'elle ne sait pas, c'est que Kuze peut comprendre le russe...",
    cover: '/covers/new-item/Roshidere.jpg',
  banner: 'https://i.imgur.com/wYhhX51.jpeg',
    tags: ['Romance','École','Comédie','Tranche de vie'],
    status: 'En cours',
  year: '2022',
    rating: 0,
    genres: ['Romance','École','Comédie','Tranche de vie']
  },
  'wistoria': {
    title: 'Wistoria: Wand and Sword',
    alternativeTitle: 'Tsue to Tsurugi no Wistoria',
    author: 'Fujino Omori',
    artist: 'Toshi Aoi',
  description: "Cherchant à tenir la promesse faite à un ami d'enfance, Will Serfort intègre l'Académie magique de Rigarden dans le but de se hisser au sommet du monde magique. Mais il y a un problème : il ne sait pas utiliser la magie ! Dans un monde où la magie est tout, Will devra compter sur son épée et sa détermination pour prouver sa valeur.",
    cover: '/covers/new-item/wistoria.jpg.webp',
  banner: 'https://i.imgur.com/TiVX23U.jpeg',
    tags: ['Fantaisie', 'Aventure', 'École', 'Shonen'],
    status: 'En cours',
  year: '2020',
    rating: 8.7,
    genres: ['Action', 'Fantaisie', 'École', 'Magie']
  },
  'wind-breaker': {
    title: 'Wind Breaker',
    alternativeTitle: 'WIND BREAKER',
    author: 'Nii Satoru',
    artist: '',
  description: "Au lycée Fûrin, on n’a pas la moyenne, mais on sait se battre ! Cet établissement a le pire taux de délinquance du pays. Fraîchement débarqué en ville, Haruka Sakura arrive avec l’intention de se mesurer aux meilleurs bagarreurs afin de devenir le meilleur de tous ! Cependant, il découvre rapidement que le lycée a changé depuis quelques années lorsqu’il est confronté à un groupe, Wind Breaker, qui protège la ville…",
  cover: 'https://i.imgur.com/KIlaTb0.jpeg',
  banner: 'https://i.imgur.com/DtZQySr.jpeg',
    tags: ['Furyo','Action','École','Shonen'],
    status: 'En cours',
    year: '2021',
    rating: 0,
    genres: ['Furyo','Action','École','Shonen']
  },
  'grand-blue': {
    title: 'Grand Blue',
    alternativeTitle: 'Grand Blue Dreaming',
    author: 'Kenji Inoue',
    artist: 'Kimitake Yoshioka',
    description: "La vie de Iori Kitahara prend une autre tournure quand il décide de partir s'installer dans la petite ville côtière d'Izu pour y faire ses études universitaires et commencer une nouvelle vie de rêve qu'il s'imagine remplie de belles filles et de bons amis.",
    cover: '/covers/new-item/Grand Blue.jpg',
  banner: 'https://i.imgur.com/2A3IHMO.jpeg',
    tags: ['Comédie', 'Tranche de vie', 'Ecchi', 'Seinen'],
    status: 'En cours',
    year: '2014',
    rating: 9.2,
    genres: ['Comédie', 'Tranche de vie', 'Université']
  }
};

export default function SeriesPage() {
  const { slug } = useParams();
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [flags, setFlags] = useState({});

  const series = seriesData[slug] || seriesData['wistoria'];
  const latestChapter = chapters.length > 0 ? Math.max(...chapters.map(ch => Number(ch.number) || 0)) : 0;
  const latestChapterFolder = useMemo(() => {
    if (chapters.length === 0) return null;
    const target = chapters.reduce((acc, ch) => {
      const n = Number(ch.number) || 0;
      if (!acc || n > (Number(acc.number) || 0)) return ch;
      return acc;
    }, null);
    return target?.folder || target?.route || null;
  }, [chapters]);

  // Load dark mode preference (default to true if missing) and react to global changes
  useEffect(() => {
    const saved = localStorage.getItem('darkMode');
    if (saved) setDarkMode(JSON.parse(saved));
    else setDarkMode(true);
    const onTheme = (e) => {
      if (e && e.detail && typeof e.detail.darkMode === 'boolean') {
        setDarkMode(e.detail.darkMode);
      } else {
        const s = localStorage.getItem('darkMode');
        if (s) setDarkMode(JSON.parse(s));
      }
    };
    window.addEventListener('theme:change', onTheme);
    return () => window.removeEventListener('theme:change', onTheme);
  }, []);

  // Load chapters data: prefer public/chapters/{slug}/chapters.json, fallback to /data/chapters-data.json
  useEffect(() => {
    let cancelled = false;
    const loadChapters = async () => {
      setLoading(true);
      try {
        // Load flags in parallel
        fetch(`/data/chapters-flags.json?t=${Date.now()}`, { cache: 'no-store' })
          .then(r => r.ok ? r.json() : {})
          .then(d => { if (!cancelled) setFlags(d || {}); })
          .catch(() => {});

        // Try per-series manifest first
        const res = await fetch(`/chapters/${slug}/chapters.json?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          try {
            const per = await res.json();
            if (per && Array.isArray(per.chapters) && per.chapters.length > 0) {
              const mapped = per.chapters.map((c) => ({
                number: c.number ?? c.no ?? c.n ?? 0,
                title: c.title || (typeof c.number !== 'undefined' ? `Chapitre ${c.number}` : String(c.route || c.folder || '')),
                folder: c.route || c.folder || (typeof c.number !== 'undefined' ? `chapitre-${c.number}` : ''),
                date: c.date,
                pages: c.pages,
              }));
              if (!cancelled) {
                setChapters(mapped);
                setLoading(false);
                return;
              }
            }
          } catch {}
        }
      } catch {}

      // Fallback to legacy chapters-data.json
      try {
        const response = await fetch(`/data/chapters-data.json?t=${Date.now()}`, { cache: 'no-store' });
        const data = await response.json();
        if (!cancelled) setChapters(Array.isArray(data[slug]) ? data[slug] : []);
      } catch (error) {
        console.error('Error loading chapters:', error);
        if (!cancelled) setChapters([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadChapters();
    return () => { cancelled = true; };
  }, [slug]);

  return (
    <div className={`series-page ${darkMode ? 'dark-mode' : ''}`}>
      {/* Hero Section with Banner */}
      <div 
        className={`series-hero ${(['gokurakugai','wistoria','grand-blue','roshidere','tomodachi-game','wind-breaker'].includes(slug)) ? 'gokurakugai-hero' : ''}`}
        style={{
          backgroundImage: `linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.7)), url(${series.banner || series.cover})`
        }}
      >
        <div className="hero-content">
          <div className="series-info">
            <img src={series.cover} alt={series.title} className="series-cover" />
            <div className="series-details">
              <h1 className="series-title">{series.title}</h1>
              {series.alternativeTitle && (
                <p className="series-alt-title">{series.alternativeTitle}</p>
              )}
              <div className="series-meta">
                <span className={`status ${/fini|terminé/i.test(series.status || '') ? 'finished' : 'ongoing'}`}>{series.status}</span>
                <span className="year">{series.year}</span>
              </div>
              <div className="series-tags">
                {series.genres.map(genre => (
                  <span key={genre} className="tag">{genre}</span>
                ))}
              </div>
              <div className="series-actions">
                {latestChapter > 0 && (
                  <Link
                    to={latestChapterFolder ? `/reader/${slug}/${latestChapterFolder}` : `/reader/${slug}/chapitre-${latestChapter}`}
                    className="last-chapter-btn"
                    title={`Aller au chapitre ${latestChapter}`}
                  >
                    Dernier Chapitre (Ch. {latestChapter})
                  </Link>
                )}
                {chapters.length > 0 && (
                  <Link 
                    to={`/reader/${slug}/chapitre-1`} 
                    className="first-chapter-btn"
                    title="Aller au premier chapitre"
                  >
                    Premier chapitre
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Series Information */}
      <div className="series-content">
        <div className="content-container">
          {/* Description */}
          <section className="series-description">
            <h2>Synopsis</h2>
            <p>{series.description}</p>
          </section>

          {/* Staff Info */}
          <section className="series-staff">
            <h2>Informations</h2>
            <div className="staff-grid">
              <div className="staff-item">
                <span className="label">Auteur :</span>
                <span className="value">{series.author}</span>
              </div>
              {slug !== 'wind-breaker' && (
                <div className="staff-item">
                  <span className="label">Artiste :</span>
                  <span className="value">{series.artist || '—'}</span>
                </div>
              )}
              <div className="staff-item">
                <span className="label">Statut :</span>
                <span className="value">{series.status}</span>
              </div>
              <div className="staff-item">
                <span className="label">Année :</span>
                <span className="value">{series.year}</span>
              </div>
            </div>
          </section>

          {/* Chapters List */}
          <section className="chapters-section">
            <h2>Chapitres ({chapters.length})</h2>
            {loading ? (
              <div className="loading">Chargement des chapitres...</div>
            ) : chapters.length > 0 ? (
              <div className="chapters-list">
                {chapters
                  .sort((a, b) => b.number - a.number)
                  .map(chapter => {
                    const id = chapter.folder || chapter.route;
                    const isDisabled = !!flags?.[slug]?.[id];
                    const href = `/reader/${slug}/${id}`;
                    return (
                      <Link
                        key={chapter.number}
                        to={href}
                        className={`chapter-item ${isDisabled ? 'disabled' : ''}`}
                        onClick={isDisabled ? (e) => e.preventDefault() : undefined}
                        title={isDisabled ? "Chapitre indisponible sur demande" : undefined}
                      >
                      <div className="chapter-info">
                        <span className="chapter-number">Ch. {chapter.number}</span>
                        <span className="chapter-title">{chapter.title || `Chapitre ${chapter.number}`}</span>
                      </div>
                      <div className="chapter-meta">
                        {chapter?.date && (
                          <span className="chapter-date">{new Date(chapter.date).toLocaleDateString('fr-FR')}</span>
                        )}
                        {chapter?.pages && (
                          <span className="chapter-pages">{chapter.pages} pages</span>
                        )}
                      </div>
                      </Link>
                    );
                  })}
              </div>
            ) : (
              <div className="no-chapters">Aucun chapitre disponible pour le moment.</div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
