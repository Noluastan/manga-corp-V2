import React, { useEffect, useState } from 'react';

function StarRating({ value, onChange }) {
  return (
    <span>
      {[1,2,3,4,5].map(star => (
        <span
          key={star}
          style={{ cursor: 'pointer', color: star <= value ? '#FFD700' : '#CCC', fontSize: '1.5em' }}
          onClick={() => onChange(star)}
        >★</span>
      ))}
    </span>
  );
}

function Home() {
  const [series, setSeries] = useState([]);

  useEffect(() => {
    fetch('/api/series')
      .then(res => res.json())
      .then(data => setSeries(data));
  }, []);

  const handleRate = (id, note) => {
    fetch(`/api/series/${id}/note`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note })
    })
      .then(res => res.json())
      .then(updated => {
        setSeries(series => series.map(s => s.id === id ? { ...s, note: updated.note } : s));
      });
  };

  const openReader = async (seriesId) => {
    const res = await fetch(`/api/chapters/${seriesId}`);
    const chapters = await res.json();
    if (chapters.length > 0) {
      window.location.href = `/?chapterId=${chapters[0].id}&seriesId=${seriesId}`;
    } else {
      alert('Aucun chapitre disponible pour cette série.');
    }
  };

  const SeriesCard = ({ s }) => {
    const img = s.cover || s.image || '/covers/coming-soon.jpg';
    return (
      <div className="series-card-simple" style={{ position: 'relative' }}>
        <img src={img} alt={s.title} />
        <div className="p-2">
          <h3 className="title-below">{s.title}</h3>
          <div style={{ marginTop: 8 }}>
            <StarRating value={s.note || 0} onChange={note => handleRate(s.id, note)} />
            <button style={{ marginLeft: 10 }} onClick={() => openReader(s.id)}>Lire</button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ maxWidth: 1200, margin: '24px auto', padding: '0 16px' }}>
      <h1>Accueil Scanlation</h1>
      {series.length === 0 ? (
        <div>Aucune série trouvée.</div>
      ) : (
        <div className="series-grid">
          {series.map(s => (
            <SeriesCard key={s.id} s={s} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Home;
