import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, ArrowRight, Sparkles } from 'lucide-react';
import { getEventsGrid } from '../../services/eventService';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import styles from './MaruthamEventsSection.module.css';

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

const DEFAULT_MARUTHAM_EVENT = {
  _id: 'canonical-marutham-default',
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

const MaruthamEventsSection = () => {
  const [events, setEvents] = useState([DEFAULT_MARUTHAM_EVENT]);

  useEffect(() => {
    let active = true;
    const loadMaruthamEvents = async () => {
      try {
        const res = await getEventsGrid({ section: 'marutham' });
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        const maruthamExistsInDb = res?.meta?.maruthamExistsInDb;

        if (!active) return;

        if (list.length > 0) {
          setEvents(list);
        } else if (maruthamExistsInDb === true) {
          // Admin explicitly created a MARUTHAM record and unpublished it
          setEvents([]);
        } else {
          // Brand-new unseeded DB: keep verified default visible
          setEvents([DEFAULT_MARUTHAM_EVENT]);
        }
      } catch {
        // Offline / unreachable backend: keep verified default visible
        if (active) setEvents([DEFAULT_MARUTHAM_EVENT]);
      }
    };

    loadMaruthamEvents();
    return () => {
      active = false;
    };
  }, []);

  if (!events.length) return null;

  return (
    <section id="marutham-events" className={styles.section} aria-labelledby="marutham-events-heading">
      <div className={styles.container}>
        <div className={styles.header}>
          <span className={styles.eyebrow}>
            <Sparkles size={14} /> Flagship Inter-Collegiate Fest
          </span>
          <h2 id="marutham-events-heading" className={styles.heading}>
            MARUTHAM Events
          </h2>
        </div>

        {events.map((ev) => {
          const posterSrc = resolvePosterUrl(ev.image);
          const exploreLink = ev.exploreUrl || '/marutham';
          const registerLink = ev.registrationUrl || '/marutham/register';

          return (
            <article key={ev._id || ev.slug || ev.title} className={styles.card}>
              <div className={styles.posterWrap}>
                <img
                  src={posterSrc}
                  alt={ev.title || 'MARUTHAM – National Level Inter-College Meet Poster'}
                  className={styles.posterImg}
                  loading="eager"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = MARUTHAM_CONFIG.posterImage;
                  }}
                />
              </div>

              <div className={styles.content}>
                <div className={styles.statusRow}>
                  {ev.status ? <span className={styles.statusBadge}>{ev.status}</span> : null}
                  {ev.subtitle ? <span className={styles.subtitleBadge}>{ev.subtitle}</span> : null}
                </div>

                <h3 className={styles.cardTitle}>{ev.title}</h3>

                {ev.description ? <p className={styles.description}>{ev.description}</p> : null}

                {(ev.date || ev.venue) && (
                  <div className={styles.metaList}>
                    {ev.date ? (
                      <div className={styles.metaItem}>
                        <Calendar size={18} className={styles.metaIcon} />
                        <span>
                          <strong>Event Date:</strong> {ev.date}
                        </span>
                      </div>
                    ) : null}
                    {ev.venue ? (
                      <div className={styles.metaItem}>
                        <MapPin size={18} className={styles.metaIcon} />
                        <span>
                          <strong>Venue:</strong> {ev.venue}
                        </span>
                      </div>
                    ) : null}
                  </div>
                )}

                <div className={styles.actions}>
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

export default MaruthamEventsSection;
