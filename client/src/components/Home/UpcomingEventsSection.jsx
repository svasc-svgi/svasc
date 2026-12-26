import React, { useEffect, useState } from 'react';
import { getEventsGrid } from '../../services/eventService';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import EventFeatureSlider from '../Events/EventFeatureSlider';
import styles from './UpcomingEventsSection.module.css';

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
          setEvents([]);
        } else {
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

        <EventFeatureSlider events={events} />
      </div>
    </section>
  );
};

export default UpcomingEventsSection;
