import React from 'react';
import { Sparkles, EyeOff, Users } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import MaruthamStripeSplit from './MaruthamStripeSplit';

/**
 * Six evenly spaced anonymous silhouettes anchored across the 600x530 stage.
 * Center figures rise slightly taller while outer figures flank harmoniously so
 * all six remain sharp and separated across desktop, tablet, and mobile.
 */
const SIX_GUEST_POSITIONS = [
  { x: 64, y: 294, scale: 0.72, opacity: 0.86, tier: 'outer' },
  { x: 156, y: 266, scale: 0.81, opacity: 0.93, tier: 'mid' },
  { x: 250, y: 236, scale: 0.91, opacity: 1, tier: 'lead' },
  { x: 350, y: 236, scale: 0.91, opacity: 1, tier: 'lead' },
  { x: 444, y: 266, scale: 0.81, opacity: 0.93, tier: 'mid' },
  { x: 536, y: 294, scale: 0.72, opacity: 0.86, tier: 'outer' },
];

const GUEST_BUST_PATH =
  'M0,-88 C-16,-88 -28,-74 -28,-54 C-28,-40 -21,-28 -12,-22 C-12,-14 -14,-8 -20,-4 C-40,5 -56,22 -60,48 L-68,260 H68 L60,48 C56,22 40,5 20,-4 C14,-8 12,-14 12,-22 C21,-28 28,-40 28,-54 C28,-74 16,-88 0,-88 Z';

const LEGACY_SUPPORT_RE =
  /special celebrity guest is coming to Marutham!\s*The identity remains a mystery/i;

const MysteryCelebrityReveal = ({ data }) => {
  const baseCfg = MARUTHAM_CONFIG.defaultCelebrityReveal;
  const cfg = { ...baseCfg, ...(data || {}) };
  if (cfg.isVisible === false) return null;

  const isOfficiallyRevealed = Boolean(cfg.isRevealed && cfg.celebrityName);

  // Preserve custom admin supporting copy while normalizing stale seeded copy to the requested message
  const supportingCopy =
    !cfg.supportingText || LEGACY_SUPPORT_RE.test(cfg.supportingText)
      ? baseCfg.supportingText
      : cfg.supportingText;

  const stickyBadge = (
    <div className="mv-legend-sticky" role="status" aria-live="polite">
      <span className="mv-legend-sticky__pulse" aria-hidden="true" />
      <Sparkles size={13} aria-hidden="true" />
      <span>{isOfficiallyRevealed ? 'OFFICIAL REVEAL LIVE' : 'MYSTERY REVEAL · COMING SOON'}</span>
    </div>
  );

  const legendDefs = (
    <>
      <linearGradient id="mvLegendBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#12304f" />
        <stop offset="55%" stopColor="#1a4168" />
        <stop offset="100%" stopColor="#102740" />
      </linearGradient>
      <radialGradient id="mvLegendSpotGold" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stopColor="#ffc70b" stopOpacity="0.62" />
        <stop offset="50%" stopColor="#f5b400" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#0e243c" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="mvLegendSpotCrimson" cx="50%" cy="62%" r="48%">
        <stop offset="0%" stopColor="#ef4444" stopOpacity="0.32" />
        <stop offset="100%" stopColor="#0e243c" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="mvLegendFloorFade" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#071422" stopOpacity="0" />
        <stop offset="100%" stopColor="#071422" stopOpacity="0.96" />
      </linearGradient>
    </>
  );

  const legendUnderlay = (
    <g clipPath="url(#mvLegendStripeMask)" aria-hidden="true">
      <rect x="0" y="0" width="600" height="530" fill="url(#mvLegendBgGrad)" />
      <rect x="0" y="0" width="600" height="530" fill="url(#mvLegendSpotGold)" />
      <rect x="0" y="0" width="600" height="530" fill="url(#mvLegendSpotCrimson)" />
      <polygon points="150,0 450,0 590,530 10,530" fill="url(#mvLegendSpotGold)" opacity="0.45" />
    </g>
  );

  const legendSilhouettes = !isOfficiallyRevealed ? (
    <g className="mv-mystery__six-group">
      {SIX_GUEST_POSITIONS.map((guest, idx) => (
        <g
          key={idx}
          className={`mv-mystery__sil mv-mystery__sil--${guest.tier}`}
          transform={`translate(${guest.x}, ${guest.y}) scale(${guest.scale})`}
          opacity={guest.opacity}
        >
          <path
            d={GUEST_BUST_PATH}
            fill="#040d18"
            stroke="rgba(255, 199, 11, 0.72)"
            strokeWidth="2.1"
          />
        </g>
      ))}
      <rect x="0" y="458" width="600" height="74" fill="url(#mvLegendFloorFade)" aria-hidden="true" />

      {/* Subtle mystery question mark floating above the center guests */}
      <g className="mv-mystery__qcrest" transform="translate(300, 140)" aria-hidden="true">
        <circle r="38" fill="rgba(7, 20, 34, 0.72)" stroke="rgba(245, 180, 0, 0.65)" strokeWidth="2" />
        <text
          x="0"
          y="16"
          textAnchor="middle"
          fill="#ff3b3b"
          fontSize="48"
          fontWeight="900"
          fontFamily="Poppins, sans-serif"
        >
          ?
        </text>
      </g>
    </g>
  ) : null;

  return (
    <MaruthamStripeSplit
      id="celebrity-reveal"
      headingId="mv-mystery-heading"
      sectionClassName="mv-mystery"
      variant="legend"
      clipId="mvLegendStripeMask"
      imageSrc={isOfficiallyRevealed && cfg.celebrityImage ? cfg.celebrityImage : undefined}
      imageAlt={isOfficiallyRevealed ? cfg.celebrityName : 'Six anonymous celebrity silhouettes'}
      svgAriaLabel={
        isOfficiallyRevealed
          ? `Official guest reveal: ${cfg.celebrityName}`
          : 'Six anonymous human silhouettes silhouetted under a mystery spotlight with a question mark'
      }
      svgDefs={legendDefs}
      svgUnderlay={legendUnderlay}
      svgOverlay={legendSilhouettes}
      stickyMarker={stickyBadge}
      kicker="Special Celebrity Guest"
      heading={
        isOfficiallyRevealed ? (
          cfg.celebrityName
        ) : (
          <>
            A LEGEND IS <span>COMING...</span>
          </>
        )
      }
      lead={
        isOfficiallyRevealed
          ? cfg.celebrityTitle || 'Official Celebrity Guest — Marutham – Vibrance 27'
          : undefined
      }
    >
      {isOfficiallyRevealed ? (
        <div className="mv-stripe-card__body">
          {cfg.revealAnnouncement && <p>{cfg.revealAnnouncement}</p>}
          <span className="mv-mystery__cta">GUEST REVEALED ON STAGE</span>
        </div>
      ) : (
        <>
          <div className="mv-stripe-card__body">
            <p className="mv-mystery__lead-copy">{supportingCopy}</p>
          </div>

          <div className="mv-legend-meta" aria-label="Reveal highlights">
            <span className="mv-legend-pill">
              <Users size={15} aria-hidden="true" />6 Anonymous Silhouettes
            </span>
            <span className="mv-legend-pill">
              <EyeOff size={15} aria-hidden="true" />
              Identity Under Wraps
            </span>
          </div>

          <span className="mv-mystery__cta" aria-disabled="true">
            {cfg.ctaLabel || 'THE REVEAL IS COMING SOON'}
          </span>
        </>
      )}
    </MaruthamStripeSplit>
  );
};

export default MysteryCelebrityReveal;
