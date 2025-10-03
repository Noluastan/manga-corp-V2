import React from 'react';
import './MainPage.css';

function MainPage() {
  return (
    <div className="main-bg">
      <nav className="main-nav">
        <div className="nav-left">
          <span className="logo">BigSolo</span>
          <ul className="nav-menu">
            <li>Accueil</li>
            <li>À propos</li>
            <li>Séries</li>
          </ul>
        </div>
        <div className="nav-right">
          <i className="fa-brands fa-discord"></i>
          <i className="fa-brands fa-twitter"></i>
          <span className="nav-sep">|</span>
          <i className="fa-solid fa-moon"></i>
        </div>
      </nav>
      <section className="main-hero">
        <div className="hero-content">
          <div className="hero-label">RECOMMANDÉ</div>
          <h1 className="hero-title">Le fil rouge de Koyori</h1>
          <div className="hero-tags">
            <span className="tag">One-shot</span>
            <span className="tag">Drame</span>
            <span className="tag">Fantaisie</span>
            <span className="tag">Surnaturel</span>
          </div>
          <p className="hero-desc">Un jour, Koyori, une jeune fille, voit soudain un fil rouge s’enrouler autour de son petit doigt. Séchant l’école, elle suit le fil et rencontre Beniko, une jeune fille voyageant seule. Que verront-elles toutes les deux au bout du fil ?</p>
          <div className="hero-actions">
            <button className="hero-btn">Lire le One-shot</button>
            <span className="hero-status">Fini</span>
          </div>
        </div>
        <div className="hero-bg"></div>
        <div className="hero-carousel">
          <span className="carousel-dot active"></span>
          <span className="carousel-dot"></span>
          <span className="carousel-dot"></span>
          <span className="carousel-dot"></span>
          <span className="carousel-dot"></span>
        </div>
      </section>
      <section className="main-series">
        <h2>Séries</h2>
        <div className="series-grid">
          {/* Wistoria */}
          <div className="series-card">
            <img src="https://cdn.imgchest.com/files/1c52b4955646.webp" alt="Wistoria" />
            <div className="series-title">Wistoria</div>
          </div>
          {/* Grand Blue */}
          <div className="series-card">
            <img src="https://cdn.imgchest.com/files/8dc208416d78.jpg" alt="Grand Blue" />
            <div className="series-title">Grand Blue</div>
          </div>
          {/* Gokurakugai */}
            <div className="series-card">
              <img src="/covers/new-item/Gokurakugai.jpg" alt="Gokurakugai" />
              <div className="series-title">Gokurakugai</div>
            </div>
          {/* Roshidere */}
            <div className="series-card">
              <img src="/covers/new-item/Roshidere.jpg" alt="Roshidere" />
              <div className="series-title">Roshidere</div>
            </div>
        </div>
      </section>
    </div>
  );
}

export default MainPage;
