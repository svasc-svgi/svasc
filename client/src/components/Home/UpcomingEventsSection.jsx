import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, ArrowRight, Sparkles } from 'lucide-react';
import { getEventsGrid } from '../../services/eventService';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import styles from './UpcomingEventsSection.module.css';

const BASE_URL = (import.meta.env.VITE_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

const resolvePosterUrl = (imgSrc) => {
  if (!imgSrc || typeof imgSrc !== 'string') return MARUTHAM_CONFIG.posterImage;
  const trimmed = imgSrc.trim();
  if (!trimmed) return MARUTHAM_CONFIG.posterImage;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) return trimmed;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
    return `${BASE_URL}/${trimmed.replace(/^\/+/, '')}`;
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

const DEFAULT_UPCOMING_EVENT = {
  _id: 'canonical-marutham-upcoming',
  title: 'MARUTHAM – National Level Inter-College Meet',
  subtitle: 'Vibrance 27',
  date: MARUTHAM_CONFIG.dateDisplay,
  venue: MARUTHAM_CONFIG.organiserLine,
  description: MARUTHAM_CONFIG.aboutParagraph,
  image: MARUTHAM_CONFIG.posterImage,
  status: 'Upcoming',
  exploreUrl: '/marutham',
  registrationUrl: '/marutham/register',
};

const ActionButton = ({ to, className, children }) => {
  if (!to) return null;
  if (/^https?:\/\//i.test(to)) {
    return (
      <a href={to} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  );
};

const UpcomingEventsSection = () => {
  const [events, setEvents] = useState([DEFAULT_UPCOMING_EVENT]);

  useEffect(() => {
    let active = true;
    const loadUpcoming = async () => {
      try {
        const res = await getEventsGrid({ featuredOnHome: 'true', isUpcoming: 'true' });
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        const maruthamExistsInDb = res?.meta?.maruthamExistsInDb;

        if (!active) return;

        if (list.length > 0) {
          setEvents(list);
        } else if (maruthamExistsInDb === true) {
          // Admin explicitly controls featured events and has none published for Home
          setEvents([]);
        } else {
          // Fresh unseeded DB: display canonical verified MARUTHAM poster
          setEvents([DEFAULT_UPCOMING_EVENT]);
        }
      } catch {
        if (active) setEvents([DEFAULT_UPCOMING_EVENT]);
      }
    };

    loadUpcoming();
    return () => {
      active = false;
    };
  }, []);

  if (!events.length) return null;

  return (
    <section id="upcoming-events" className={styles.section} aria-labelledby="home-upcoming-events-title">
      <div className={styles.container}>
        <div className={styles.header}>
          <h2 id="home-upcoming-events-title" className={styles.title}>
            UPCOMING EVENTS
          </h2>
          <p className={styles.subtitle}>
            Discover flagship campus celebrations, inter-collegiate meets and upcoming opportunities at SVASC.
          </p>
        </div>

        {events.map((ev) => {
          const posterSrc = resolvePosterUrl(ev.image);
          const exploreLink = ev.exploreUrl || '/marutham';
          const registerLink = ev.registrationUrl || '/marutham/register';

          return (
            <article key={ev._id || ev.slug || ev.title} className={styles.featuredCard}>
              <div className={styles.posterBox}>
                <img
                  src={posterSrc}
                  alt={ev.title || 'MARUTHAM – National Level Inter-College Meet Poster'}
                  className={styles.posterImg}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = MARUTHAM_CONFIG.posterImage;
                  }}
                />
              </div>

              <div className={styles.details}>
                <div className={styles.badges}>
                  {ev.status ? (
                    <span className={styles.statusBadge}>
                      <Sparkles size={13} /> {ev.status}
                    </span>
                  ) : null}
                  {ev.date ? (
                    <span className={styles.datePill}>
                      <Calendar size={14} /> {ev.date}
                    </span>
                  ) : null}
                </div>

                <h3 className={styles.eventTitle}>{ev.title}</h3>

                {ev.description ? <p className={styles.eventDesc}>{ev.description}</p> : null}

                {ev.venue ? (
                  <div className={styles.venueRow}>
                    <MapPin size={16} className={styles.venueIcon} />
                    <span>{ev.venue}</span>
                  </div>
                ) : null}

                <div className={styles.ctaRow}>
                  <ActionButton to={exploreLink} className={styles.btnSecondary}>
                    Explore Event <ArrowRight size={16} />
                  </ActionButton>
                  <ActionButton to={registerLink} className={styles.btnPrimary}>
                    Register Now <ArrowRight size={16} />
                  </ActionButton>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default UpcomingEventsSection;
