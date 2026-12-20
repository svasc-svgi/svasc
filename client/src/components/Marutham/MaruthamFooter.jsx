import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ArrowRight } from 'lucide-react';
import { FaFacebookF, FaInstagram } from 'react-icons/fa';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import svascLogo from '../Home/SVCAS-Logo.jpg';

const TARGET_ISO = '2027-01-29T09:00:00+05:30';

const computeRemaining = () => {
  const diff = Math.max(0, new Date(TARGET_ISO).getTime() - Date.now());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  };
};

const MaruthamFooter = () => {
  const [timeLeft, setTimeLeft] = useState(computeRemaining);

  useEffect(() => {
    const id = setInterval(() => setTimeLeft(computeRemaining()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <footer className="mv-footer">
      <div className="mv-footer__band" aria-hidden="true" />

      <div className="mv-container mv-footer__inner">
        <div className="mv-footer__card">
          {/* Top White Upcoming Events + Countdown Strip (matching Screenshot 1) */}
          <div className="mv-footer__countdown-bar">
            <div className="mv-footer__event-info">
              <span className="mv-footer__cal-icon" aria-hidden="true">
                <CalendarDays size={28} strokeWidth={2} />
              </span>
              <div>
                <span className="mv-footer__upcoming-label">Upcoming Events</span>
                <strong className="mv-footer__event-name">
                  {MARUTHAM_CONFIG.festName}
                </strong>
              </div>
            </div>

            <div className="mv-footer__timer" aria-label="Countdown to Marutham – Vibrance 27">
              {[
                { val: timeLeft.days, lbl: 'Days' },
                { val: timeLeft.hours, lbl: 'Hours' },
                { val: timeLeft.minutes, lbl: 'Minutes' },
                { val: timeLeft.seconds, lbl: 'Seconds' },
              ].map((t) => (
                <div key={t.lbl} className="mv-footer__timer-box">
                  <strong>{t.val}</strong>
                  <span>{t.lbl}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 2-Column Body inside floating card */}
          <div className="mv-footer__body">
            <div className="mv-footer__brand-col">
              <Link to="/" className="mv-footer__logo-link">
                <img src={svascLogo} alt="Shree Venkateshwara Arts and Science College logo" />
                <div>
                  <strong>SHREE VENKATESHWARA</strong>
                  <span>Arts &amp; Science (Co-Education) College</span>
                </div>
              </Link>
              <p className="mv-footer__tagline">
                &ldquo;{MARUTHAM_CONFIG.tagline}&rdquo;
              </p>
              <p className="mv-footer__addr">
                {MARUTHAM_CONFIG.organiserLine}
              </p>

              <div className="mv-footer__reach">
                <span>Reach Us</span>
                <div className="mv-footer__socials">
                  <a
                    href="https://www.facebook.com/profile.php?id=100090185957856"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="SVASC Facebook"
                  >
                    <FaFacebookF size={14} />
                  </a>
                  <a
                    href="https://www.instagram.com/sv_asc"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="SVASC Instagram"
                  >
                    <FaInstagram size={15} />
                  </a>
                </div>
              </div>
            </div>

            <div className="mv-footer__help-col">
              <div className="mv-footer__help-head">
                <h3>NEED ANY HELP?</h3>
                <span aria-hidden="true" />
              </div>

              <div className="mv-footer__help-links">
                <a href="mailto:principal@svasc.org">principal@svasc.org</a>
                <a href="tel:+919150868666">+91 91508 68666</a>
                <a href="tel:+919865066242">+91 98650 66242</a>
              </div>

              <div className="mv-footer__updates">
                <p>Ready for {MARUTHAM_CONFIG.dateDisplay}?</p>
                <div className="mv-footer__pill-cta">
                  <span>Join {MARUTHAM_CONFIG.festName}</span>
                  <Link to="/marutham/register" className="mv-footer__pill-btn">
                    Register Now <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mv-footer__bottom">
          <p>
            Copyrights &copy; {new Date().getFullYear()} Shree Venkateshwara Arts and Science (Co-Education) College. All Rights Reserved.
          </p>
          <div className="mv-footer__bottom-links">
            <Link to="/">Home</Link>
            <a href="#events">Events</a>
            <Link to="/marutham/register">Register</Link>
            <a href="#check-status">Check Status</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default MaruthamFooter;
