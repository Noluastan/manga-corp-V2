
import React, { useEffect, useState } from 'react';

function MangaReader({ chapterId, seriesId }) {
  const [chapter, setChapter] = useState(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [chaptersList, setChaptersList] = useState([]);

  useEffect(() => {
    fetch(`/api/chapters/${chapterId}`)
      .then(res => res.json())
      .then(data => setChapter(data[0]));
  }, [chapterId]);

  useEffect(() => {
    if (seriesId) {
      fetch(`/api/chapters/${seriesId}`)
        .then(res => res.json())
        .then(data => setChaptersList(data));
    }
  }, [seriesId]);

  if (!chapter) return <div style={{textAlign:'center',marginTop:'40px'}}>Chargement…</div>;
  if (!chapter.images || chapter.images.length === 0) return <div style={{textAlign:'center',marginTop:'40px'}}>Aucune page trouvée.</div>;

  const handleFullscreen = () => {
    setFullscreen(f => !f);
  };

  const handleChapterChange = (e) => {
    window.location.href = `?chapterId=${e.target.value}&seriesId=${seriesId}`;
  };

  return (
    <div style={{ textAlign: 'center', background: fullscreen ? '#111' : 'transparent', minHeight: fullscreen ? '100vh' : 'auto', color: fullscreen ? '#fff' : '#222', position: fullscreen ? 'fixed' : 'static', top: 0, left: 0, width: fullscreen ? '100vw' : 'auto', zIndex: fullscreen ? 9999 : 'auto' }}>
      <div style={{ padding: '20px 0' }}>
        <h2 style={{ margin: 0 }}>{chapter.title}</h2>
        <span style={{ fontSize: '1rem', color: fullscreen ? '#ccc' : '#666' }}>Chapitre #{chapter.id}</span>
        {chaptersList.length > 1 && (
          <div style={{ marginTop: '10px' }}>
            <label htmlFor="chapter-select">Aller au chapitre : </label>
            <select id="chapter-select" value={chapter.id} onChange={handleChapterChange}>
              {chaptersList.map(ch => (
                <option key={ch.id} value={ch.id}>{ch.title || `Chapitre ${ch.id}`}</option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <img
          src={`/${chapter.images[currentPage]}`}
          alt={`Page ${currentPage + 1}`}
          style={{ maxWidth: fullscreen ? '98vw' : '90vw', maxHeight: fullscreen ? '95vh' : '80vh', boxShadow: '0 0 20px #0006', borderRadius: '8px' }}
        />
        <div style={{ margin: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '15px' }}>
          <button onClick={() => setCurrentPage(p => Math.max(0, p - 1))} disabled={currentPage === 0}>Précédent</button>
          <span style={{ fontWeight: 'bold' }}>Page {currentPage + 1} / {chapter.images.length}</span>
          <button onClick={() => setCurrentPage(p => Math.min(chapter.images.length - 1, p + 1))} disabled={currentPage === chapter.images.length - 1}>Suivant</button>
          <button onClick={handleFullscreen} style={{ marginLeft: '20px' }}>{fullscreen ? 'Quitter le plein écran' : 'Plein écran'}</button>
        </div>
      </div>
    </div>
  );
}

export default MangaReader;
