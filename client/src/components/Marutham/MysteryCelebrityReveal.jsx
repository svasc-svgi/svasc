import React from 'react';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';

const SilhouetteSvg = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 180 280"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Anonymous human silhouette — no facial features */}
    <path
      d="M90 18C68 18 52 36 52 60C52 78 60 92 71 99C71 107 69 114 63 118C38 128 19 148 15 178L4 276H176L165 178C161 148 142 128 117 118C111 114 109 107 109 99C120 92 128 78 128 60C128 36 112 18 90 18Z"
      fill="#070606"
      stroke="rgba(220, 38, 38, 0.32)"
      strokeWidth="1.5"
    />
  </svg>
);

const MysteryCelebrityReveal = ({ data }) => {
  const cfg = { ...MARUTHAM_CONFIG.defaultCelebrityReveal, ...(data || {}) };
  if (cfg.isVisible === false) return null;

  const isOfficiallyRevealed = Boolean(cfg.isRevealed && cfg.celebrityName);

  return (
    <section id="celebrity-reveal" className="mv-mystery" aria-labelledby="mv-mystery-heading">
      <div className="mv-mystery__smoke" aria-hidden="true" />
      <div className="mv-mystery__glow" aria-hidden="true" />

      <div className="mv-container mv-mystery__inner mv-reveal">
        <p className="mv-kicker mv-mystery__kicker">Special Celebrity Guest</p>
        <h2 id="mv-mystery-heading" className="mv-mystery__heading">
          {cfg.heading}
        </h2>

        {isOfficiallyRevealed ? (
          <div className="mv-mystery__revealed">
            {cfg.celebrityImage && (
              <div className="mv-mystery__portrait-wrap">
                <img
                  src={cfg.celebrityImage}
                  alt={cfg.celebrityName}
                  className="mv-mystery__portrait"
                  loading="lazy"
                />
              </div>
            )}
            <h3 className="mv-mystery__name">{cfg.celebrityName}</h3>
            {cfg.celebrityTitle && <p className="mv-mystery__role">{cfg.celebrityTitle}</p>}
            {cfg.revealAnnouncement && (
              <p className="mv-mystery__support">{cfg.revealAnnouncement}</p>
            )}
          </div>
        ) : (
          <>
            <div className="mv-mystery__stage" role="img" aria-label="Three anonymous human silhouettes standing side by side with a glowing red question mark">
              <SilhouetteSvg className="mv-mystery__sil mv-mystery__sil--side" />
              <SilhouetteSvg className="mv-mystery__sil mv-mystery__sil--center" />
              <SilhouetteSvg className="mv-mystery__sil mv-mystery__sil--side" />
              <div className="mv-mystery__qmark" aria-hidden="true">?</div>
            </div>

            <p className="mv-mystery__promo">{cfg.promoLine}</p>
            <p className="mv-mystery__support">{cfg.supportingText}</p>

            <span className="mv-mystery__cta" aria-disabled="true">
              {cfg.ctaLabel}
            </span>
          </>
        )}
      </div>
    </section>
  );
};

export default MysteryCelebrityReveal;
