import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import SeriesCard, { normalizeCover } from './components/SeriesCard';
import './ShonenPage.css';

const initialMangas = [
  {
    title: 'Wistoria',
    image: 'https://cdn.imgchest.com/files/1c52b4955646.webp',
    description: "Cherchant à tenir la promesse faite à un ami d'enfance, Will Serfort intègre l'Académie magique de Rigarden dans le but de se hisser au sommet du monde magique. Mais il y a un problème : il ne sait pas utiliser la magie ! Ses compétences à l'épée seront-elles la clé qui lui permettra de révéler son véritable potentiel ?",
    tags: ['Drame','École','Romance','Tranche de vie','Shonen'],
    ch: 'Ch. 164'
  },
  {
    title: 'Grand Blue',
    image: 'https://cdn.imgchest.com/files/8dc208416d78.jpg',
    description: "La vie de Iori Kitahara prend une autre tournure quand il décide de partir s'installer dans la petite ville côtière d'Izu pour y faire ses études universitaires et commencer une nouvelle vie de rêve qu'il s'imagine remplie de belles filles et de bons amis.",
    tags: ['Comédie','Tranche de vie','Ecchi','Seinen'],
    ch: 'Ch. 120'
  },
  {
    title: 'Gokurakugai',
    image: '/covers/gokurakugai.jpg',
    description: "Ruri Aoki, lycéenne, se réveille un matin avec des cornes sur la tête ! D'après sa mère, elle tient probablement ça de son père qui est en réalité... un dragon ?! Malgré cette situation inattendue, Ruri se rend au lycée... Bien évidemment, l'apparition de ces cornes attire l'attention de ses camarades.",
    tags: ['Shonen','Action'],
    ch: 'Ch. 45'
  },
  {
    title: 'Wistoria',
      image: '/covers/wistoria.jpg.webp',
    description: "Cherchant à tenir la promesse faite à un ami d'enfance, Will Serfort intègre l'Académie magique de Rigarden dans le but de se hisser au sommet du monde magique. Mais il y a un problème : il ne sait pas utiliser la magie ! Ses compétences à l'épée seront-elles la clé qui lui permettra de révéler son véritable potentiel ?"
    ,
    tags: ['Fantaisie','Aventure'],
    ch: 'Vol. 1 Ch. 3'
  },
  {
    title: 'Roshidere',
    image: '/covers/roshidere.jpg',
    description: "Dans un monde médiéval et marqué par un passé difficile, erre un mercenaire solitaire nommé Guts, décidé à être seul maître de son destin. Autrefois contraint par un pari perdu à rejoindre les Faucons, une troupe de mercenaires dirigés par Griffith, Guts fut acteur de nombreux combats sanglants et témoin de sombres intrigues politiques. Mais il réalisa soudain que la fatalité n’existe pas et qu’il pouvait reprendre sa liberté s’il le désirait vraiment… Mais un mal le traque sans relâche."
  },
  {
    title: 'Tomodachi Game',
    image: '/covers/new-item/Tomodachi Game.jpg',
    description: "Yuuichi et ses amis se retrouvent piégés dans un jeu mortel où l'amitié et l'argent sont mis à l'épreuve. Qui peut-on vraiment faire confiance ?",
    tags: ['Psychologique','Thriller','Drame','Seinen'],
    ch: 'Ch. 123'
  },
  {
    title: 'Prochainement...',
    image: '/covers/coming-soon.jpg',
    description: "Prochainement..."
  }
];

function ShonenPage() {
  const [search, setSearch] = useState('');
  const [mangas, setMangas] = useState(initialMangas);
  const [editMode, setEditMode] = useState(false);
  const [preview, setPreview] = useState({ visible: false, description: '', image: '', top: 120 });
  const previewTimerRef = React.useRef(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('shonen_covers');
      if (raw) {
        const map = JSON.parse(raw);
        if (map && typeof map === 'object') {
          setMangas(prev => prev.map(m => ({ ...m, image: map[m.title] || m.image })));
        }
      }
    } catch (e) {
      // ignore JSON parse errors
    }
  }, []);

  // cleanup any pending preview timers when the component unmounts
  useEffect(() => {
    return () => {
      if (previewTimerRef.current) {
        clearTimeout(previewTimerRef.current);
        previewTimerRef.current = null;
      }
    };
  }, []);

  const saveOverrides = (list) => {
    const map = {};
    list.forEach(m => { map[m.title] = m.image; });
    localStorage.setItem('shonen_covers', JSON.stringify(map));
  };

  const setCover = (index) => {
    const current = mangas[index]?.image || '';
    const url = window.prompt("Coller l'URL ou le chemin (ex: /covers/grand-blue.jpg) pour ce manga:", current);
    if (!url) return;
    setMangas(prev => {
      const next = prev.map((m, i) => i === index ? { ...m, image: url } : m);
      saveOverrides(next);
      return next;
    });
  };

  const resetCovers = () => {
    localStorage.removeItem('shonen_covers');
    setMangas(initialMangas);
  };

  const filteredMangas = mangas.filter(manga =>
    manga.title.toLowerCase().includes(search.toLowerCase()) ||
    manga.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div id="wrap">
      <div className="search-container">
        <input
          type="text"
          id="search-bar"
          placeholder="Rechercher un manga..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div style={{ marginTop: 10 }}>
          <button onClick={() => setEditMode(!editMode)} style={{ marginRight: 8 }}>{editMode ? 'Quitter édition' : 'Éditer covers'}</button>
          <button onClick={resetCovers} title="Remettre les covers par défaut">Réinitialiser covers</button>
        </div>
      </div>
        <div className="series-grid">
        {filteredMangas.map((manga, idx) => {
          const slug = manga.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
          const prefetch = () => {
            try { const img = new Image(); img.src = normalizeCover(manga.image); } catch (e) {}
          };

          return (
            <SeriesCard
              key={idx}
              title={manga.title}
              cover={manga.image}
              description={manga.description}
              link={`/series/${slug}`}
              tags={manga.tags}
              ch={manga.ch}
              ep={manga.ep}
              editMode={editMode}
              onSetCover={() => setCover(idx)}
              onMouseEnter={(e) => {
                if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
                const rect = e.currentTarget.getBoundingClientRect();
                previewTimerRef.current = setTimeout(()=>{
                  setPreview({ visible: true, description: manga.description, image: normalizeCover(manga.image), top: rect.top + window.scrollY + rect.height/2 });
                }, 160);
              }}
              onMouseLeave={() => {
                if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
                previewTimerRef.current = setTimeout(()=> setPreview(p => ({...p, visible:false})), 120);
              }}
            />
          );
        })}
      </div>
      {preview.visible && (
        <div className="series-preview" style={{top: preview.top}} onMouseEnter={()=>{ if(previewTimerRef.current) clearTimeout(previewTimerRef.current); }} onMouseLeave={()=> setPreview(p=>({...p,visible:false}))}>
          <div className="series-preview-inner">
            <p>{preview.description}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default ShonenPage;
