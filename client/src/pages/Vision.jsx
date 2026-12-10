import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import styles from './Vision.module.css';
import { getVisionMission } from '../services/aboutService';
import exam4Img from '../assets/exam4.jpg';
import heroCampusImg from '../assets/home5.jpg';
import drawing from '../assets/drawing.jpg';
import teaching from '../assets/teaching.jpg';
import lab3 from '../assets/lab3.jpg';

const DEFAULT_VISION_TITLE = 'Our Aspiration';
const DEFAULT_VISION =
    'To emerge as a centre of academic excellence by providing inclusive quality and value based education, empowering rural youth to become responsible citizens and contribute to societal development.';
const DEFAULT_MISSION = [
    'To make higher education accessible to every aspiring rural student',
    'To foster employability, entrepreneurship and research oriented thinking',
    'To bridge the rural urban educational divide through technology enabled teaching and learning',
    'To create a learner centred environment that promoted academic excellence',
].join('\n');

const OBJECTIVES_LIST = [
    {
        title: 'Integrity & Ethics',
        points: [
            'Upholding the highest standards of honesty and transparency in all academic endeavors.',
            'Cultivating a strong sense of moral responsibility and ethical decision-making.',
        ],
    },
    {
        title: 'Excellence & Inclusion',
        points: [
            'Committing to superior quality in education and holistic personal development.',
            'Creating a welcoming, diverse environment where every student feels valued and supported.',
        ],
    },
    {
        title: 'Innovation & Research',
        points: [
            'Fostering a culture of critical thinking, problem-solving and continuous learning.',
            'Encouraging creative approaches and pioneering research to address real-world challenges.',
        ],
    },
    {
        title: 'Global Perspective',
        points: [
            'Empowering students to navigate a rapidly changing world with confidence and adaptability.',
            'Providing global exposure through cross-cultural learning and industry collaborations.',
        ],
    },
];

const CORE_VALUES_ITEMS = [
    {
        lines: ['Identify & Nurture', 'Artistic Talents'],
        icon: (
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" strokeWidth="2" />
                <path d="M12 8V16" strokeWidth="2" strokeLinecap="round" />
                <path d="M8 12H16" strokeWidth="2" strokeLinecap="round" />
            </svg>
        ),
    },
    {
        lines: ['Creative Platform', 'for Student Ideas'],
        icon: (
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M20 12h-1M4 12H3m3.343-5.657l.707.707m2.818 10.865a6.002 6.002 0 0011.664-2.222c0-3.313-2.686-6-6-6s-6 2.687-6 6c0 1.34.44 2.576 1.182 3.585z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        ),
    },
    {
        lines: ['Promote Art &', 'Culture Appreciation'],
        icon: (
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" strokeWidth="2" />
            </svg>
        ),
    },
    {
        lines: ['Workshops, Rallies', '& Competitions'],
        icon: (
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 4H5c-1.11 0-2 .9-2 2v12c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2z" strokeWidth="2" />
                <path d="M16 2v4M8 2v4M3 10h18" strokeWidth="2" />
            </svg>
        ),
    },
    {
        lines: ['State & National', 'Level Showcases'],
        icon: (
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 15a3 3 0 100-6 3 3 0 000 6z" strokeWidth="2" />
                <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" strokeWidth="2" />
            </svg>
        ),
    },
];

const Vision = () => {
    const location = useLocation();
    const [visionData, setVisionData] = useState({
        visionTitle: DEFAULT_VISION_TITLE,
        vision: DEFAULT_VISION,
        mission: DEFAULT_MISSION,
    });

    useEffect(() => {
        let isMounted = true;
        getVisionMission()
            .then((res) => {
                if (!isMounted) return;
                const d = res?.data ?? res;
                if (d && d.vision && d.mission) {
                    setVisionData({
                        visionTitle: d.visionTitle || DEFAULT_VISION_TITLE,
                        vision: d.vision,
                        mission: d.mission,
                    });
                }
            })
            .catch(() => {});
        return () => { isMounted = false; };
    }, []);

    useEffect(() => {
        if (!location.hash) return;
        const targetId = location.hash.replace('#', '');
        const el = document.getElementById(targetId);
        if (el) {
            setTimeout(() => {
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 80);
        }
    }, [location.hash]);

    const missionLines = visionData.mission.split('\n').filter(Boolean);

    return (
        <div className={styles.visionPageWrapper}>
            {/* 1. DEDICATED HERO SECTION (SVASC First-Page Hero Design Pattern) */}
            <section className={styles.heroSection}>
                <div className={styles.heroMedia}>
                    <img
                        src={teaching}
                        alt="Shree Venkateshwara Arts and Science College Classroom"
                        className={styles.heroBgImage}
                    />
                    <div className={styles.heroOverlay} />
                </div>

                <div className={styles.heroContent}>
                    <span className={styles.heroEyebrow}>
                        Shree Venkateshwara Arts &amp; Science (Co-Education) College
                    </span>
                    <h1 className={styles.heroMainTitle}>
                        <span className={styles.heroGold}>Mission</span>
                    </h1>
                    <p className={styles.heroSubTitle}>
                        Empowering Rural Youth Through Inclusive Quality &amp; Value-Based Education
                    </p>
                </div>
            </section>

            {/* 2. VISION & OUR ASPIRATION (2-Column Reference Split + Mosaic) */}
            <section id="vision" className={styles.splitSection}>
                <div className={styles.splitContainer}>
                    <div className={styles.descriptionCol}>
                        <span className={styles.sectionEyebrow}>VISION</span>
                        <h2 className={styles.splitTitle}>
                            <span className={styles.brandGradientText}>{visionData.visionTitle}</span>
                        </h2>
                        <p className={styles.splitParagraph}>{visionData.vision}</p>
                    </div>

                    <div className={styles.mosaicContainer} aria-label="SVASC Vision Learning Showcase">
                        {/* Row 1 */}
                        <span className={`${styles.mosaicItem} ${styles.mosaicToneGold}`} style={{ '--i': 1 }} aria-hidden="true" />
                        <div className={`${styles.mosaicItem} ${styles.mosaicPhotoFrame}`} style={{ '--i': 2 }}>
                            <img
                                src={exam4Img}
                                alt="Vision Hero"
                                className={`${styles.mosaicPhoto} ${styles.focusStudentMonitor}`}
                            />
                        </div>
                        <span className={`${styles.mosaicItem} ${styles.mosaicToneNavy}`} style={{ '--i': 3 }} aria-hidden="true" />

                        {/* Row 2 */}
                        <div className={`${styles.mosaicItem} ${styles.mosaicPhotoFrame}`} style={{ '--i': 4 }}>
                            <img
                                src={heroCampusImg}
                                alt="SVASC Mission Mentorship"
                                className={`${styles.mosaicPhoto} ${styles.focusMentorStudent}`}
                            />
                        </div>
                        <span className={`${styles.mosaicItem} ${styles.mosaicToneIce}`} style={{ '--i': 5 }} aria-hidden="true" />
                        <span className={`${styles.mosaicItem} ${styles.mosaicToneRoyal}`} style={{ '--i': 6 }} aria-hidden="true" />

                        {/* Row 3 */}
                        <span className={`${styles.mosaicItem} ${styles.mosaicToneCream}`} style={{ '--i': 7 }} aria-hidden="true" />
                        <span className={`${styles.mosaicItem} ${styles.mosaicToneDeepNavy}`} style={{ '--i': 8 }} aria-hidden="true" />
                        <div className={`${styles.mosaicItem} ${styles.mosaicPhotoFrame}`} style={{ '--i': 9 }}>
                            <img
                                src={lab3}
                                alt="Excellence & Inclusion"
                                className={`${styles.mosaicPhoto} ${styles.focusLabStudents}`}
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. MISSION STATEMENTS */}
            <section id="mission" className={styles.missionSection}>
                <div className={styles.missionContainer}>
                    <div className={styles.missionHeader}>
                        <span className={styles.missionEyebrow}>INSTITUTIONAL DIRECTION</span>
                        <h2 className={styles.missionHeading}>MISSION</h2>
                    </div>

                    <div className={styles.missionGrid}>
                        {missionLines.map((para, idx) => (
                            <div key={idx} className={styles.missionCard}>
                                <span className={styles.missionIndex}>0{idx + 1}</span>
                                <p className={styles.missionCardText}>{para}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 4. INSTITUTIONAL OBJECTIVES / PILLARS (Preserving All 4 Objectives Grid Content) */}
            <section className={styles.objectivesSection}>
                <div className={styles.objectivesContainer}>
                    <div className={styles.objectivesGrid}>
                        {OBJECTIVES_LIST.map((obj, idx) => (
                            <article key={idx} className={styles.objectiveCard}>
                                <div className={styles.objectiveCardTop}>
                                    <span className={styles.objectiveTag}>0{idx + 1}</span>
                                    <h3 className={styles.objectiveTitle}>{obj.title}</h3>
                                </div>
                                <ul className={styles.objectivesList}>
                                    {obj.points.map((pt, pIdx) => (
                                        <li key={pIdx}>{pt}</li>
                                    ))}
                                </ul>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* 5. CORE VALUES SECTION (Reference 2-Column Layout + Preserved Content & Image) */}
            <section id="core-values" className={styles.coreSection}>
                <div className={styles.splitContainer}>
                    <div className={styles.descriptionCol}>
                        <span className={styles.sectionEyebrow}>SVASC Core Values</span>
                        <p className={styles.smallHeading}>Our Core Values</p>
                        <h2 className={styles.splitTitle}>
                            <span className={styles.brandGradientText}>Core Values &amp; Beliefs</span>
                        </h2>

                        <div className={styles.valuesGrid}>
                            {CORE_VALUES_ITEMS.map((item, idx) => (
                                <div key={idx} className={styles.valueCard}>
                                    <div className={styles.valueIcon}>{item.icon}</div>
                                    <p className={styles.valueLabel}>
                                        {item.lines[0]}
                                        <br />
                                        {item.lines[1]}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className={styles.coreMosaicContainer} aria-label="SVASC Core Values Craft & Talent Showcase">
                        <span className={`${styles.coreTile} ${styles.coreTileRoyal}`} style={{ '--i': 1 }} aria-hidden="true" />
                        <span className={`${styles.coreTile} ${styles.coreTileGold}`} style={{ '--i': 2 }} aria-hidden="true" />
                        <div className={`${styles.coreTile} ${styles.coreTilePhotoSpan}`} style={{ '--i': 3 }}>
                            <img
                                src={drawing}
                                alt="Objectives Landing"
                                className={`${styles.mosaicPhoto} ${styles.focusDrawingCraft}`}
                            />
                        </div>
                        <span className={`${styles.coreTile} ${styles.coreTileCream}`} style={{ '--i': 4 }} aria-hidden="true" />
                        <span className={`${styles.coreTile} ${styles.coreTileNavy}`} style={{ '--i': 5 }} aria-hidden="true" />
                        <span className={`${styles.coreTile} ${styles.coreTileIce}`} style={{ '--i': 6 }} aria-hidden="true" />
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Vision;
