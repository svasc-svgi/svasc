import React, { useMemo, useState, useEffect } from 'react';
import { Flame, Users, Clock, Award } from 'lucide-react';

const MaruthamEventsShowcase = ({
  events = [],
  failedImages = {},
  onImgError,
  onViewRules,
  onRegister,
}) => {
  const [pageSize, setPageSize] = useState(3);
  const [activePage, setActivePage] = useState(0);

  useEffect(() => {
    const updateSize = () => {
      if (window.innerWidth <= 680) setPageSize(1);
      else if (window.innerWidth <= 1024) setPageSize(2);
      else setPageSize(3);
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const pages = useMemo(() => {
    const chunks = [];
    for (let i = 0; i < events.length; i += pageSize) {
      chunks.push(events.slice(i, i + pageSize));
    }
    return chunks.length > 0 ? chunks : [[]];
  }, [events, pageSize]);

  useEffect(() => {
    if (activePage >= pages.length) setActivePage(0);
  }, [activePage, pages.length]);

  const currentItems = pages[activePage] || [];

  return (
    <section className="mv-evshowcase" aria-labelledby="mv-evshowcase-heading">
      {/* Subtle decorative line marks echoing the reference layout */}
      <svg className="mv-evshowcase__deco mv-evshowcase__deco--left" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <path d="M28 14H52M33 14V31L18 62C16.8 64.5 18.6 67 21.4 67H58.6C61.4 67 63.2 64.5 62 62L47 31V14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M25 50H55" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <svg className="mv-evshowcase__deco mv-evshowcase__deco--right" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <circle cx="40" cy="18" r="6" stroke="currentColor" strokeWidth="2.4" />
        <path d="M36 24L22 66M44 24L58 66M25 46C33 52 47 52 55 46" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <div className="mv-evshowcase__ring" aria-hidden="true" />

      <div className="mv-container">
        {/* Heading styled like Trending Course's */}
        <div className="mv-evshowcase__head mv-reveal">
          <div className="mv-evshowcase__title-row">
            <span className="mv-evshowcase__flame" aria-hidden="true">
              <Flame size={28} strokeWidth={2.2} />
            </span>
            <h2 id="mv-evshowcase-heading" className="mv-evshowcase__title">
              Our Events
            </h2>
          </div>
          <p className="mv-evshowcase__subtitle">Events We Conduct</p>
        </div>

        {/* Diagonal-striped rounded tray with elevated overlapping event cards */}
        <div className="mv-evshowcase__stage mv-reveal">
          <div className="mv-evshowcase__tray" aria-hidden="true" />

          <div
            className={`mv-evshowcase__grid mv-evshowcase__grid--cols-${pageSize}`}
            role="region"
            aria-label={`Featured events page ${activePage + 1} of ${pages.length}`}
          >
            {currentItems.map((ev) => {
              const broken = Boolean(failedImages[ev.id]);
              return (
                <article key={ev.id} className="mv-evspot-card">
                  <div className="mv-evspot-card__media">
                    <div className="mv-evspot-card__target" aria-hidden="true" />
                    {!broken ? (
                      <img
                        src={ev.image}
                        alt={`${ev.name} — ${ev.category} competition at Marutham – Vibrance 27`}
                        loading="lazy"
                        decoding="async"
                        onError={() => onImgError(ev.id)}
                      />
                    ) : (
                      <div className="mv-evspot-card__fallback" role="img" aria-label={`${ev.name} photo pending`}>
                        <Award size={28} aria-hidden="true" />
                        <span>{ev.name}</span>
                      </div>
                    )}
                    <span className="mv-evspot-card__badge">{ev.category}</span>
                  </div>

                  <div className="mv-evspot-card__body">
                    <h3 className="mv-evspot-card__name">{ev.name}</h3>
                    <p className="mv-evspot-card__meta">
                      <span><Users size={13} aria-hidden="true" /> {ev.teamSizeLabel}</span>
                      <span><Clock size={13} aria-hidden="true" /> {ev.duration}</span>
                    </p>
                    <div className="mv-evspot-card__btns">
                      <button
                        type="button"
                        className="mv-btn mv-btn--outline-navy"
                        onClick={() => onViewRules(ev)}
                      >
                        Rules
                      </button>
                      <button
                        type="button"
                        className="mv-btn mv-btn--navy"
                        onClick={() => onRegister(ev.id)}
                      >
                        Register
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Elongated pill + dot pagination matching screenshot */}
        {pages.length > 1 && (
          <div className="mv-pill-dots" role="tablist" aria-label="Featured events pages">
            {pages.map((_, idx) => (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={idx === activePage}
                aria-label={`Show events group ${idx + 1}`}
                className={`mv-pill-dot ${idx === activePage ? 'is-active' : ''}`}
                onClick={() => setActivePage(idx)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default MaruthamEventsShowcase;
