import React, { useEffect, useState } from 'react';
import { getEventsGrid } from '../../services/eventService';
import EventFeatureSlider from '../Events/EventFeatureSlider';
import styles from './UpcomingEventsSection.module.css';

const UpcomingEventsSection = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let active = true;
    const loadUpcoming = async () => {
      try {
        setLoading(true);
        setHasError(false);
        const res = await getEventsGrid({ featuredOnHome: 'true', isUpcoming: 'true' });
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        if (!active) return;

        // Render strictly published backend records (never hardcode fake sample events)
        const published = list.filter(
          (ev) =>
            ev &&
            ev.isPublished !== false &&
            ev.publicationStatus !== 'draft' &&
            ev.publicationStatus !== 'unpublished'
        );
        setEvents(published);
      } catch {
        if (active) {
          setHasError(true);
          setEvents([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadUpcoming();
    return () => {
      active = false;
    };
  }, []);

  if (!loading && (hasError || !events.length)) return null;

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

        {loading ? (
          <div
            aria-busy="true"
            style={{
              maxWidth: '840px',
              minHeight: '360px',
              margin: '0 auto',
              borderRadius: '25px',
              background: 'linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)',
              backgroundSize: '200% 100%',
              opacity: 0.7,
            }}
          />
        ) : (
          <EventFeatureSlider events={events} />
        )}
      </div>
    </section>
  );
};

export default UpcomingEventsSection;
