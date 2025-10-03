import React from 'react';
import './HomeSolo.css';
import OverlayWorksGrid from './components/OverlayWorksGrid';
import HeroSlider from './components/HeroSlider';


const carouselSlides = [
  {
    title: 'Wistoria',
    tags: ['Shonen', 'Fantaisie', 'Aventure', 'École'],
    description: "Cherchant à tenir la promesse faite à un ami d'enfance, Will Serfort intègre l'Académie magique de Rigarden dans le but de se hisser au sommet du monde magique. Mais il y a un problème : il ne sait pas utiliser la magie ! Dans un monde où la magie est tout, Will devra compter sur son épée et sa détermination pour prouver sa valeur.",
    button: 'Lire Wistoria',
    status: 'En cours',
    bg: 'https://i.imgur.com/TiVX23U.jpeg',
    blur: true,
    img: '/covers/new-item/wistoria.jpg.webp',
    ctaColor: '#87CEEB' // sky blue for slide 1
  },
  {
    title: 'Grand Blue',
    tags: ['Comédie', 'Tranche de vie', 'Ecchi', 'Seinen'],
    description: "La vie de Iori Kitahara prend une autre tournure quand il décide de partir s'installer dans la petite ville côtière d'Izu pour y faire ses études universitaires.",
    button: 'Lire Grand Blue',
    status: 'En cours',
    bg: 'https://i.imgur.com/2A3IHMO.jpeg',
    img: '/covers/grand-blue-banner.jpg',
    ctaColor: '#39FF14' // neon green for slide 2
  },
  {
    title: 'Gokurakugai',
    tags: ['Action', 'Surnaturel', 'Shonen', 'Démons'],
    description: 'Dans un quartier populaire de Tokyo appelé Gokurakugai, deux chasseurs de démons travaillent ensemble pour éliminer les créatures maléfiques qui terrorisent les habitants.',
    button: 'Lire Gokurakugai',
    status: 'En cours',
    bg: 'https://i.imgur.com/N3hCn8s.jpeg',
    blur: true
  }
];

const series = [
  {
    title: 'Wistoria',
    image: '/covers/new-item/wistoria.jpg.webp',
    description: "Cherchant à tenir la promesse faite à un ami d'enfance, Will Serfort intègre l'Académie magique de Rigarden dans le but de se hisser au sommet du monde magique. Mais il y a un problème : il ne sait pas utiliser la magie ! Ses compétences à l'épée seront-elles la clé qui lui permettra de révéler son véritable potentiel ?",
    tags: ['Drame','École','Romance','Tranche de vie','Shonen'],
    ch: 'Ch. 164',
    
  },
  {
    title: 'Grand Blue',
    image: '/covers/new-item/Grand Blue.jpg',
    description: "La vie de Iori Kitahara prend une autre tournure quand il décide de partir s'installer dans la petite ville côtière d'Izu pour y faire ses études universitaires.",
    tags: ['Comédie','Tranche de vie','Ecchi','Seinen'],
    ch: 'Ch. 120',
    
  },
  {
    title: 'Gokurakugai',
    image: '/covers/new-item/Gokurakugai.jpg',
    description: 'Dans un quartier populaire de Tokyo appelé Gokurakugai, deux chasseurs de démons travaillent ensemble pour éliminer les créatures maléfiques qui terrorisent les habitants.',
    tags: ['Action','Surnaturel','Shonen','Demons'],
    ch: 'Ch. 45',
    
  },
  {
    title: 'Roshidere',
    image: '/covers/new-item/Roshidere.jpg',
    description: 'Alya, une étudiante russe froide et distante, murmure parfois des mots doux en russe. Mais ce qu\'elle ne sait pas, c\'est que Kuze peut comprendre le russe...',
    tags: ['Romance','École','Comédie','Tranche de vie'],
    ch: 'Ch. 28',
    
  },
  {
    title: 'Tomodachi Game',
    image: '/covers/new-item/Tomodachi Game.jpg',
    description: 'Yuuichi et ses amis se retrouvent piégés dans un jeu mortel où l\'amitié et l\'argent sont mis à l\'épreuve. Qui peut-on vraiment faire confiance ?',
    tags: ['Psychologique','Thriller','Drame','Seinen'],
    ch: 'Ch. 123',
    
  }
];

export default function HomeSolo() {
  const [editMode] = React.useState(false); // mode édition retiré visuellement
  const [overrides, setOverrides] = React.useState({});
  const [latestChapters, setLatestChapters] = React.useState({});
  const [latestInfo, setLatestInfo] = React.useState({}); // { slug: { number, folder } }


  // Load latest chapters info (number + folder) and poll every 10s
  React.useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/data/chapters-data.json?t=${Date.now()}`, { cache: 'no-store' });
        const data = await res.json();
        if (cancelled) return;
        const nums = {};
        const info = {};
        for (const [slug, list] of Object.entries(data || {})) {
          if (Array.isArray(list) && list.length > 0) {
            const latestNum = Math.max(...list.map(ch => ch.number));
            nums[slug] = latestNum;
            const latest = list.find(ch => ch.number === latestNum) || list[list.length - 1];
            info[slug] = { number: latestNum, folder: latest.folder };
          }
        }
        setLatestChapters(nums);
        setLatestInfo(info);
      } catch (_) {
        // ignore transient fetch errors
      }
    };
    load();
    const id = setInterval(load, 10000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  // Load saved covers for home series
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem('home_covers');
      if (raw) {
        const map = JSON.parse(raw);
        if (map && typeof map === 'object') {
          // normalize/validate overrides to avoid invalid values (e.g. missing protocol)
          const normalizeOverride = (u) => {
            if (!u || typeof u !== 'string') return null;
            let t = u.trim();
            // add protocol if missing and looks like a hostname/path
            if (!/^https?:\/\//i.test(t) && !t.startsWith('/')) {
              if (/^[a-z0-9.-]+\//i.test(t)) t = 'https://' + t;
            }
            // accept local covers
            if (t.startsWith('/covers/')) return t;
            // accept only obvious image URLs (by extension) to avoid HTML pages
            if (/^https?:\/\//i.test(t) && /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(t)) return t;
            return null;
          };

          const filtered = Object.keys(map).reduce((acc, k) => {
            const v = normalizeOverride(map[k]);
            if (v) acc[k] = v;
            return acc;
          }, {});

          setOverrides(filtered);
        }
      }
    } catch (e) {
      // ignore parse errors
    }
  }, []);

  const saveOverrides = (map) => {
    localStorage.setItem('home_covers', JSON.stringify(map));
    setOverrides(map);
  };

  // Valide/normalise l'URL saisie par l'utilisateur pour éviter les pages HTML (albums, galeries)
  const validateAndNormalizeInput = (u) => {
    if (!u || typeof u !== 'string') return null;
    let t = u.trim();
    // Normaliser les séparateurs Windows et tenter d'extraire un chemin web depuis /public
    t = t.replace(/\\/g, '/');
    const tl = t.toLowerCase();
    // Si le chemin pointe vers .../public/... -> transformer en chemin web absolu à partir de /public,
    // en préservant la casse et les espaces du chemin original
    const iPublic = tl.indexOf('/public/');
    if (iPublic >= 0) {
      const sliceFrom = iPublic + '/public/'.length;
      t = t.substring(sliceFrom);
      if (!t.startsWith('/')) t = '/' + t; // ex: /covers/new-item/xxx.jpg
    }
    // Sinon, si on trouve /covers/... quelque part, extraire à partir de là en préservant la casse
    const iCovers = tl.indexOf('/covers/');
    if (!t.startsWith('/covers/') && iCovers >= 0) {
      t = t.substring(iCovers);
      if (!t.startsWith('/')) t = '/' + t;
    }
    if (!t) return null;
    // Ajoute https:// si on dirait un host chemin sans protocole
    if (!/^https?:\/\//i.test(t) && !t.startsWith('/')) {
      if (/^[a-z0-9.-]+\//i.test(t)) t = 'https://' + t;
    }
    // Autoriser les fichiers locaux dans /covers
    if (t.startsWith('/covers/')) return t;

    // Gérer quelques cas Imgur courants
    const mAlbum = t.match(/^https?:\/\/imgur\.com\/(a|gallery)\//i);
    if (mAlbum) {
      alert("Lien d'album/galerie Imgur détecté. Ouvre l'image, puis copie l'URL directe qui ressemble à i.imgur.com/ID.jpg (pas la page d'album).");
      return null;
    }
    // Cas d'une page image simple: https://imgur.com/ID ou https://imgur.com/ID.jpg
    const mPage = t.match(/^https?:\/\/imgur\.com\/([A-Za-z0-9]+)(\.[a-zA-Z0-9]+)?$/);
    if (mPage) {
      const id = mPage[1];
      const ext = mPage[2] || '.jpg'; // par défaut, tenter .jpg
      t = `https://i.imgur.com/${id}${ext}`;
    }
    // Si domaine imgur sans i., tenter de remplacer le domaine
    const mDomain = t.match(/^https?:\/\/(?:www\.)?imgur\.com\/([^?#]+)$/i);
    if (mDomain && !/\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(t)) {
      // sans extension -> échouera plus bas; l'utilisateur devra fournir un lien direct
    }

    // Vérifier qu'il s'agit d'une URL d'image explicite
    if (/^https?:\/\//i.test(t) && /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(t)) return t;
    // Ou d'un fichier local /covers
    if (t.startsWith('/covers/') && /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(t)) return t;
    return null;
  };

  const setCover = (title, currentUrl) => {
    const url = window.prompt("Colle l'URL (Imgchest, /covers/..., etc.) pour cette série:", currentUrl || '');
    if (!url) return;
    const normalized = validateAndNormalizeInput(url);
    if (!normalized) {
      alert("URL non valide. Fournis un lien direct d'image (se terminant par .jpg/.png/.webp/.gif) ou un chemin local /covers/...");
      return;
    }
    const next = { ...overrides, [title]: normalized };
    saveOverrides(next);
  };

  // resetCovers was intentionally removed as cover edit controls are hidden on the home page

  // Utilitaires
  
  // Regroupement en "en cours" et "finis"
  const ongoingTitles = new Set(['Wistoria','Grand Blue','Gokurakugai','Roshidere']);
  const finishedTitles = new Set(['Tomodachi Game']);
  const ongoing = series.filter(s => ongoingTitles.has(s.title));
  const finished = series.filter(s => finishedTitles.has(s.title));

  const buildSlug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');

  // Préparer les slides pour le nouveau HeroSlider
  const heroSlides = carouselSlides.map((s) => {
    const slug = buildSlug(s.title);
    const latest = latestInfo[slug];
    // Par défaut, CTA pointe vers le dernier chapitre s'il existe, sinon vers la page série
    let ctaHref = latest && latest.folder
      ? `/reader/${slug}/${latest.folder}`
      : (latestChapters[slug]
          ? `/reader/${slug}/chapitre-${latestChapters[slug]}`
          : `/series/${slug}`);
    // Cas One-shot: rediriger vers la page one-shot si tag présent
    if ((s.tags || []).some(t => /one-?shot/i.test(t))) {
      ctaHref = '/oneshot';
    }
    const latestNum = latest?.number ?? latestChapters[slug];
    const ctaText = latestNum
      ? `Lire le dernier chapitre (${latestNum}) de ${s.title}`
      : `Lire le dernier chapitre de ${s.title}`;

    return {
      image: s.bg || s.img,
      title: s.title,
      subtitle: s.description,
      ctaText,
      ctaHref,
      blur: !!s.blur,
      ctaColor: s.ctaColor,
    };
  });

  return (
    <div className="solo-bg">
      {/* Nouveau HeroSlider basé sur Flowbite - hauteur réduite */}
      <HeroSlider
        slides={heroSlides}
        autoMs={5000}
        heightClass="h-[28vh] md:h-[36vh] lg:h-[42vh]"
        fullBleed={true}
      />
      {/* Section 1: Séries en cours (toujours affichée) */}
      <section className="solo-series solo-series-ongoing">
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}>
          <h2 style={{margin:0}}>Séries en cours</h2>
        </div>
        {/* Animated overlay cards (bigsolo-like) for 4 ongoing series */}
        <OverlayWorksGrid
          items={(function(){
            const list = ongoing.map((s) => {
            const slug = buildSlug(s.title);
            const latest = latestInfo[slug];
            const href = latest && latest.folder
              ? `/reader/${slug}/${latest.folder}`
              : (latestChapters[slug] ? `/reader/${slug}/chapitre-${latestChapters[slug]}` : `/series/${slug}`);
              return {
                title: s.title,
                cover: overrides[s.title] || s.image,
                description: s.description,
                genres: s.tags || [],
                seriesHref: `/series/${slug}`,
                href,
              };
            });
            // Insert a no-image duplicate right after Roshidere
            const i = list.findIndex(it => it.title.toLowerCase() === 'roshidere');
            if (i >= 0) {
              const wbTitle = 'Wind Breaker';
              const wbSlug = buildSlug(wbTitle);
              // Force CTA to the series page for Wind Breaker
              const hrefWB = `/series/${wbSlug}`;
              const dup = {
                title: wbTitle,
                cover: 'https://i.imgur.com/KIlaTb0.jpeg',
                description: "Fraîchement débarqué en ville, Haruka Sakura arrive avec l’intention de se mesurer aux meilleurs bagarreurs afin de devenir le meilleur de tous !",
                genres: ['Action','École','Délinquants','Furyo','Shonen'],
                seriesHref: `/series/${wbSlug}`,
                href: hrefWB,
                noImage: true,
              };
              list.splice(i + 1, 0, dup);
            }
            return list;
          })()}
        />
      </section>

      {/* Section 2: Séries finis (en dessous) */}
      {finished.length > 0 && (
        <section className="solo-series solo-series-finished">
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}>
            <h2 style={{margin:0}}>Séries finis</h2>
          </div>
          <OverlayWorksGrid
            items={finished.map((s) => {
              const slug = buildSlug(s.title);
              const latest = latestInfo[slug];
              const href = latest && latest.folder
                ? `/reader/${slug}/${latest.folder}`
                : (latestChapters[slug] ? `/reader/${slug}/chapitre-${latestChapters[slug]}` : `/series/${slug}`);
              return {
                title: s.title,
                cover: overrides[s.title] || s.image,
                description: s.description,
                genres: s.tags || [],
                seriesHref: `/series/${slug}`,
                href,
              };
            })}
          />
        </section>
      )}
    </div>
  );
}
