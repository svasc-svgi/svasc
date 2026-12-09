/**
 * Per-image focal point coordinates tailored to SVASC hero photography so key subjects
 * (students, stage speakers, campus buildings) remain framed on both mobile and desktop.
 */
const HERO_FOCAL_PATTERNS = [
  { test: /cell\.(jpg|jpeg|png)/i, position: '65% 30%' },
  { test: /commities\.(jpg|jpeg|png)/i, position: '52% 52%' },
  { test: /her0\.(jpg|jpeg|png)/i, position: '48% 28%' },
  { test: /hero-seminar/i, position: '72% 58%' },
  { test: /hero-students/i, position: '50% 40%' },
  { test: /hero-service/i, position: '46% 42%' },
  { test: /dji_0595|campus\.(jpg|jpeg)/i, position: '56% 48%' },
  { test: /abouthero/i, position: '50% 62%' },
  { test: /why\.(jpg|jpeg|png)/i, position: '46% 28%' },
  { test: /sporthero/i, position: '60% 35%' },
  { test: /library\.(jpg|jpeg|png)/i, position: '50% 42%' },
  { test: /labhero/i, position: '50% 45%' },
  { test: /hostel/i, position: '50% 55%' },
  { test: /exam hero|exam%20hero/i, position: '50% 42%' },
  { test: /mile\.(jpg|jpeg)|ugpghero|smart\.(jpg|jpeg)|learning\.(jpg|jpeg)|campus1/i, position: '50% 38%' },
  { test: /wec|placement/i, position: '50% 35%' }
];

export const resolveHeroFocusPosition = (imageInput) => {
  const src = typeof imageInput === 'string' ? imageInput : '';
  if (!src) return 'center center';
  for (const entry of HERO_FOCAL_PATTERNS) {
    if (entry.test.test(src)) {
      return entry.position;
    }
  }
  return 'center center';
};
