import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { getEventsGrid } from '../../services/eventService';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import EventFeatureSlider from './EventFeatureSlider';
import styles from './MaruthamEventsSection.module.css';

const DEFAULT_MARUTHAM_EVENT = {
  _id: 'canonical-marutham-default',
  title: 'MARUTHAM – Vibrance 2K27',
  subtitle: 'National Level Intercollegiate Meet',
  date: MARUTHAM_CONFIG.dateDisplay,
  time: MARUTHAM_CONFIG.reportingTime,
  venue: 'Othakuthirai, Gobi – 638455',
  shortDescription: '',
  description: '',
  image: '/marutham/marutham-vibrance-2k27-banner-poster.jpg',
  status: 'Upcoming',
  exploreUrl: '/marutham',
  registrationUrl: '/marutham/register',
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
          setEvents([]);
        } else {
          setEvents([DEFAULT_MARUTHAM_EVENT]);
        }
      } catch {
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

        <EventFeatureSlider events={events} eager />
      </div>
    </section>
  );
};

export default MaruthamEventsSection;
