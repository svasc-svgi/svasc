import React, { useEffect, useRef, useState } from 'react';
import { Briefcase, GraduationCap, FlaskConical } from 'lucide-react';
import LogoSpinning from '../../pages/LogoSpinning';
import './HomePartnersSection.css';

const COLLEGE_HIGHLIGHTS = [
  {
    id: 'placement',
    value: '100%',
    title: 'Placement Assistance',
    description:
      'Career guidance, employability training and placement support connecting graduates with leading organisations.',
    icon: Briefcase,
  },
  {
    id: 'programmes',
    value: '35+',
    title: 'Academic Programmes',
    description:
      'Undergraduate, postgraduate and research programmes structured to support diverse academic interests and career pathways.',
    icon: GraduationCap,
  },
  {
    id: 'labs',
    value: '20+',
    title: 'Advanced Laboratories',
    description:
      'Modern computing, science and specialised laboratories equipped for hands-on learning and practical skill development.',
    icon: FlaskConical,
  },
];

const getSphereDimensions = (stageWidth) => {
  if (stageWidth >= 600) {
    return { radius: 205, tileSize: 72 };
  }
  if (stageWidth >= 460) {
    return { radius: 160, tileSize: 60 };
  }
  if (stageWidth >= 350) {
    return { radius: 116, tileSize: 50 };
  }
  return { radius: 96, tileSize: 44 };
};

const HomePartnersSection = () => {
  const stageRef = useRef(null);
  const [sphereConfig, setSphereConfig] = useState({ radius: 205, tileSize: 72 });

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;

    const updateConfig = () => {
      const next = getSphereDimensions(node.clientWidth);
      setSphereConfig((prev) =>
        prev.radius === next.radius && prev.tileSize === next.tileSize ? prev : next
      );
    };

    updateConfig();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateConfig);
      observer.observe(node);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateConfig);
    return () => window.removeEventListener('resize', updateConfig);
  }, []);

  return (
    <section
      className="svasc-home-partners-section"
      aria-label="College Highlights and Recruitment Partners"
    >
      <div className="svasc-hp-container">
        <div className="svasc-hp-grid">
          <div className="svasc-hp-highlights">
            {COLLEGE_HIGHLIGHTS.map((item) => {
              const IconComponent = item.icon;
              return (
                <article key={item.id} className="svasc-hp-highlight-item">
                  <div className="svasc-hp-highlight-icon" aria-hidden="true">
                    <IconComponent size={20} strokeWidth={2} />
                  </div>
                  <div className="svasc-hp-highlight-body">
                    <div className="svasc-hp-metric-row">
                      <span className="svasc-hp-metric">{item.value}</span>
                      <h3 className="svasc-hp-title">{item.title}</h3>
                    </div>
                    <p className="svasc-hp-desc">{item.description}</p>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="svasc-hp-partners-col" ref={stageRef}>
            <div className="svasc-hp-partners-stage">
              <LogoSpinning
                radius={sphereConfig.radius}
                tileSize={sphereConfig.tileSize}
                maxSpeed={0.85}
                autoSpeed={0.0024}
                centerTitle="Our Partners"
                wrapperClassName="min-h-0 py-2"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HomePartnersSection;
