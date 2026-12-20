import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  IndianRupee,
  Trophy,
  Clock,
  Users,
  Phone,
  MapPin,
  Award,
  ArrowRight,
  Search,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';
import defaultEvents from '../data/maruthamEvents.json';
import {
  getMaruthamEvents,
  getMaruthamCelebrity,
  lookupMaruthamRegistration,
} from '../services/maruthamService';
import MysteryCelebrityReveal from '../components/Marutham/MysteryCelebrityReveal';
import EventDetailModal from '../components/Marutham/EventDetailModal';
import MaruthamEventsShowcase from '../components/Marutham/MaruthamEventsShowcase';
import MaruthamTestimonials from '../components/Marutham/MaruthamTestimonials';
import MaruthamFooter from '../components/Marutham/MaruthamFooter';
import './Marutham.css';

const Marutham = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState(defaultEvents);
  const [celebrity, setCelebrity] = useState(MARUTHAM_CONFIG.defaultCelebrityReveal);
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedDetailEvent, setSelectedDetailEvent] = useState(null);
  const [failedImages, setFailedImages] = useState({});

  // Student Registration Status Lookup
  const [lookupId, setLookupId] = useState('');
  const [lookupContact, setLookupContact] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupErr, setLookupErr] = useState('');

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
    }, 550);
    return () => {
      obs.disconnect();
      clearTimeout(timer);
    };
  }, [activeCategory, events.length]);

  const filteredEvents = useMemo(() => {
    if (activeCategory === 'All') return events;
    return events.filter((e) => e.category === activeCategory);
  }, [events, activeCategory]);

  const scrollToSection = useCallback((id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleRegisterForEvent = useCallback(
    (eventId) => {
      navigate(`/marutham/register?event=${encodeURIComponent(eventId)}`);
    },
    [navigate]
  );

  const handleImgError = (eventId) => {
    setFailedImages((prev) => (prev[eventId] ? prev : { ...prev, [eventId]: true }));
  };

  const handleLookupSubmit = async (e) => {
    e.preventDefault();
    setLookupErr('');
    const refId = lookupId.trim().toUpperCase();
    const contact = lookupContact.trim();
    if (!refId || !contact) {
      setLookupErr('Enter both your Registration/Event ID and registered mobile or email.');
      return;
    }
    try {
      setLookupBusy(true);
      await lookupMaruthamRegistration(refId, contact);
      try {
        sessionStorage.setItem(`mv_contact_${refId}`, contact);
      } catch {}
      navigate(`/marutham/receipt/${encodeURIComponent(refId)}`);
    } catch (err) {
      setLookupErr(err?.message || 'Could not verify registration details.');
    } finally {
      setLookupBusy(false);
    }
  };

  const factIcons = [Calendar, IndianRupee, Trophy, Clock];

  return (
    <div className="mv-page mv-page--landing">
      {/* 1. HERO (SVASC Navy + Gold Identity) */}
      <section className="mv-hero">
        <div className="mv-container mv-hero__grid">
          <div>
            <span className="mv-hero__badge">
              <Sparkles size={14} aria-hidden="true" />
              {MARUTHAM_CONFIG.label}
            </span>
            <h1 className="mv-hero__title">
              MARUTHAM – <span>VIBRANCE 27</span>
            </h1>
            <p className="mv-hero__tagline">{MARUTHAM_CONFIG.tagline}</p>
            <p className="mv-hero__organiser">{MARUTHAM_CONFIG.organiserLine}</p>

            <div className="mv-hero__meta">
              <span className="mv-hero__meta-item">
                <Calendar size={17} aria-hidden="true" />
                {MARUTHAM_CONFIG.dateDisplay}
              </span>
              <span className="mv-hero__meta-item">
                <Clock size={17} aria-hidden="true" />
                Reporting: {MARUTHAM_CONFIG.reportingTime}
              </span>
              <span className="mv-hero__meta-item">
                <MapPin size={17} aria-hidden="true" />
                Othakuthirai, Gobi
              </span>
            </div>

            <div className="mv-hero__actions">
              <Link to="/marutham/register" className="mv-btn mv-btn--primary">
                Register Now <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="mv-btn mv-btn--outline-light"
                onClick={() => scrollToSection('events')}
              >
                Explore Events
              </button>
              <button
                type="button"
                className="mv-btn mv-btn--outline-light"
                onClick={() => scrollToSection('check-status')}
              >
                Check Status
              </button>
            </div>
          </div>

          <div className="mv-hero__poster-card">
            <img
              src={MARUTHAM_CONFIG.posterImage}
              alt={`${MARUTHAM_CONFIG.festName} official poster`}
              loading="eager"
            />
          </div>
        </div>
      </section>

      {/* 2. QUICK FACTS */}
      <section className="mv-facts" aria-label="Festival quick facts">
        <div className="mv-container">
          <div className="mv-facts__grid">
            {MARUTHAM_CONFIG.quickFacts.map((fact, idx) => {
              const Icon = factIcons[idx] || Calendar;
              return (
                <div key={fact.label} className="mv-fact-card">
                  <div className="mv-fact-card__icon" aria-hidden="true">
                    <Icon size={20} />
                  </div>
                  <span className="mv-fact-card__val">{fact.value}</span>
                  <span className="mv-fact-card__label">{fact.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Anchor navigation bar */}
      <nav className="mv-subnav" aria-label="Marutham page sections">
        <div className="mv-container mv-subnav__inner">
          <a href="#about" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('about'); }}>About</a>
          <a href="#events" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('events'); }}>Events ({events.length})</a>
          <a href="#celebrity-reveal" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('celebrity-reveal'); }}>Celebrity Reveal</a>
          <a href="#rules" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('rules'); }}>Rules</a>
          <a href="#how-to-register" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('how-to-register'); }}>How to Register</a>
          <a href="#check-status" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('check-status'); }}>Check Status</a>
          <a href="#contact" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('contact'); }}>Contact</a>
        </div>
      </nav>

      {/* 3. ABOUT */}
      <section className="mv-section" id="about">
        <div className="mv-container mv-reveal">
          <div className="mv-section-head">
            <span className="mv-kicker">{MARUTHAM_CONFIG.festShort}</span>
            <h2>{MARUTHAM_CONFIG.aboutHeading}</h2>
            <div className="mv-accent-bar" aria-hidden="true" />
          </div>

          <div className="mv-about-card">
            <p className="mv-about__text">{MARUTHAM_CONFIG.aboutParagraph}</p>

            <div className="mv-about__placeholders">
              <div className="mv-placeholder-chip">
                <strong>Registration Deadline</strong>
                {MARUTHAM_CONFIG.placeholders.registrationDeadline}
              </div>
              <div className="mv-placeholder-chip">
                <strong>Prize Amounts</strong>
                {MARUTHAM_CONFIG.placeholders.prizeAmounts}
              </div>
              <div className="mv-placeholder-chip">
                <strong>Official Brochure</strong>
                {MARUTHAM_CONFIG.placeholders.brochureLabel}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. OUR EVENTS SHOWCASE (Reference: Trending Course's layout adapted to SVASC) */}
      <MaruthamEventsShowcase
        events={events}
        failedImages={failedImages}
        onImgError={handleImgError}
        onViewRules={(ev) => setSelectedDetailEvent(ev)}
        onRegister={handleRegisterForEvent}
      />

      {/* 4B. FULL FILTERABLE COMPETITIONS GRID */}
      <section className="mv-section mv-section--surface" id="events">
        <div className="mv-container">
          <div className="mv-section-head mv-reveal">
            <span className="mv-kicker">Competitions</span>
            <h2>Explore the Events</h2>
            <p>{events.length} competitions across 5 categories. Choose up to three per participant.</p>
            <div className="mv-accent-bar" aria-hidden="true" />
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
                    <p className="mv-event-card__theme">{ev.theme}</p>
                    <div className="mv-event-card__meta">
                      <span>
                        <Users size={14} aria-hidden="true" /> {ev.teamSizeLabel}
                      </span>
                      <span>
                        <Clock size={14} aria-hidden="true" /> {ev.duration}
                      </span>
                    </div>

                    <div className="mv-event-card__actions">
                      <button
                        type="button"
                        className="mv-btn mv-btn--outline-navy"
                        onClick={() => setSelectedDetailEvent(ev)}
                      >
                        View Rules
                      </button>
                      <button
                        type="button"
                        className="mv-btn mv-btn--navy"
                        onClick={() => handleRegisterForEvent(ev.id)}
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
      </section>

      {/* 5. MYSTERY CELEBRITY REVEAL */}
      <MysteryCelebrityReveal data={celebrity} />

      {/* 6. GENERAL RULES */}
      <section className="mv-section" id="rules">
        <div className="mv-container mv-reveal">
          <div className="mv-section-head">
            <span className="mv-kicker">Guidelines</span>
            <h2>General Rules</h2>
            <div className="mv-accent-bar" aria-hidden="true" />
          </div>

          <div className="mv-rules-grid">
            {MARUTHAM_CONFIG.generalRules.map((rule, idx) => (
              <div key={idx} className="mv-rule-item">
                <span className="mv-rule-num">{idx + 1}</span>
                <p>{rule}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. HOW TO REGISTER */}
      <section className="mv-section mv-section--surface" id="how-to-register">
        <div className="mv-container mv-reveal">
          <div className="mv-section-head">
            <span className="mv-kicker">Process</span>
            <h2>How to Register</h2>
            <div className="mv-accent-bar" aria-hidden="true" />
          </div>

          <div className="mv-steps-grid">
            {MARUTHAM_CONFIG.howToRegisterSteps.map((s) => (
              <div key={s.step} className="mv-step-card">
                <span className="mv-step-card__num">{s.step}</span>
                <h3>{s.title}</h3>
                <p>{s.detail}</p>
              </div>
            ))}
          </div>

          <div className="mv-cta-banner">
            <div>
              <h3>Ready to take the stage at Marutham – Vibrance 27?</h3>
              <p>Complete your team registration on the dedicated portal and reserve your slot.</p>
            </div>
            <Link to="/marutham/register" className="mv-btn mv-btn--primary">
              Go to Registration Page <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 8. CHECK REGISTRATION STATUS (Owner-Verified Access) */}
      <section className="mv-section" id="check-status">
        <div className="mv-container mv-reveal">
          <div className="mv-section-head">
            <span className="mv-kicker">Already Registered?</span>
            <h2>Check Registration Status</h2>
            <p>
              Enter your Registration ID (e.g. MV27-0001) or permanent Event ID (e.g. MAR-2026-000001) along with your registered mobile number or email.
            </p>
            <div className="mv-accent-bar" aria-hidden="true" />
          </div>

          <div className="mv-lookup-card">
            {lookupErr && (
              <div className="mv-inline-alert" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{lookupErr}</span>
              </div>
            )}
            <form className="mv-lookup-form" onSubmit={handleLookupSubmit}>
              <div className="mv-field">
                <label htmlFor="mv-lookup-id">Registration ID / Event ID</label>
                <input
                  id="mv-lookup-id"
                  type="text"
                  placeholder="MV27-0001 or MAR-2026-000001"
                  value={lookupId}
                  onChange={(e) => setLookupId(e.target.value)}
                />
              </div>
              <div className="mv-field">
                <label htmlFor="mv-lookup-contact">Registered Mobile or Email</label>
                <input
                  id="mv-lookup-contact"
                  type="text"
                  placeholder="10-digit mobile or email"
                  value={lookupContact}
                  onChange={(e) => setLookupContact(e.target.value)}
                />
              </div>
              <button type="submit" className="mv-btn mv-btn--navy" disabled={lookupBusy}>
                <Search size={16} aria-hidden="true" />
                {lookupBusy ? 'Checking...' : 'View Record'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 9. CONTACTS & VENUE */}
      <section className="mv-section mv-section--surface" id="contact">
        <div className="mv-container mv-reveal">
          <div className="mv-section-head">
            <span className="mv-kicker">Reach Us</span>
            <h2>Coordinators &amp; Venue</h2>
            <div className="mv-accent-bar" aria-hidden="true" />
          </div>

          <div className="mv-contacts-grid">
            <div className="mv-contact-card">
              <h3><Phone size={18} aria-hidden="true" /> Staff Coordinators</h3>
              <div className="mv-contact-list">
                {MARUTHAM_CONFIG.contacts.staff.map((c) => (
                  <div key={c.tel} className="mv-contact-row">
                    <span>{c.name}</span>
                    <a href={`tel:${c.tel}`}>{c.phone}</a>
                  </div>
                ))}
              </div>
            </div>

            <div className="mv-contact-card">
              <h3><Users size={18} aria-hidden="true" /> Student Coordinators</h3>
              <div className="mv-contact-list">
                {MARUTHAM_CONFIG.contacts.students.map((c) => (
                  <div key={c.tel} className="mv-contact-row">
                    <span>{c.name}</span>
                    <a href={`tel:${c.tel}`}>{c.phone}</a>
                  </div>
                ))}
              </div>
            </div>

            <div className="mv-contact-card">
              <h3><MapPin size={18} aria-hidden="true" /> Venue</h3>
              <p style={{ margin: '0 0 12px', fontSize: 14.5, color: '#374151' }}>
                {MARUTHAM_CONFIG.placeholders.fullVenueAddress}
              </p>
              <span className="mv-placeholder-chip" style={{ display: 'block' }}>
                <strong>Map Location</strong>
                {MARUTHAM_CONFIG.placeholders.mapLinkLabel}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 9B. WHAT OUR STUDENTS SAY (Reference: Cloud + Scattered Dots Testimonial) */}
      <MaruthamTestimonials />

      {/* 10. MARUTHAM-ONLY FLOATING COUNTDOWN FOOTER */}
      <MaruthamFooter />

      {/* PERSISTENT ANIMATED STICKY REGISTER NOW BUTTON */}
      <Link
        to="/marutham/register"
        className="mv-sticky-cta"
        aria-label="Register Now for Marutham – Vibrance 27"
      >
        <Sparkles size={17} aria-hidden="true" />
        REGISTER NOW
        <ArrowRight size={17} aria-hidden="true" />
      </Link>

      {/* Event Rules Modal / Bottom Sheet */}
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
