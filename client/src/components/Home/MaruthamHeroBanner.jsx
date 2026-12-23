import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, ArrowRight } from 'lucide-react';
import svascLogo from './SVCAS-Logo.jpg';
import './MaruthamHeroBanner.css';

/**
 * Permanent promotional banner integrated inside the Home Page Hero Section.
 * Completely independent of MaruthamPopup state, localStorage, or sessionStorage.
 * Entire banner (including the REGISTER NOW CTA) navigates to `/marutham`.
 */
const MaruthamHeroBanner = () => {
  return (
    <Link
      to="/marutham"
      className="mv-hbanner"
      aria-label="MARUTHAM – Intelligent Farming: Up to ₹2 Lakhs Prize Money! Click to register now."
    >
      {/* Subtle diagonal gold sheen overlay */}
      <span className="mv-hbanner__glow" aria-hidden="true" />

      {/* Left: College Branding + Poster Thumbnail + Event Identity */}
      <div className="mv-hbanner__brand">
        <img
          src={svascLogo}
          alt="Shree Venkateshwara Arts and Science College logo"
          className="mv-hbanner__logo"
        />
        <img
          src="/marutham/poster.jpg?v=2k27"
          alt="Marutham event poster preview"
          className="mv-hbanner__poster"
          loading="eager"
          decoding="async"
        />
        <div className="mv-hbanner__titles">
          <span className="mv-hbanner__college">
            Shree Venkateshwara Arts &amp; Science (Co-Education) College
          </span>
          <span className="mv-hbanner__event">
            MARUTHAM – <span>INTELLIGENT FARMING</span>
          </span>
          <span className="mv-hbanner__sub">
            Showcase Your Innovation. Compete with the Best. Win Big!
          </span>
        </div>
      </div>

      {/* Center: Dominant ₹2 LAKHS Prize Highlight */}
      <div className="mv-hbanner__prize">
        <span className="mv-hbanner__trophy" aria-hidden="true">
          <Trophy size={22} strokeWidth={2.2} />
        </span>
        <div className="mv-hbanner__prize-text">
          <span className="mv-hbanner__prize-kicker">UP TO</span>
          <strong className="mv-hbanner__prize-amount">₹2 LAKHS</strong>
          <span className="mv-hbanner__prize-label">PRIZE MONEY!</span>
        </div>
      </div>

      {/* Right: Prominent REGISTER NOW Button Look-Alike */}
      <span className="mv-hbanner__cta">
        REGISTER NOW
        <ArrowRight size={17} strokeWidth={2.4} aria-hidden="true" />
      </span>
    </Link>
  );
};

export default MaruthamHeroBanner;
