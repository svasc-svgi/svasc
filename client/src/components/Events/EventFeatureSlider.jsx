import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { EffectFade, Autoplay, Pagination } from 'swiper/modules';
import { Calendar, Clock, MapPin, ArrowRight, Sparkles } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/effect-fade';
import 'swiper/css/pagination';
import styles from './EventFeatureSlider.module.css';

const BASE_URL = (import.meta.env.VITE_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');
const FALLBACK_POSTER = '/SVCAS-Logo.png';

const usePrefersReducedMotion = () => {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return reduced;
};

export const resolveEventPosterUrl = (imgSrc) => {
  if (!imgSrc || typeof imgSrc !== 'string') return '';
  const trimmed = imgSrc.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
    return `${BASE_URL}/${trimmed.replace(/^\/+/, '')}`;
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

const ActionButton = ({ to, className, children }) => {
  if (!to || typeof to !== 'string' || !to.trim()) return null;
  const href = to.trim();
  if (/^https?:\/\//i.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to={href} className={className}>
      {children}
    </Link>
  );
};

const isKnownLandscape = (src = '') =>
  /marutham-vibrance-2k27-banner-poster/i.test(src);

const SlideContent = ({ ev, eager = false, onOrientation }) => {
  const posterSrc = resolveEventPosterUrl(ev.image);
  const [landscape, setLandscape] = useState(() => isKnownLandscape(posterSrc));
  const summaryText = (ev.shortDescription && ev.shortDescription.trim())
    ? ev.shortDescription.trim()
    : (ev.description || '').trim();
  const exploreLink = (ev.exploreUrl || '').trim();
  const registerLink = (ev.registrationUrl || '').trim();
  const hasImage = Boolean(posterSrc);

  useEffect(() => {
    const known = isKnownLandscape(posterSrc);
    setLandscape(known);
    onOrientation?.(known);
  }, [posterSrc, onOrientation]);

  return (
    <>
      <div className={`${styles.imgBox} ${landscape ? styles.imgBoxLandscape : ''}`}>
        {hasImage ? (
          <img
            src={posterSrc}
            alt={ev.title || 'Event Poster'}
            loading={eager ? 'eager' : 'lazy'}
            onLoad={(e) => {
              const { naturalWidth, naturalHeight } = e.currentTarget;
              if (naturalWidth > 0 && naturalHeight > 0) {
                const isWide = naturalWidth > naturalHeight * 1.08;
                setLandscape(isWide);
                onOrientation?.(isWide);
              }
            }}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_POSTER;
              e.currentTarget.style.padding = '36px';
            }}
          />
        ) : (
          <img
            src={FALLBACK_POSTER}
            alt={ev.title || 'SVASC Event'}
            style={{ padding: '36px' }}
          />
        )}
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
          {ev.time ? (
            <span className={styles.dateCode}>
              <Clock size={14} className={styles.dateIcon} /> {ev.time}
            </span>
          ) : null}
        </div>

        <h3 className={styles.title}>{ev.title}</h3>

        <div className={styles.bodyWrap}>
          {summaryText ? <p className={styles.text}>{summaryText}</p> : null}
          {ev.venue ? (
            <div className={styles.venueRow}>
              <MapPin size={15} className={styles.venueIcon} />
              <span>{ev.venue}</span>
            </div>
          ) : null}
        </div>

        {(exploreLink || registerLink) && (
          <div className={styles.actions}>
            {exploreLink ? (
              <ActionButton to={exploreLink} className={styles.btnSecondary}>
                Explore Event <ArrowRight size={15} />
              </ActionButton>
            ) : null}
            {registerLink ? (
              <ActionButton to={registerLink} className={styles.btnPrimary}>
                Register Now <ArrowRight size={15} />
              </ActionButton>
            ) : null}
          </div>
        )}
      </div>
    </>
  );
};

const EventFeatureSlider = ({ events = [], eager = false }) => {
  const [paginationEl, setPaginationEl] = useState(null);
  const [hasLandscape, setHasLandscape] = useState(() =>
    events.some((e) => isKnownLandscape(e?.image || ''))
  );
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    setHasLandscape(events.some((e) => isKnownLandscape(e?.image || '')));
  }, [events]);

  if (!events.length) return null;

  const isMulti = events.length > 1;
  const cardCls = `${styles.card} ${hasLandscape ? styles.cardLandscape : ''} ${isMulti ? styles.cardWithDots : ''}`;

  if (!isMulti) {
    return (
      <div className={styles.stage}>
        <article className={cardCls}>
          <div className={`${styles.slideItem} ${styles.isSingle} ${reducedMotion ? styles.reducedMotion : ''}`}>
            <SlideContent
              ev={events[0]}
              eager={eager}
              onOrientation={(isWide) => setHasLandscape(isWide)}
            />
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className={styles.stage}>
      <div className={cardCls}>
        {paginationEl && (
          <Swiper
            key={`evt-slider-${events.length}-${reducedMotion ? 'rm' : 'anim'}`}
            className={styles.swiperRoot}
            modules={[EffectFade, Autoplay, Pagination]}
            effect="fade"
            fadeEffect={{ crossFade: true }}
            spaceBetween={30}
            loop
            grabCursor
            speed={reducedMotion ? 0 : 800}
            autoplay={
              reducedMotion
                ? false
                : {
                    delay: 3800,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: true,
                  }
            }
            pagination={{
              el: paginationEl,
              clickable: true,
            }}
          >
            {events.map((ev, idx) => (
              <SwiperSlide
                key={ev._id || ev.slug || ev.title || idx}
                className={`${styles.slideItem} ${reducedMotion ? styles.reducedMotion : ''}`}
              >
                <SlideContent
                  ev={ev}
                  eager={eager && idx === 0}
                  onOrientation={(isWide) => {
                    if (isWide) setHasLandscape(true);
                  }}
                />
              </SwiperSlide>
            ))}
          </Swiper>
        )}
        <div ref={setPaginationEl} className={styles.pagination} />
      </div>
    </div>
  );
};

export default EventFeatureSlider;
