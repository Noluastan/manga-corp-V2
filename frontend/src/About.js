import React from 'react';
import './About.css';

export default function About() {
  return (
    <div className="page-container">
      <header className="about-hero">
        <div className="about-hero__inner">
          <h1>À propos de nous</h1>
          <p>
            Nous sommes une équipe de passionnés qui œuvre à rendre vos lectures plus accessibles et agréables.
            Sur cette page, découvrez qui nous sommes et comment vous pouvez contribuer à l’aventure.
          </p>
        </div>
      </header>

      <main className="page-content">
        <section className="about-section">
          <h2>On recrute à tous les postes</h2>
          <p className="about-section__subtitle">
            Rejoignez l’équipe selon vos compétences et votre envie d’apprendre. Débutants bienvenus, formations possibles sur certains postes.
          </p>

          <div className="level-legend" aria-label="Échelle de priorité des postes">
            <span className="legend-label">Échelle de priorité:</span>
            <span className="legend-pill legend-1">+</span>
            <span className="legend-pill legend-2">++</span>
            <span className="legend-pill legend-3">+++</span>
            <span className="legend-note">Plus il y a de « + », plus on recherche ce poste.</span>
          </div>

          <div className="role-grid">
            <article className="role-card">
              <h3 className="role-title">Lettrage <span className="level level-3" title="Priorité élevée ( +++ )">+++</span></h3>
              <p className="role-note">Formation possible</p>
            </article>

            <article className="role-card">
              <h3 className="role-title">Cleaner <span className="level level-2" title="Priorité moyenne ( ++ )">++</span></h3>
              <p className="role-note">Formation possible</p>
            </article>

            <article className="role-card">
              <h3 className="role-title">Traducteur <span className="level level-1" title="Priorité standard ( + )">+</span></h3>
              <ul className="role-details">
                <li>Jap → Fr</li>
                <li>Ang → Fr</li>
              </ul>
            </article>

            <article className="role-card">
              <h3 className="role-title">Check <span className="level level-1" title="Priorité standard ( + )">+</span></h3>
            </article>

            <article className="role-card">
              <h3 className="role-title">Coloriste <span className="level level-1" title="Priorité standard ( + )">+</span></h3>
              <p className="role-note">Débutant comme confirmé, vous pouvez vous amuser</p>
            </article>
          </div>

          <div className="recruit-cta">
            <p>
              Intéressé·e ? Contactez-nous et parlez-nous de vous, de vos disponibilités et du poste qui vous attire.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}