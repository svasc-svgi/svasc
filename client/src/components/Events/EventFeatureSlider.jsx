import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { EffectFade, Autoplay, Pagination } from 'swiper/modules';
import { Calendar, MapPin, ArrowRight, Sparkles } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import 'swiper/css';
import 'swiper/css/effect-fade';
import 'swiper/css/pagination';
import styles from './EventFeatureSlider.module.css';

const BASE_URL = (import.meta.env.VITE_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

export const resolveEventPosterUrl = (imgSrc) => {
  if (!imgSrc || typeof imgSrc !== 'string') return MARUTHAM_CONFIG.posterImage;
  const trimmed = imgSrc.trim();
  if (!trimmed) return MARUTHAM_CONFIG.posterImage;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) return trimmed;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
    return `${BASE_URL}/${trimmed.replace(/^\/+/, '')}`;
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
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

const SlideContent = ({ ev, eager = false }) => {
  const posterSrc = resolveEventPosterUrl(ev.image);
  const exploreLink = ev.exploreUrl || '/marutham';
  const registerLink = ev.registrationUrl || '/marutham/register';

  return (
    <>
      <div className={styles.imgBox}>
        <img
          src={posterSrc}
          alt={ev.title || 'MARUTHAM – National Level Inter-College Meet Poster'}
          loading={eager ? 'eager' : 'lazy'}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = MARUTHAM_CONFIG.posterImage;
          }}
        />
      </div>

      <div className={styles.content}>
        <div className={styles.metaRow}>
          {ev.status ? (
            <span className={styles.statusBadge}>
              <Sparkles size={12} /> {ev.status}
            </span>
          ) : null}
          {ev.subtitle ? <span className={styles.subtitleBadge}>{ev.subtitle}</span> : null}
          {ev.date ? (
            <span className={styles.dateCode}>
              <Calendar size={14} className={styles.dateIcon} /> {ev.date}
            </span>
          ) : null}
        </div>

        <h3 className={styles.title}>{ev.title}</h3>

        <div className={styles.bodyWrap}>
          {ev.description ? <p className={styles.text}>{ev.description}</p> : null}
          {ev.venue ? (
            <div className={styles.venueRow}>
              <MapPin size={15} className={styles.venueIcon} />
              <span>{ev.venue}</span>
            </div>
          ) : null}
        </div>

        <div className={styles.actions}>
          <ActionButton to={exploreLink} className={styles.btnSecondary}>
            Explore Event <ArrowRight size={15} />
          </ActionButton>
          <ActionButton to={registerLink} className={styles.btnPrimary}>
            Register Now <ArrowRight size={15} />
          </ActionButton>
        </div>
      </div>
    </>
  );
};

const EventFeatureSlider = ({ events = [], eager = false }) => {
  const paginationRef = useRef(null);
  if (!events.length) return null;

  const isMulti = events.length > 1;

  if (!isMulti) {
    return (
      <div className={styles.stage}>
        <article className={styles.card}>
          <div className={`${styles.slideItem} ${styles.isSingle}`}>
            <SlideContent ev={events[0]} eager={eager} />
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className={styles.stage}>
      <div className={`${styles.card} ${styles.cardWithDots}`}>
        <Swiper
          className={styles.swiperRoot}
          modules={[EffectFade, Autoplay, Pagination]}
          effect="fade"
          fadeEffect={{ crossFade: true }}
          spaceBetween={30}
          loop
          speed={800}
          autoplay={{
            delay: 3500,
            disableOnInteraction: false,
          }}
          pagination={{
            el: paginationRef.current,
            clickable: true,
          }}
          onBeforeInit={(swiper) => {
            if (typeof swiper.params.pagination === 'object' && swiper.params.pagination) {
              swiper.params.pagination.el = paginationRef.current;
            }
          }}
        >
          {events.map((ev, idx) => (
            <SwiperSlide key={ev._id || ev.slug || ev.title || idx} className={styles.slideItem}>
              <SlideContent ev={ev} eager={eager && idx === 0} />
            </SwiperSlide>
          ))}
        </Swiper>
        <div ref={paginationRef} className={styles.pagination} />
      </div>
    </div>
  );
};

export default EventFeatureSlider;
