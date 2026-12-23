import React from 'react';
import { Sprout, Droplets, Sun } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../../config/maruthamConfig';
import MaruthamStripeSplit from './MaruthamStripeSplit';

const PILLAR_ICONS = [Sprout, Droplets, Sun];

const MaruthamIntelligentFarming = () => {
  const cfg = MARUTHAM_CONFIG.intelligentFarming;

  return (
    <MaruthamStripeSplit
      id="intelligent-farming"
      headingId="mv-farming-heading"
      variant="light"
      clipId="mvFarmingStripeMask"
      imageSrc={cfg.image}
      imageAlt={cfg.imageAlt}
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
            opacity="0.08"
          />
        </g>
      }
      kicker={cfg.kicker}
      heading={
        <>
          MARUTHAM – <span>Intelligent Farming</span>
        </>
      }
      lead={cfg.subtitle}
    >
      <div className="mv-stripe-card__body">
        {cfg.paragraphs.map((text, idx) => (
          <p key={idx}>{text}</p>
        ))}
      </div>

      <div className="mv-farming-pillars" aria-label="Agricultural heritage highlights">
        {cfg.pillars.map((item, idx) => {
          const Icon = PILLAR_ICONS[idx] || Sprout;
          return (
            <div key={item.title} className="mv-farming-pillar">
              <span className="mv-farming-pillar__icon" aria-hidden="true">
                <Icon size={17} />
              </span>
              <div>
                <strong>{item.title}</strong>
                <span>{item.detail}</span>
              </div>
            </div>
          );
        })}
      </div>
    </MaruthamStripeSplit>
  );
};

export default MaruthamIntelligentFarming;
