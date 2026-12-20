import React, { useEffect, useState } from 'react';
import { getWhySvascTestimonials } from '../../services/whySvascService';

// Verified student testimonials already used on SVASC's Why SVASC page
const FALLBACK_TESTIMONIALS = [
  {
    name: 'E.Pooja - BSc Computer Science 2023 batch',
    text: 'SVASC taught me discipline, leadership and confidence through quality academics and active event opportunities. The practical skills and faculty mentorship I received here have been invaluable in my career. I am truly grateful to SVASC for shaping me into a better person!',
    image: '/testimonials/pooja.jpg',
  },
  {
    name: 'B.Logitha - BSc Computer Science 2023 batch',
    text: 'My college days at SVASC were the most memorable phase of my life. The supportive professors encouraged both our academic excellence and personal growth. I will always cherish the valuable life lessons, friendships and experiences I gained here!',
    image: '/testimonials/logitha.jpg',
  },
  {
    name: 'P. Sobiya - 2022 Class: B.Sc (CS)',
    text: 'My experience at SVASC was immensely positive. The vibrant environment, enthusiastic students and welcoming, supportive faculty made learning a wonderful experience. Thank you, SVASC, for creating such an empowering atmosphere!',
    image: '/testimonials/sobiya.jpg',
  },
  {
    name: 'S.Manikandan - BSc CS 2019 batch',
    text: 'My journey at SVASC (2019–2022) provided excellent academic support and approachable mentors. The curriculum strengthened my technical skills and built the confidence needed for my career. I am deeply thankful to the institution for this solid foundation!',
    image: '/testimonials/manikandan.jpg',
  },
];

const splitNameAndRole = (raw = '') => {
  const parts = String(raw).split(/\s*-\s*/);
  if (parts.length >= 2) {
    return { student: parts[0].trim(), detail: parts.slice(1).join(' – ').trim() };
  }
  return { student: String(raw).trim(), detail: 'SVASC Student' };
};

const getInitials = (name = '') =>
  String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('') || 'S';

const MaruthamTestimonials = () => {
  const [items, setItems] = useState(FALLBACK_TESTIMONIALS);
  const [active, setActive] = useState(0);
  const [imgErr, setImgErr] = useState({});

  useEffect(() => {
    let mounted = true;
    getWhySvascTestimonials()
      .then((res) => {
        if (!mounted) return;
        const list = res?.data ?? (Array.isArray(res) ? res : []);
        if (Array.isArray(list) && list.length > 0) {
          const sanitized = list
            .filter((t) => t && t.text)
            .map((t) => ({
              ...t,
              name: (t.name || '')
                .replace(/\b(B\.Sc|M\.Sc|Ph\.D)\.(?=[A-Za-z])/gi, '$1 ')
                .replace(/\b(B\.Sc|M\.Sc|Ph\.D)\./gi, '$1'),
              text: (t.text || '').replace(/,\s+and\b/gi, ' and'),
            }));
          if (sanitized.length > 0) setItems(sanitized);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (items.length <= 1) return undefined;
    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mq?.matches) return undefined;

    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % items.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [items.length]);

  const current = items[active] || items[0];
  const { student, detail } = splitNameAndRole(current?.name);

  return (
    <section
      id="student-testimonials"
      className="mv-testi"
      aria-labelledby="mv-testi-heading"
    >
      {/* Subtle cloud-style background puffs matching Screenshot 1 */}
      <div className="mv-testi__clouds" aria-hidden="true">
        <span className="mv-cloud mv-cloud--a" />
        <span className="mv-cloud mv-cloud--b" />
        <span className="mv-cloud mv-cloud--c" />
      </div>

      {/* Scattered circular dots & subtle vector accents */}
      <div className="mv-testi__decor" aria-hidden="true">
        <svg className="mv-testi__spark" viewBox="0 0 28 28" fill="none">
          <path d="M14 2L16.4 11.6L26 14L16.4 16.4L14 26L11.6 16.4L2 14L11.6 11.6L14 2Z" fill="currentColor" />
        </svg>
        <svg className="mv-testi__arrow" viewBox="0 0 80 78" fill="none">
          <path d="M10 12C34 6 58 18 62 42C63 50 61 58 58 64" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M49 56L58 66L69 57" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="mv-dot mv-dot--gold-lg" />
        <span className="mv-dot mv-dot--gold-md" />
        <span className="mv-dot mv-dot--navy-xs" />
        <span className="mv-dot mv-dot--gold-sm" />
        <span className="mv-dot mv-dot--soft-1" />
        <span className="mv-dot mv-dot--soft-2" />
        <span className="mv-dot mv-dot--soft-3" />
        <span className="mv-dot mv-dot--soft-4" />
        <span className="mv-dot mv-dot--soft-5" />
      </div>

      <div className="mv-container mv-testi__inner mv-reveal">
        <h2 id="mv-testi-heading" className="mv-testi__title">
          What <span className="mv-testi__pill">Our Students</span> Say
        </h2>
        <p className="mv-testi__sub">
          Real stories and experiences shared by students of Shree Venkateshwara Arts and Science College.
        </p>

        {/* Quote card with oversized opening quote mark + floating bottom avatar */}
        <div className="mv-testi__card-wrap">
          <span className="mv-testi__qmark" aria-hidden="true">“</span>

          <div className="mv-testi__card">
            <svg className="mv-testi__waves" viewBox="0 0 800 220" preserveAspectRatio="none" aria-hidden="true">
              <path d="M-40 160 C160 60 340 240 540 110 C680 20 760 120 860 70" stroke="currentColor" strokeWidth="1.5" fill="none" />
              <path d="M-40 200 C180 110 380 260 580 140 C700 60 780 150 860 110" stroke="currentColor" strokeWidth="1.5" fill="none" />
              <path d="M40 20 C220 90 390 -20 600 65 C720 110 780 40 860 20" stroke="currentColor" strokeWidth="1.2" fill="none" />
            </svg>
            <blockquote className="mv-testi__quote">
              {current?.text}
            </blockquote>
          </div>

          <div className="mv-testi__avatar-box">
            {current?.image && !imgErr[current.image] ? (
              <img
                src={current.image}
                alt={student}
                className="mv-testi__avatar"
                loading="lazy"
                onError={() => setImgErr((p) => ({ ...p, [current.image]: true }))}
              />
            ) : (
              <span className="mv-testi__avatar mv-testi__avatar--initials" aria-hidden="true">
                {getInitials(student)}
              </span>
            )}
          </div>
        </div>

        <div className="mv-testi__author">
          <div className="mv-testi__author-bar" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <p className="mv-testi__name">{student}</p>
          <p className="mv-testi__role">{detail}</p>
        </div>

        {items.length > 1 && (
          <div className="mv-pill-dots" role="tablist" aria-label="Student testimonials">
            {items.map((_, idx) => (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={idx === active}
                aria-label={`View testimonial ${idx + 1}`}
                className={`mv-pill-dot ${idx === active ? 'is-active' : ''}`}
                onClick={() => setActive(idx)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default MaruthamTestimonials;
