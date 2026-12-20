import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Menu, X, Users, Clock, Phone, MapPin, Award } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';
import defaultEvents from '../data/maruthamEvents.json';
import { getMaruthamEvents, getMaruthamCelebrity } from '../services/maruthamService';
import MysteryCelebrityReveal from '../components/Marutham/MysteryCelebrityReveal';
import EventDetailModal from '../components/Marutham/EventDetailModal';
import MaruthamRegistrationForm from '../components/Marutham/MaruthamRegistrationForm';
import svascLogo from '../components/Home/SVCAS-Logo.jpg';
import './Marutham.css';

const Marutham = () => {
  const [events, setEvents] = useState(defaultEvents);
  const [celebrity, setCelebrity] = useState(MARUTHAM_CONFIG.defaultCelebrityReveal);
  const [activeCategory, setActiveCategory] = useState('All');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDetailEvent, setSelectedDetailEvent] = useState(null);
  const [preselectedEventId, setPreselectedEventId] = useState(null);
  const [failedImages, setFailedImages] = useState({});
  const [registerInView, setRegisterInView] = useState(false);
  const [formDone, setFormDone] = useState(false);
  const [formStep, setFormStep] = useState(1);
  const [formTotal, setFormTotal] = useState(MARUTHAM_CONFIG.feePerParticipant);

  const registerSectionRef = useRef(null);

  // Sync live events & celebrity reveal settings from backend (falls back seamlessly to local JSON)
  useEffect(() => {
    let active = true;
    getMaruthamEvents()
      .then((res) => {
        if (!active) return;
        const d = res?.data;
        if (Array.isArray(d?.events) && d.events.length > 0) setEvents(d.events);
        if (d?.celebrity) setCelebrity(d.celebrity);
      })
      .catch(() => {});

    getMaruthamCelebrity()
      .then((res) => {
        if (active && res?.data) setCelebrity(res.data);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Scroll reveal observer (respects prefers-reduced-motion in CSS)
  useEffect(() => {
    const els = document.querySelectorAll('.mv-reveal');
    if (typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    els.forEach((el) => obs.observe(el));
    const timer = setTimeout(() => {
      document.querySelectorAll('.mv-reveal').forEach((el) => el.classList.add('is-visible'));
    }, 600);
    return () => {
      obs.disconnect();
      clearTimeout(timer);
    };
  }, [activeCategory, events.length]);

  // Hide floating Register Now pill while registration form is on screen
  useEffect(() => {
    const el = registerSectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => setRegisterInView(entry.isIntersecting),
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const filteredEvents = useMemo(() => {
    if (activeCategory === 'All') return events;
    return events.filter((e) => e.category === activeCategory);
  }, [events, activeCategory]);

  const scrollToSection = useCallback((id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleRegisterForEvent = useCallback(
    (eventId) => {
      setPreselectedEventId(eventId);
      setTimeout(() => scrollToSection('register'), 60);
    },
    [scrollToSection]
  );

  const handleImgError = (eventId) => {
    setFailedImages((prev) => (prev[eventId] ? prev : { ...prev, [eventId]: true }));
  };

  const navLinks = [
    { label: 'Events', target: 'events' },
    { label: 'Rules', target: 'rules' },
    { label: 'Register', target: 'register' },
    { label: 'Contact', target: 'contact' },
  ];

  return (
    <div className="mv-page">
      {/* 1. STICKY TOP BAR */}
      <header className="mv-topbar">
        <div className="mv-container mv-topbar__inner">
          <a
            href="#top"
            className="mv-brand"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <img src={svascLogo} alt="Shree Venkateshwara Arts and Science College emblem" />
            <span className="mv-brand__name">{MARUTHAM_CONFIG.festName}</span>
          </a>

          <nav className="mv-nav" aria-label="Marutham navigation">
            {navLinks.map((n) => (
              <a
                key={n.target}
                href={`#${n.target}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(n.target);
                }}
              >
                {n.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            className="mv-menu-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav className="mv-mobile-nav" aria-label="Mobile Marutham navigation">
            {navLinks.map((n) => (
              <a
                key={n.target}
                href={`#${n.target}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(n.target);
                }}
              >
                {n.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main id="top">
        {/* 2. HERO */}
        <section className="mv-hero">
          <div className="mv-hero__glow" aria-hidden="true" />
          <div className="mv-container mv-hero__inner">
            <span className="mv-hero__label">
              <span className="mv-hero__dot" aria-hidden="true" />
              {MARUTHAM_CONFIG.label}
            </span>
            <h1 className="mv-hero__title">{MARUTHAM_CONFIG.festHeadline}</h1>
            <p className="mv-hero__tagline">{MARUTHAM_CONFIG.tagline}</p>
            <p className="mv-hero__organiser">{MARUTHAM_CONFIG.organiserLine}</p>
            <p className="mv-hero__date">{MARUTHAM_CONFIG.dateDisplay}</p>

            <div className="mv-hero__actions">
              <button
                type="button"
                className="mv-btn mv-btn--primary"
                onClick={() => scrollToSection('register')}
              >
                Register Now
              </button>
              <button
                type="button"
                className="mv-btn mv-btn--outline-gold"
                onClick={() => scrollToSection('events')}
              >
                Explore Events
              </button>
            </div>
          </div>
        </section>

        {/* 3. QUICK FACTS */}
        <section className="mv-facts" aria-label="Festival quick facts">
          <div className="mv-container">
            <div className="mv-facts__grid">
              {MARUTHAM_CONFIG.quickFacts.map((fact) => (
                <div key={fact.label} className="mv-fact-tile">
                  <span className="mv-fact-tile__val">{fact.value}</span>
                  <span className="mv-fact-tile__label">{fact.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. ABOUT */}
        <section className="mv-section mv-section--ivory" id="about">
          <div className="mv-container mv-reveal">
            <div className="mv-section-head">
              <p className="mv-kicker mv-kicker--light">{MARUTHAM_CONFIG.festShort}</p>
              <h2>{MARUTHAM_CONFIG.aboutHeading}</h2>
            </div>
            <p className="mv-about__text">{MARUTHAM_CONFIG.aboutParagraph}</p>

            <div className="mv-about__placeholders">
              <span><strong>Registration Deadline:</strong> {MARUTHAM_CONFIG.placeholders.registrationDeadline}</span>
              <span><strong>Prize Amounts:</strong> {MARUTHAM_CONFIG.placeholders.prizeAmounts}</span>
              <span><strong>Brochure PDF:</strong> {MARUTHAM_CONFIG.placeholders.brochureLabel}</span>
            </div>
          </div>
        </section>

        {/* 5. EVENTS (always visible by default) */}
        <section className="mv-section mv-section--ink" id="events">
          <div className="mv-container">
            <div className="mv-section-head mv-reveal">
              <p className="mv-kicker">Competitions</p>
              <h2>Explore the Events</h2>
              <p className="mv-section-sub">
                {events.length} competitions. Choose up to three.
              </p>
            </div>

            <div className="mv-chips" role="tablist" aria-label="Filter events by category">
              {MARUTHAM_CONFIG.categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat}
                  className={`mv-chip ${activeCategory === cat ? 'is-active' : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="mv-events-grid">
              {filteredEvents.map((ev) => {
                const isImgBroken = Boolean(failedImages[ev.id]);
                return (
                  <article key={ev.id} className="mv-event-card mv-reveal">
                    <div className="mv-event-card__media">
                      {!isImgBroken ? (
                        <img
                          src={ev.image}
                          alt={`${ev.name} — ${ev.category} competition at Marutham – Vibrance 27`}
                          loading="lazy"
                          decoding="async"
                          onError={() => handleImgError(ev.id)}
                        />
                      ) : (
                        <div className="mv-event-card__fallback" role="img" aria-label={`${ev.name} photo placeholder`}>
                          <Award size={28} aria-hidden="true" />
                          <span>{ev.name}</span>
                          <small>{ev.category} · Photo pending</small>
                        </div>
                      )}
                      <span className="mv-event-card__cat">{ev.category}</span>
                    </div>

                    <div className="mv-event-card__body">
                      <h3 className="mv-event-card__title">{ev.name}</h3>
                      <div className="mv-event-card__meta">
                        <span>
                          <Users size={15} aria-hidden="true" />
                          {ev.teamSizeLabel}
                        </span>
                        <span>
                          <Clock size={15} aria-hidden="true" />
                          {ev.duration}
                        </span>
                      </div>
                      <p className="mv-event-card__theme">{ev.theme}</p>
                      <div className="mv-event-card__actions">
                        <button
                          type="button"
                          className="mv-btn mv-btn--outline-gold"
                          onClick={() => setSelectedDetailEvent(ev)}
                        >
                          View Rules
                        </button>
                        <button
                          type="button"
                          className="mv-btn mv-btn--primary"
                          onClick={() => handleRegisterForEvent(ev.id)}
                        >
                          Register for this Event
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SPECIAL CELEBRITY GUEST – MYSTERY REVEAL */}
        <MysteryCelebrityReveal data={celebrity} />

        {/* 6. GENERAL RULES */}
        <section className="mv-section mv-section--ivory" id="rules">
          <div className="mv-container mv-reveal">
            <div className="mv-section-head">
              <p className="mv-kicker mv-kicker--light">Guidelines</p>
              <h2>General rules</h2>
            </div>
            <ol className="mv-rules-list">
              {MARUTHAM_CONFIG.generalRules.map((rule, idx) => (
                <li key={idx}>
                  <span className="mv-rules-num">{idx + 1}</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className="mv-divider" aria-hidden="true"><span /></div>

        {/* 7. HOW TO REGISTER */}
        <section className="mv-section mv-section--ink" id="how-to-register">
          <div className="mv-container mv-reveal">
            <div className="mv-section-head">
              <p className="mv-kicker">Process</p>
              <h2>How to register</h2>
            </div>
            <div className="mv-howto-grid">
              {MARUTHAM_CONFIG.howToRegisterSteps.map((s) => (
                <div key={s.step} className="mv-howto-card">
                  <span className="mv-howto-card__num">0{s.step}</span>
                  <h3>{s.title}</h3>
                  <p>{s.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8. REGISTRATION FORM */}
        <section
          className="mv-section mv-section--ivory"
          id="register"
          ref={registerSectionRef}
        >
          <div className="mv-container">
            <div className="mv-section-head mv-reveal">
              <p className="mv-kicker mv-kicker--light">Online Entry</p>
              <h2>Register for {MARUTHAM_CONFIG.festName}</h2>
              <p className="mv-section-sub">
                Registration fee: {MARUTHAM_CONFIG.currencySymbol}{MARUTHAM_CONFIG.feePerParticipant} per participant. Maximum three events each.
              </p>
            </div>

            <MaruthamRegistrationForm
              events={events}
              preselectedEventId={preselectedEventId}
              onClearPreselect={() => setPreselectedEventId(null)}
              onStepChange={setFormStep}
              onTotalChange={setFormTotal}
              onSuccessState={setFormDone}
            />
          </div>
        </section>

        <div className="mv-divider" aria-hidden="true"><span /></div>

        {/* 9. CONTACTS & VENUE */}
        <section className="mv-section mv-section--ink" id="contact">
          <div className="mv-container mv-reveal">
            <div className="mv-section-head">
              <p className="mv-kicker">Support</p>
              <h2>For any queries</h2>
            </div>

            <div className="mv-contacts-grid">
              <div className="mv-contact-card">
                <h3>Staff Co-ordinators</h3>
                <ul className="mv-contact-list">
                  {MARUTHAM_CONFIG.contacts.staff.map((c) => (
                    <li key={c.tel}>
                      <span>{c.name}</span>
                      <a href={`tel:${c.tel}`} className="mv-tel-link">
                        <Phone size={15} aria-hidden="true" />
                        {c.phone}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mv-contact-card">
                <h3>Student Co-ordinators</h3>
                <ul className="mv-contact-list">
                  {MARUTHAM_CONFIG.contacts.students.map((c) => (
                    <li key={c.tel}>
                      <span>{c.name}</span>
                      <a href={`tel:${c.tel}`} className="mv-tel-link">
                        <Phone size={15} aria-hidden="true" />
                        {c.phone}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mv-venue-box">
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <MapPin size={20} color="#C9A24B" aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
                <div>
                  <strong>Venue:</strong> {MARUTHAM_CONFIG.placeholders.fullVenueAddress}
                </div>
              </div>
              {MARUTHAM_CONFIG.placeholders.mapLink ? (
                <a
                  href={MARUTHAM_CONFIG.placeholders.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mv-btn mv-btn--outline-gold"
                >
                  Open Campus Location Map
                </a>
              ) : (
                <div className="mv-map-placeholder">
                  {MARUTHAM_CONFIG.placeholders.mapLinkLabel}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* 10. FOOTER */}
      <footer className="mv-footer">
        <div className="mv-container">
          <img src={svascLogo} alt="Shree Venkateshwara Arts and Science College emblem" />
          <p>{MARUTHAM_CONFIG.collegeName}</p>
          <p>{MARUTHAM_CONFIG.affiliationLine}</p>
          <p className="mv-footer__tagline">
            {MARUTHAM_CONFIG.festName}. {MARUTHAM_CONFIG.tagline}
          </p>
        </div>
      </footer>

      {/* FLOATING REGISTER NOW PILL */}
      {!registerInView && !formDone && (
        <button
          type="button"
          className="mv-floating-pill"
          onClick={() => scrollToSection('register')}
        >
          {formStep > 1 ? `Pay ${MARUTHAM_CONFIG.currencySymbol} ${formTotal}` : 'Register Now'}
        </button>
      )}

      {/* EVENT DETAIL SHEET / MODAL */}
      <EventDetailModal
        event={selectedDetailEvent}
        imageFailed={selectedDetailEvent ? Boolean(failedImages[selectedDetailEvent.id]) : false}
        onClose={() => setSelectedDetailEvent(null)}
        onRegister={handleRegisterForEvent}
      />
    </div>
  );
};

export default Marutham;
