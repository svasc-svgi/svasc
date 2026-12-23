import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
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
  FileText,
  ArrowUpRight,
} from 'lucide-react';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';
import defaultEvents from '../data/maruthamEvents.json';
import {
  getMaruthamEvents,
  getMaruthamCelebrity,
  lookupMaruthamRegistration,
} from '../services/maruthamService';
import MysteryCelebrityReveal from '../components/Marutham/MysteryCelebrityReveal';
import MaruthamIntelligentFarming from '../components/Marutham/MaruthamIntelligentFarming';
import EventDetailModal from '../components/Marutham/EventDetailModal';
import MaruthamTestimonials from '../components/Marutham/MaruthamTestimonials';
import MaruthamFooter from '../components/Marutham/MaruthamFooter';
import danceImg from '../assets/dance.jpg';
import sportsImg from '../assets/sports1.jpg';
import drawingImg from '../assets/drawing.jpg';
import './Marutham.css';

gsap.registerPlugin(ScrollTrigger);

const HERO_CARDS = [
  {
    src: '/marutham/events/group-dance.jpg',
    alt: 'Group Dance competition at Marutham',
    rot: -7,
    depth: 12,
    pos: 'pc-0',
  },
  {
    src: sportsImg,
    alt: 'SVASC indoor sports competition',
    rot: 3,
    depth: 14,
    pos: 'pc-1',
  },
  {
    src: danceImg,
    alt: 'Cultural dance stage performance at SVASC',
    rot: -3,
    depth: 10,
    pos: 'pc-2',
  },
  {
    src: MARUTHAM_CONFIG.posterImage,
    alt: 'Marutham – Vibrance 27 official event poster',
    rot: 2,
    depth: 6,
    pos: 'pc-3',
    isPoster: true,
  },
  {
    src: '/marutham/events/fashion-show.jpg',
    alt: 'Fashion Show competition at Marutham',
    rot: -2,
    depth: 9,
    pos: 'pc-4',
  },
  {
    src: drawingImg,
    alt: 'Arts and craft student activity at SVASC',
    rot: 4,
    depth: 13,
    pos: 'pc-5',
  },
  {
    src: '/marutham/events/singing.jpg',
    alt: 'Singing competition at Marutham',
    rot: -5,
    depth: 11,
    pos: 'pc-6',
  },
];

const HERO_SCROLL_MOVES = [
  { x: -180, y: -50, rot: -22 },
  { x: -130, y: -25, rot: -16 },
  { x: -75, y: 24, rot: -8 },
  { x: 0, y: 45, rot: 0 },
  { x: 75, y: 24, rot: 8 },
  { x: 130, y: -25, rot: 16 },
  { x: 180, y: -50, rot: 22 },
];

const Marutham = () => {
  const navigate = useNavigate();
  const pageRef = useRef(null);
  const heroRef = useRef(null);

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

  // General scroll reveal observer for remaining fest sections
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

  // GSAP Hero Intro, Floating Cards, Mouse Parallax, 3D Hover Tilt, Scroll Scrub & Black CTA Reveal
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    const cleanups = [];
    let rafId = null;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray('.mv-sh-card');

      cards.forEach((card) => {
        const rot = parseFloat(card.dataset.rot) || 0;
        gsap.set(card, { rotation: rot + 18, y: -120, opacity: 0, scale: 0.8 });
      });

      gsap.set('.mv-sh-topleft .mv-sh-word > span', { y: '105%' });
      gsap.set('.mv-sh-topright > div', { opacity: 0, x: 24 });
      gsap.set('.mv-sh-listen', { y: 48, opacity: 0 });
      gsap.set('.mv-sh-bottom', { opacity: 0, y: 18 });

      const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
      intro
        .to('.mv-sh-topleft .mv-sh-word > span', { y: '0%', duration: 0.75, stagger: 0.08 }, 0.05)
        .to('.mv-sh-topright > div', { opacity: 1, x: 0, duration: 0.6, stagger: 0.06 }, 0.18)
        .to(
          cards,
          {
            y: 0,
            opacity: 1,
            scale: 1,
            rotation: (_, el) => parseFloat(el.dataset.rot) || 0,
            duration: 0.9,
            stagger: { each: 0.06, from: 'center' },
            ease: 'back.out(1.35)',
          },
          0.22
        )
        .to('.mv-sh-listen', { y: 0, opacity: 1, duration: 0.75, ease: 'back.out(1.3)' }, 0.48)
        .to('.mv-sh-bottom', { opacity: 1, y: 0, duration: 0.65 }, 0.65);

      // Gentle continuous float on cards
      cards.forEach((card, i) => {
        const rot = parseFloat(card.dataset.rot) || 0;
        gsap.to(card, {
          y: `+=${5 + (i % 3) * 3}`,
          rotation: rot + (i % 2 === 0 ? 1.1 : -1.1),
          duration: 3.1 + (i % 3) * 0.55,
          delay: 1.1 + i * 0.1,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
        });
      });

      // Mouse parallax inside Hero
      const heroEl = heroRef.current;
      let mx = 0;
      let my = 0;
      let tx = 0;
      let ty = 0;

      if (heroEl) {
        const onMove = (e) => {
          const r = heroEl.getBoundingClientRect();
          mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
          my = ((e.clientY - r.top) / r.height - 0.5) * 2;
        };
        const onLeave = () => {
          mx = 0;
          my = 0;
        };
        heroEl.addEventListener('mousemove', onMove);
        heroEl.addEventListener('mouseleave', onLeave);
        cleanups.push(() => {
          heroEl.removeEventListener('mousemove', onMove);
          heroEl.removeEventListener('mouseleave', onLeave);
        });

        const loop = () => {
          tx += (mx - tx) * 0.05;
          ty += (my - ty) * 0.05;
          cards.forEach((card) => {
            const d = parseFloat(card.dataset.depth) || 8;
            card.style.translate = `${tx * d}px ${ty * d * 0.6}px`;
          });
          rafId = requestAnimationFrame(loop);
        };
        rafId = requestAnimationFrame(loop);
      }

      // 3D tilt hover per card
      cards.forEach((card) => {
        const restRot = parseFloat(card.dataset.rot) || 0;
        const onCardMove = (e) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          gsap.to(card, {
            rotateX: -py * 12,
            rotateY: px * 12,
            rotation: restRot * 0.25,
            scale: 1.08,
            zIndex: 20,
            duration: 0.35,
            ease: 'power2.out',
            transformPerspective: 700,
            overwrite: 'auto',
          });
        };
        const onCardLeave = () => {
          gsap.to(card, {
            rotateX: 0,
            rotateY: 0,
            rotation: restRot,
            scale: 1,
            zIndex: '',
            duration: 0.7,
            ease: 'elastic.out(1, 0.6)',
            overwrite: 'auto',
          });
        };
        card.addEventListener('mousemove', onCardMove);
        card.addEventListener('mouseleave', onCardLeave);
        cleanups.push(() => {
          card.removeEventListener('mousemove', onCardMove);
          card.removeEventListener('mouseleave', onCardLeave);
        });
      });

      // Scroll-scrub parallax on Hero
      if (heroEl) {
        ScrollTrigger.create({
          trigger: heroEl,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.8,
          onUpdate: (self) => {
            const p = self.progress;
            cards.forEach((card, i) => {
              const m = HERO_SCROLL_MOVES[i] || { x: 0, y: 0, rot: 0 };
              const rest = parseFloat(card.dataset.rot) || 0;
              gsap.set(card, {
                x: m.x * p,
                y: m.y * p,
                rotation: rest + m.rot * p,
              });
            });
            gsap.set('.mv-sh-listen', {
              y: -24 * p,
              opacity: Math.max(0.45, 1 - p * 0.45),
            });
          },
        });
      }

      // Black CTA Box reveal
      gsap.fromTo(
        '.mv-sh-cta__box',
        { opacity: 0.85, y: 36, scale: 0.98 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.mv-sh-cta',
            start: 'top 85%',
            once: true,
          },
        }
      );
    }, pageRef);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, []);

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
    <div ref={pageRef} className="mv-page mv-page--landing">
      {/* 1. UPDATED HERO SECTION (Reference floating-card GSAP layout with Marutham content) */}
      <section ref={heroRef} className="mv-sh-hero" aria-label="Marutham Hero">
        <div className="mv-sh-toprow">
          <div className="mv-sh-topleft">
            <span className="mv-hero__badge mv-sh-badge">
              <Sparkles size={14} aria-hidden="true" />
              {MARUTHAM_CONFIG.label}
            </span>
            <p className="mv-sh-kicker-title">
              <span className="mv-sh-word">
                <span>ONE STAGE. ENDLESS TALENTS.</span>
              </span>
              <span className="mv-sh-word">
                <span>UNLIMITED VIBRANCE!</span>
              </span>
            </p>
          </div>

          <div className="mv-sh-topright" aria-label="Fest highlights">
            <div>{MARUTHAM_CONFIG.dateDisplay}</div>
            <div>REPORTING · {MARUTHAM_CONFIG.reportingTime}</div>
            <div>{events.length} COMPETITIONS</div>
            <div>OTHAKUTHIRAI · GOBI</div>
          </div>
        </div>

        {/* Overlapping 7-card stage */}
        <div className="mv-sh-stage">
          <div className="mv-sh-cards">
            {HERO_CARDS.map((card) => (
              <div
                key={card.pos}
                className={`mv-sh-card ${card.pos}`}
                data-rot={card.rot}
                data-depth={card.depth}
              >
                <img
                  src={card.src}
                  alt={card.alt}
                  className={card.isPoster ? 'is-poster' : ''}
                  loading="eager"
                />
              </div>
            ))}
          </div>

          <div className="mv-sh-listenwrap">
            <h1 className="mv-sh-listen">
              MARUTHAM – <span>VIBRANCE 27</span>
            </h1>
          </div>
        </div>

        {/* Bottom Description & Existing Actions */}
        <div className="mv-sh-bottom">
          <div className="mv-sh-desc">
            <strong>{MARUTHAM_CONFIG.tagline}</strong>
            <p>{MARUTHAM_CONFIG.organiserLine}</p>
          </div>

          <div className="mv-sh-hero-actions">
            <Link to="/marutham/register" className="mv-btn mv-btn--primary">
              Register Now <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="mv-btn mv-btn--navy"
              onClick={() => scrollToSection('events')}
            >
              Explore Events
            </button>
            <button
              type="button"
              className="mv-btn mv-btn--outline-navy"
              onClick={() => scrollToSection('check-status')}
            >
              Check Status
            </button>
          </div>
        </div>
      </section>

      {/* 2. QUICK FACTS */}
      <section className="mv-facts mv-facts--flat" aria-label="Festival quick facts">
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
          <a href="#intelligent-farming" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('intelligent-farming'); }}>Intelligent Farming</a>
          <a href="#events" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('events'); }}>Events ({events.length})</a>
          <a href="#marutham-cta" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('marutham-cta'); }}>Register</a>
          <a href="#celebrity-reveal" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('celebrity-reveal'); }}>Celebrity Reveal</a>
          <a href="#rules" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('rules'); }}>Rules</a>
          <a href="#check-status" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('check-status'); }}>Check Status</a>
          <a href="#contact" className="mv-subnav__link" onClick={(e) => { e.preventDefault(); scrollToSection('contact'); }}>Contact</a>
        </div>
      </nav>

      {/* 3. ABOUT (Preserved overlapping 3x3 grid with #F1C50E border & side bands) */}
      <section className="mv-section mv-about-section" id="about">
        <div className="mv-about-hero mv-reveal">
          <div className="mv-about-hero__left">
            <span className="mv-kicker">{MARUTHAM_CONFIG.festShort}</span>
            <h2 className="mv-about-hero__title">
              About the <span>Fest</span>
            </h2>

            <p className="mv-about-hero__text">{MARUTHAM_CONFIG.aboutParagraph}</p>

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

          <div className="mv-about-hero__right">
            <img
              src={danceImg}
              alt="Students performing on stage at Marutham cultural fest"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </section>

      {/* 3B. MARUTHAM – INTELLIGENT FARMING (Stripe Mask Split Section) */}
      <MaruthamIntelligentFarming />

      {/* 4. EXPLORE THE EVENTS (Reference Episodes Card Grid — View Rules Only, No "Our Events" duplicate) */}
      <section className="mv-sh-episodes" id="events">
        <div className="mv-sh-ephead">
          <div>
            <div className="mv-sh-eyebrow">Featured Competitions · {MARUTHAM_CONFIG.festShort}</div>
            <h2>Explore the Events</h2>
          </div>
          <p>
            {events.length} competitions across 5 categories. Choose up to three per participant.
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

        <div className="mv-sh-epgrid">
          {filteredEvents.map((ev, idx) => {
            const isImgBroken = Boolean(failedImages[ev.id]);
            return (
              <article key={ev.id} className="mv-sh-epcard">
                <div className="mv-sh-epcover">
                  {!isImgBroken ? (
                    <img
                      src={ev.image}
                      alt={`${ev.name} — ${ev.category} competition at Marutham – Vibrance 27`}
                      loading="lazy"
                      decoding="async"
                      onError={() => handleImgError(ev.id)}
                    />
                  ) : (
                    <div className="mv-event-card__fallback" role="img" aria-label={`${ev.name} photo pending`}>
                      <Award size={28} aria-hidden="true" />
                      <span>{ev.name}</span>
                      <small>{ev.category}</small>
                    </div>
                  )}

                  {/* Rules icon button replacing the podcast play button */}
                  <button
                    type="button"
                    className="mv-sh-eprule-fab"
                    aria-label={`View rules for ${ev.name}`}
                    title={`View rules — ${ev.name}`}
                    onClick={() => setSelectedDetailEvent(ev)}
                  >
                    <FileText size={18} aria-hidden="true" />
                  </button>
                </div>

                <div className="mv-sh-epmeta">
                  <span className="mv-sh-epnum">
                    Ev. {String(idx + 1).padStart(2, '0')} · {ev.category}
                  </span>
                  <span className="mv-sh-epdur">{ev.duration}</span>
                </div>

                <h3>{ev.name}</h3>
                <p className="mv-sh-eptheme">{ev.theme}</p>

                <div className="mv-sh-epfoot">
                  <span className="mv-sh-epteam">
                    <Users size={14} aria-hidden="true" />
                    {ev.teamSizeLabel}
                  </span>
                  <button
                    type="button"
                    className="mv-sh-epviewbtn"
                    onClick={() => setSelectedDetailEvent(ev)}
                  >
                    <FileText size={15} aria-hidden="true" />
                    View Rules
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. PREMIUM BLACK CTA SECTION ("Ready to take the stage at Marutham – Vibrance 27?") */}
      <section className="mv-sh-cta" id="marutham-cta">
        <div className="mv-sh-cta__box">
          <h2>
            Ready to take the stage at{' '}
            <em>Marutham – Vibrance 27?</em>
          </h2>
          <p>
            Complete your team registration on the dedicated portal and reserve your slot for{' '}
            {MARUTHAM_CONFIG.dateDisplay}.
          </p>

          <div className="mv-sh-cta__actions">
            <Link to="/marutham/register" className="mv-sh-cta__btn">
              Go to Registration Page
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>

          <div className="mv-sh-cta__pills">
            <span className="mv-sh-cta__lbl">Fest Key Facts</span>
            <span className="mv-sh-cta__pill">{MARUTHAM_CONFIG.dateDisplay}</span>
            <span className="mv-sh-cta__pill">
              Fixed Fee: ₹{MARUTHAM_CONFIG.feePerParticipant}
            </span>
            <span className="mv-sh-cta__pill">
              Max {MARUTHAM_CONFIG.maxEventsPerParticipant} Events per Student
            </span>
            <span className="mv-sh-cta__pill">
              Report by {MARUTHAM_CONFIG.reportingTime}
            </span>
          </div>
        </div>
      </section>

      {/* 6. MYSTERY CELEBRITY REVEAL */}
      <MysteryCelebrityReveal data={celebrity} />

      {/* 7. GENERAL RULES */}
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

      {/* 8. HOW TO REGISTER */}
      <section className="mv-section mv-section--surface" id="how-to-register">
        <div className="mv-container mv-reveal">
          <div className="mv-section-head">
            <span className="mv-kicker">Process</span>
            <h2>How to Register</h2>
            <div className="mv-accent-bar" aria-hidden="true" />
          </div>

          <div className="mv-steps-grid" style={{ marginBottom: 0 }}>
            {MARUTHAM_CONFIG.howToRegisterSteps.map((s) => (
              <div key={s.step} className="mv-step-card">
                <span className="mv-step-card__num">{s.step}</span>
                <h3>{s.title}</h3>
                <p>{s.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. CHECK REGISTRATION STATUS (Owner-Verified Access) */}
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

      {/* 10. CONTACTS & VENUE */}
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

      {/* WHAT OUR STUDENTS SAY */}
      <MaruthamTestimonials />

      {/* MARUTHAM FLOATING COUNTDOWN FOOTER */}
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
