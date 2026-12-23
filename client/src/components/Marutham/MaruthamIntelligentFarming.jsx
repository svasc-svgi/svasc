import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, ArrowRight } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import MaruthamStripeSplit from './MaruthamStripeSplit';

/**
 * Event Prize Pool Promotion Section (replaces prior Intelligent Farming copy in-place).
 * Preserves the exact 6-stripe SVG masked split layout, rounded border box, star icon,
 * and Playfair Display heading typography while spotlighting the ₹2,00,000 grand prize pool.
 */
const MaruthamIntelligentFarming = () => {
  const cfg = MARUTHAM_CONFIG.prizePromo;

  return (
    <MaruthamStripeSplit
      id="intelligent-farming"
      headingId="mv-farming-heading"
      sectionClassName="mv-prize-section"
      variant="light"
      clipId="mvFarmingStripeMask"
      imageSrc={cfg.image}
      imageAlt={cfg.imageAlt}
      imagePreserveAspectRatio="xMidYMax slice"
      svgAriaLabel={cfg.imageAlt}
      svgUnderlay={
        <g aria-hidden="true">
          <rect
            x="0"
            y="0"
            width="600"
            height="530"
            clipPath="url(#mvFarmingStripeMask)"
            fill="#0b1c2d"
            opacity="0.1"
          />
        </g>
      }
      kicker={cfg.kicker}
      heading={
        <>
          {cfg.headingPrefix} <span>{cfg.headingAccent}</span>
        </>
      }
    >
      {/* Grand Prize Pool Hero Display */}
      <div className="mv-prize-callout" aria-label="Grand prize pool of two lakh rupees">
        <span className="mv-prize-callout__icon" aria-hidden="true">
          <Trophy size={26} strokeWidth={2.2} />
        </span>
        <div className="mv-prize-callout__nums">
          <span className="mv-prize-callout__label">Total Cash Prize Pool</span>
          <div className="mv-prize-callout__amount-row">
            <strong className="mv-prize-callout__amount">{cfg.amountDisplay}</strong>
            <span className="mv-prize-callout__sub">{cfg.amountSublabel}</span>
          </div>
        </div>
      </div>

      <div className="mv-stripe-card__body">
        <p className="mv-prize-copy">{cfg.paragraph}</p>
        <p className="mv-prize-tagline">{cfg.closingLine}</p>
      </div>

      <div className="mv-prize-actions">
        <Link to="/marutham/register" className="mv-btn mv-btn--primary">
          {cfg.ctaLabel} <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </MaruthamStripeSplit>
  );
};

export default MaruthamIntelligentFarming;
