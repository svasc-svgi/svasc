import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import './MaruthamHeroBanner.css';

const BANNER_SLIDES = [
  {
    id: 'prize-money',
    desktopSrc: '/marutham/banners/marutham-banner-1-desktop.jpg',
    mobileSrc: '/marutham/banners/marutham-banner-1-mobile.jpg',
    alt: 'MARUTHAM – Intelligent Farming by Shree Venkateshwara Arts & Science (Co-Education) College: Up to ₹2,00,000 Prize Money! Showcase Your Innovation. Compete with the Best. Win Big! Register Now.',
  },
  {
    id: 'event-date',
    desktopSrc: '/marutham/banners/marutham-banner-2-desktop.jpg',
    mobileSrc: '/marutham/banners/marutham-banner-2-mobile.jpg',
    alt: 'MARUTHAM – Intelligent Farming by Shree Venkateshwara Arts & Science (Co-Education) College: January 29 — Participate in Up to 3 Events! One Student. Three Opportunities. Unlimited Innovation! Register Now.',
  },
];

const SLIDE_INTERVAL_MS = 3000;

/**
 * Pure image-based automatic promotional banner slider integrated into the
 * Home Page Hero Section (VIT reference style).
 * - Alternates Banner 1 -> Banner 2 every 3 seconds with smooth cross-fade.
 * - Preloads the second banner immediately on mount.
 * - Pauses on desktop pointer hover and resumes on leave.
 * - Uses <picture> to serve dedicated portrait-optimized mobile banners.
 * - Entire banner is clickable and navigates to `/marutham`.
 * - Completely independent of MaruthamPopup state or browser storage.
 */
const MaruthamHeroBanner = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef(null);

  // Preload both desktop/mobile variants for the current viewport to prevent transition delay
  useEffect(() => {
    const isMobile =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(max-width: 640px)').matches;
    BANNER_SLIDES.forEach((slide) => {
      const img = new Image();
      img.src = isMobile ? slide.mobileSrc : slide.desktopSrc;
    });
  }, []);

  // Auto-advance every exactly 3 seconds unless paused on desktop hover
  useEffect(() => {
    if (paused) return undefined;
    timerRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % BANNER_SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [paused]);

  const currentSlide = BANNER_SLIDES[activeIndex];

  return (
    <div
      className="mv-imgslider-wrap"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Link
        to="/marutham"
        className="mv-imgslider"
        data-active-slide={activeIndex}
        aria-label={currentSlide.alt}
      >
        {BANNER_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <picture
              key={slide.id}
              className={`mv-imgslider__slide ${isActive ? 'is-active' : ''}`}
              aria-hidden={!isActive}
            >
              <source media="(max-width: 640px)" srcSet={slide.mobileSrc} />
              <img
                src={slide.desktopSrc}
                alt={slide.alt}
                className="mv-imgslider__img"
                width={1600}
                height={620}
                loading="eager"
                fetchPriority={idx === 0 ? 'high' : 'auto'}
                decoding="async"
                draggable="false"
              />
            </picture>
          );
        })}

        {/* Minimal non-interactive slide indicator so 100% of banner clicks navigate to /marutham */}
        <span className="mv-imgslider__dots" aria-hidden="true">
          {BANNER_SLIDES.map((slide, idx) => (
            <span
              key={slide.id}
              className={`mv-imgslider__dot ${idx === activeIndex ? 'is-active' : ''}`}
            />
          ))}
        </span>
      </Link>
    </div>
  );
};

export default MaruthamHeroBanner;
