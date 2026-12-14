import React, { useEffect, useRef, useState } from 'react';
import { Rocket, ShieldCheck } from 'lucide-react';
import styles from './LaunchScreen.module.css';
import { LAUNCH_SCREEN_CONFIG, markLaunchScreenCompleted } from '../../config/launchConfig';

const TELEMETRY_STEPS = {
  10: '> INITIALIZING SVASC DIGITAL GATEWAY...',
  9: '> SYNCHRONIZING ACADEMIC ARCHIVES...',
  8: '> VERIFYING UGC 2(F) & AFFILIATION MODULES...',
  7: '> CALIBRATING DEPARTMENTAL PORTALS...',
  6: '> LOADING RESEARCH & INNOVATION CLUSTERS...',
  5: '> MOUNTING CAMPUS & PLACEMENT DIRECTORY...',
  4: '> ENGAGING SVASC AI VIRTUAL ASSISTANT...',
  3: '> ESTABLISHING HIGH-SPEED CAMPUS UPLINK...',
  2: '> FINALIZING SYSTEM SECURITY CHECKS...',
  1: '> LAUNCH SEQUENCE READY — IGNITION...',
};

const RING_CIRCUMFERENCE = 2 * Math.PI * 108;

const LaunchScreen = ({ onLaunchComplete }) => {
  const totalSeconds = LAUNCH_SCREEN_CONFIG.countdownSeconds || 10;
  const [phase, setPhase] = useState('idle'); // 'idle' | 'countdown' | 'activating' | 'exiting'
  const [count, setCount] = useState(totalSeconds);
  const timerRef = useRef(null);
  const hasStartedRef = useRef(false);

  const clearTimers = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const handleLaunchClick = () => {
    if (hasStartedRef.current || phase !== 'idle') return;
    hasStartedRef.current = true;

    // Preload Home chunk immediately so final entry transition renders instantaneously
    import('../../pages/Home').catch(() => {});

    setCount(totalSeconds);
    setPhase('countdown');

    const startedAt = performance.now();

    const scheduleStep = (stepNumber) => {
      const targetElapsed = stepNumber * 1000;
      const delay = Math.max(0, startedAt + targetElapsed - performance.now());

      timerRef.current = setTimeout(() => {
        const remaining = totalSeconds - stepNumber;
        if (remaining >= 1) {
          setCount(remaining);
          scheduleStep(stepNumber + 1);
        } else {
          setPhase('activating');
          timerRef.current = setTimeout(() => {
            markLaunchScreenCompleted();
            setPhase('exiting');
            timerRef.current = setTimeout(() => {
              if (typeof onLaunchComplete === 'function') {
                onLaunchComplete();
              }
            }, LAUNCH_SCREEN_CONFIG.exitTransitionMs);
          }, LAUNCH_SCREEN_CONFIG.activationDurationMs);
        }
      }, delay);
    };

    scheduleStep(1);
  };

  const progressRatio = phase === 'countdown' ? (totalSeconds - count + 1) / totalSeconds : 1;
  const ringOffset = RING_CIRCUMFERENCE * (1 - progressRatio);
  const hexCode = `NODE 0x${((11 - count) * 197 + 4096).toString(16).toUpperCase()} · PORTAL VERIFIED`;

  return (
    <section
      className={`${styles.launchRoot} ${phase === 'exiting' ? styles.launchRootExiting : ''}`}
      aria-label="SVASC Official Website Launch"
    >
      <div className={styles.cyberGrid} aria-hidden="true" />
      <div className={styles.ambientGlow} aria-hidden="true" />
      <div className={styles.scanBeam} aria-hidden="true" />

      <div className={`${styles.hudCorner} ${styles.hudCornerTL}`} aria-hidden="true" />
      <div className={`${styles.hudCorner} ${styles.hudCornerTR}`} aria-hidden="true" />
      <div className={`${styles.hudCorner} ${styles.hudCornerBL}`} aria-hidden="true" />
      <div className={`${styles.hudCorner} ${styles.hudCornerBR}`} aria-hidden="true" />

      {/* TOP BRANDING */}
      <header className={styles.topBranding}>
        <div className={styles.logoEmblemFrame}>
          <img
            src="/SVCAS-Logo.png"
            alt="Shree Venkateshwara Arts and Science College Logo"
            className={styles.logoImage}
            width="96"
            height="96"
            decoding="async"
          />
        </div>
        <h1 className={styles.collegeMainTitle}>SHREE VENKATESHWARA</h1>
        <p className={styles.collegeSubTitle}>ARTS &amp; SCIENCE (Co-Education) COLLEGE</p>
        <p className={styles.collegeMeta}>
          Recognized u/s 2(f) of the UGC Act, 1956 · Affiliated to Bharathiar University, Coimbatore
          <br />
          Othakuthirai, Gobichettipalayam – 638455, Erode District
        </p>
      </header>

      {/* CENTER INTERACTIVE STAGE */}
      <main className={styles.centerStage}>
        {phase === 'idle' && (
          <div className={styles.idleCard}>
            <div className={styles.statusBadge}>
              <span className={styles.statusDot} aria-hidden="true" />
              <span>Official College Portal Launch</span>
            </div>

            <p className={styles.eventTagline}>
              Welcome to the Official Inauguration of the Shree Venkateshwara Arts &amp; Science College Digital Portal
            </p>

            <div className={styles.launchBtnWrap}>
              <button
                type="button"
                className={styles.launchButton}
                onClick={handleLaunchClick}
                disabled={phase !== 'idle'}
              >
                <Rocket size={21} strokeWidth={2.3} aria-hidden="true" />
                <span>WEBSITE LAUNCH</span>
              </button>
            </div>

            <p className={styles.launchHint}>Click to initiate the official website launch sequence</p>
          </div>
        )}

        {phase === 'countdown' && (
          <div className={styles.countdownWrapper} role="status" aria-live="polite">
            <div className={styles.hudStage}>
              <svg className={styles.hudSvg} viewBox="0 0 260 260" aria-hidden="true">
                <defs>
                  <linearGradient id="hudGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="55%" stopColor="#FFD700" />
                    <stop offset="100%" stopColor="#f59e0b" />
                  </linearGradient>
                </defs>

                {/* Outer dashed rotating ring */}
                <circle
                  cx="130"
                  cy="130"
                  r="122"
                  fill="none"
                  stroke="rgba(255, 215, 0, 0.3)"
                  strokeWidth="1.5"
                  strokeDasharray="10 8"
                  className={styles.hudOuterRing}
                />

                {/* Inner counter-rotating accent ring */}
                <circle
                  cx="130"
                  cy="130"
                  r="94"
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.35)"
                  strokeWidth="1.5"
                  strokeDasharray="24 12 6 12"
                  className={styles.hudInnerRing}
                />

                {/* Countdown circular gauge */}
                <g transform="rotate(-90 130 130)">
                  <circle cx="130" cy="130" r="108" className={styles.hudProgressTrack} />
                  <circle
                    cx="130"
                    cy="130"
                    r="108"
                    className={styles.hudProgressBar}
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={ringOffset}
                  />
                </g>
              </svg>

              <div className={styles.hudCoreGlow} aria-hidden="true" />
              <div key={count} className={styles.countdownNumber}>
                {count}
              </div>
            </div>

            <div className={styles.telemetryPanel}>
              <div key={`cmd-${count}`} className={styles.telemetryCommand}>
                {TELEMETRY_STEPS[count] || '> LAUNCH SEQUENCE ACTIVE...'}
              </div>
              <div className={styles.progressTrack} aria-hidden="true">
                <div
                  className={styles.progressFill}
                  style={{ width: `${Math.round(progressRatio * 100)}%` }}
                />
              </div>
              <div className={styles.hexStream}>{hexCode}</div>
            </div>
          </div>
        )}

        {(phase === 'activating' || phase === 'exiting') && (
          <div className={styles.activationWrapper} role="status" aria-live="assertive">
            <div className={styles.shockwaveRing} aria-hidden="true" />
            <div className={styles.activatedPill}>
              <ShieldCheck size={16} strokeWidth={2.4} aria-hidden="true" />
              <span>SYSTEM ACTIVATED</span>
            </div>
            <h2 className={styles.liveHeadline}>SVASC WEBSITE IS LIVE</h2>
            <p className={styles.liveSubtext}>
              Entering Shree Venkateshwara Arts &amp; Science College Homepage...
            </p>
          </div>
        )}
      </main>

      {/* BOTTOM SYSTEM STRIP */}
      <footer className={styles.bottomTelemetry}>
        <span>SVASC ERODE · EST. 2019</span>
        <span>·</span>
        <span>DIGITAL INAUGURATION PORTAL</span>
      </footer>
    </section>
  );
};

export default LaunchScreen;
