import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './GlobalNavbar.css';
import InlineChapterSwitcher from './InlineChapterSwitcher';

// Custom SVG Icons
const MoonIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="custom-icon">
    <path 
      d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" 
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const SunIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="custom-icon">
    <circle 
      cx="12" 
      cy="12" 
      r="5" 
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <line x1="12" y1="1" x2="12" y2="3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    <line x1="12" y1="21" x2="12" y2="23" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    <line x1="1" y1="12" x2="3" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    <line x1="21" y1="12" x2="23" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

export default function GlobalNavbar() {
  const [darkMode, setDarkMode] = useState(true);
  const [isToggling, setIsToggling] = useState(false);
  const location = useLocation();
  const isReader = location.pathname.startsWith('/reader/');

  const toggleDarkMode = () => {
    setIsToggling(true);
    setTimeout(() => {
      setDarkMode(!darkMode);
      setIsToggling(false);
    }, 300);
  };

  // Load dark mode preference (default to true if missing)
  useEffect(() => {
    const saved = localStorage.getItem('darkMode');
    if (saved) setDarkMode(JSON.parse(saved));
    else setDarkMode(true);
  }, []);

  // Save dark mode preference and apply to document
  useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
    document.body.classList.toggle('dark-mode', darkMode);
    // Notify the app so pages can react in real-time
    try {
      const ev = new CustomEvent('theme:change', { detail: { darkMode } });
      window.dispatchEvent(ev);
    } catch (_) {
      // ignore in non-browser contexts
    }
  }, [darkMode]);

  const isActive = (path) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <nav className={`global-navbar ${darkMode ? 'dark-mode' : ''}`}>
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <span>Manga-Corporation</span>
        </Link>
        
        <ul className="navbar-menu">
          <li className="navbar-item">
            <Link 
              to="/" 
              className={`navbar-link ${isActive('/') ? 'active' : ''}`}
            >
              <span>Accueil</span>
              <div className="progress-line"></div>
            </Link>
          </li>
          <li className="navbar-item">
            <Link 
              to="/about" 
              className={`navbar-link ${isActive('/about') ? 'active' : ''}`}
            >
              <span>À propos</span>
              <div className="progress-line"></div>
            </Link>
          </li>
        </ul>
        {/* Centered chapter switcher (only renders content on reader routes) */}
        <div className="navbar-center-chapters">
          <InlineChapterSwitcher />
        </div>
        
        <div className="navbar-icons">
          <a
            href="https://discord.gg/UJWGvC3gC4"
            className="social-icon"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Rejoindre notre Discord"
            title="Rejoindre notre Discord"
          >
            <i className="fa-brands fa-discord"></i>
          </a>
          <a
            href="https://x.com/MC_MangaCorp"
            className="social-icon"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Suivre sur X (Twitter)"
            title="Suivre sur X (Twitter)"
          >
            <i className="fa-brands fa-twitter"></i>
          </a>
          <span className="navbar-sep">|</span>
          <button 
            className={`dark-mode-toggle ${isToggling ? 'activating' : ''}`}
            onClick={toggleDarkMode}
            title={darkMode ? 'Activer le mode clair' : 'Activer le mode sombre'}
          >
            {darkMode ? <SunIcon /> : <MoonIcon />}
          </button>
          {isReader && (
            <button
              type="button"
              className="navbar-settings-btn"
              aria-label="Réglages du lecteur"
              title="Réglages"
              onClick={() => {
                // Dispatch a global event so the Reader can react
                const ev = new Event('reader:toggleSettings');
                window.dispatchEvent(ev);
              }}
            >
              <span className="navbar-gear" aria-hidden="true">⚙</span>
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}