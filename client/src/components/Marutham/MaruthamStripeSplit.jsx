import React from 'react';
import { Star } from 'lucide-react';

/**
 * Shared 6-stripe pill mask paths (viewBox 0 0 600 530) adapted from the reference SVG pattern.
 * Accepts a unique clipId per section so multiple masked SVGs coexist cleanly on the same page.
 */
export const STRIPE_MASK_PATHS = [
  'M0,0 H260 a40,40 0 0 1 40,40 a40,40 0 0 1 -40,40 H0 Z',
  'M0,90 H410 a40,40 0 0 1 40,40 a40,40 0 0 1 -40,40 H0 Z',
  'M0,180 H560 a40,40 0 0 1 40,40 a40,40 0 0 1 -40,40 H0 Z',
  'M0,270 H460 a40,40 0 0 1 40,40 a40,40 0 0 1 -40,40 H0 Z',
  'M0,360 H510 a40,40 0 0 1 40,40 a40,40 0 0 1 -40,40 H0 Z',
  'M0,450 H360 a40,40 0 0 1 40,40 a40,40 0 0 1 -40,40 H0 Z',
];

/**
 * Reusable 6-stripe SVG masked visual frame + rounded border box split section
 * shared between "Marutham – Intelligent Farming" and "A LEGEND IS COMING...".
 */
const MaruthamStripeSplit = ({
  id,
  ariaLabelledBy,
  sectionClassName = '',
  variant = 'light',
  clipId,
  imageSrc,
  imageAlt = '',
  imagePreserveAspectRatio = 'xMidYMid slice',
  svgAriaLabel,
  svgDefs = null,
  svgUnderlay = null,
  svgOverlay = null,
  stickyMarker = null,
  kicker,
  headingId,
  heading,
  lead,
  children,
}) => {
  const isLegend = variant === 'legend';

  return (
    <section
      id={id}
      className={`mv-stripe-section ${
        isLegend ? 'mv-stripe-section--legend' : 'mv-stripe-section--light'
      } ${sectionClassName}`.trim()}
      aria-labelledby={ariaLabelledBy || headingId}
    >
      {isLegend && <div className="mv-mystery__smoke" aria-hidden="true" />}

      <div className="mv-container mv-stripe-wrap mv-reveal">
        <div
          className={`mv-stripe-card ${
            isLegend ? 'mv-stripe-card--legend' : 'mv-stripe-card--light'
          }`}
        >
          {/* Left visual column matching .hero-image flex split */}
          <div className="mv-stripe-card__media">
            {stickyMarker}

            <div className="mv-stripe-card__svgwrap">
              <svg
                className="mv-stripe-card__svg"
                viewBox="0 0 600 530"
                width="100%"
                height="auto"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label={svgAriaLabel || imageAlt}
              >
                <defs>
                  <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
                    {STRIPE_MASK_PATHS.map((d, idx) => (
                      <path key={idx} d={d} />
                    ))}
                  </clipPath>
                  {svgDefs}
                </defs>

                {svgUnderlay}

                {imageSrc && (
                  <image
                    href={imageSrc}
                    width="600"
                    height="530"
                    clipPath={`url(#${clipId})`}
                    preserveAspectRatio={imagePreserveAspectRatio}
                  />
                )}

                {svgOverlay}
              </svg>
            </div>
          </div>

          {/* Right content column matching .hero-content flex split */}
          <div className="mv-stripe-card__content">
            {kicker && (
              <div className="mv-stripe-card__eyebrow">
                <span className="mv-stripe-star-badge" aria-hidden="true">
                  <Star size={14} fill="currentColor" strokeWidth={1.8} />
                </span>
                <span>{kicker}</span>
              </div>
            )}

            <div className="mv-stripe-card__head-row">
              <span className="mv-stripe-star-ornament" aria-hidden="true">
                <Star size={24} fill="currentColor" strokeWidth={1.5} />
              </span>
              <h2 id={headingId} className="mv-stripe-card__title">
                {heading}
              </h2>
            </div>

            {lead && <p className="mv-stripe-card__lead">{lead}</p>}

            {children}
          </div>
        </div>
      </div>
    </section>
  );
};

export default MaruthamStripeSplit;
