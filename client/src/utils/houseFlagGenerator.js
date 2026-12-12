const HOUSE_PALETTES = [
    {
        keys: ['warrior', 'red', 'crimson', 'ruby', 'agni', 'fire', 'phoenix', 'spartan'],
        primary: '#b91c1c',
        secondary: '#7f1d1d',
        highlight: '#ef4444',
        accent: '#fbbf24',
        bgTop: '#fff5f5',
        bgBottom: '#fee2e2',
        motto: 'STRENGTH & COURAGE',
        emblem: 'shield',
    },
    {
        keys: ['champion', 'blue', 'sapphire', 'navy', 'royal', 'akash', 'neptune', 'falcon', 'eagle'],
        primary: '#1d4ed8',
        secondary: '#1e3a8a',
        highlight: '#3b82f6',
        accent: '#facc15',
        bgTop: '#f0f7ff',
        bgBottom: '#dbeafe',
        motto: 'HONOUR & VICTORY',
        emblem: 'trophy',
    },
    {
        keys: ['titan', 'green', 'emerald', 'forest', 'prithvi', 'terra', 'lion', 'panther'],
        primary: '#15803d',
        secondary: '#14532d',
        highlight: '#22c55e',
        accent: '#fde047',
        bgTop: '#f0fdf4',
        bgBottom: '#dcfce7',
        motto: 'UNITY & POWER',
        emblem: 'crown',
    },
    {
        keys: ['legacy', 'gold', 'yellow', 'amber', 'saffron', 'surya', 'apollo', 'chola', 'chera', 'pandya', 'pallava'],
        primary: '#0b2c5d',
        secondary: '#061838',
        highlight: '#1e40af',
        accent: '#f59e0b',
        bgTop: '#fefce8',
        bgBottom: '#fef08a',
        motto: 'PRIDE & TRADITION',
        emblem: 'torch',
    },
];

const escapeXml = (str = '') =>
    String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

const pickPalette = (name = '', subtitle = '', index = 0) => {
    const combined = `${name} ${subtitle}`.toLowerCase();
    const matched = HOUSE_PALETTES.find((p) => p.keys.some((k) => combined.includes(k)));
    if (matched) return matched;
    return HOUSE_PALETTES[index % HOUSE_PALETTES.length];
};

const renderEmblem = (emblem, accent) => {
    switch (emblem) {
        case 'trophy':
            return `
                <g transform="translate(455, 198)">
                    <circle cx="0" cy="0" r="62" fill="rgba(255,255,255,0.14)" stroke="${accent}" stroke-width="3.5" />
                    <path d="M-24,-22 H24 V2 C24,18 13,28 0,30 C-13,28 -24,18 -24,2 Z" fill="${accent}" />
                    <path d="M-24,-16 H-38 C-40,0 -32,12 -22,12 M24,-16 H38 C40,0 32,12 22,12" fill="none" stroke="${accent}" stroke-width="4.5" stroke-linecap="round" />
                    <rect x="-5" y="29" width="10" height="14" fill="${accent}" />
                    <rect x="-18" y="43" width="36" height="7" rx="3" fill="${accent}" />
                    <polygon points="0,-16 4,-6 14,-6 6,1 9,11 0,5 -9,11 -6,1 -14,-6 -4,-6" fill="#1e3a8a" />
                </g>
            `;
        case 'crown':
            return `
                <g transform="translate(455, 198)">
                    <circle cx="0" cy="0" r="62" fill="rgba(255,255,255,0.14)" stroke="${accent}" stroke-width="3.5" />
                    <path d="M-34,18 L-28,-16 L-12,2 L0,-24 L12,2 L28,-16 L34,18 Z" fill="${accent}" />
                    <rect x="-34" y="22" width="68" height="9" rx="3" fill="${accent}" />
                    <circle cx="-28" cy="-20" r="4.5" fill="#ffffff" />
                    <circle cx="0" cy="-29" r="5.5" fill="#ffffff" />
                    <circle cx="28" cy="-20" r="4.5" fill="#ffffff" />
                </g>
            `;
        case 'torch':
            return `
                <g transform="translate(455, 198)">
                    <circle cx="0" cy="0" r="62" fill="rgba(255,255,255,0.14)" stroke="${accent}" stroke-width="3.5" />
                    <path d="M0,-40 C13,-24 17,-10 0,0 C-17,-10 -13,-24 0,-40 Z" fill="#fef08a" />
                    <path d="M0,-30 C7,-19 9,-9 0,-2 C-9,-9 -7,-19 0,-30 Z" fill="#f97316" />
                    <path d="M-16,2 H16 L9,14 H-9 Z" fill="${accent}" />
                    <path d="M-7,14 L-4,44 H4 L7,14 Z" fill="${accent}" />
                </g>
            `;
        case 'shield':
        default:
            return `
                <g transform="translate(455, 198)">
                    <circle cx="0" cy="0" r="62" fill="rgba(255,255,255,0.14)" stroke="${accent}" stroke-width="3.5" />
                    <path d="M0,-34 L30,-22 V4 C30,24 14,37 0,43 C-14,37 -30,24 -30,4 V-22 Z" fill="${accent}" />
                    <path d="M0,-24 L20,-15 V3 C20,17 10,27 0,32 C-10,27 -20,17 -20,3 V-15 Z" fill="#7f1d1d" />
                    <polygon points="0,-14 4,-4 14,-4 6,3 9,13 0,7 -9,13 -6,3 -14,-4 -4,-4" fill="#fef08a" />
                </g>
            `;
    }
};

/**
 * Generates an SVG flag data URI styled and named after the sports house.
 */
export const getHouseFlagImage = (house = {}, index = 0) => {
    const palette = pickPalette(house.name, house.subtitle, index);
    const labelText = (house.subtitle || house.name || `House ${index + 1}`).toUpperCase();
    const houseTitleText = (house.name || `HOUSE ${index + 1}`).toUpperCase();

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bgTop}" />
      <stop offset="100%" stop-color="${palette.bgBottom}" />
    </linearGradient>
    <linearGradient id="poleGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#64748b" />
      <stop offset="45%" stop-color="#f8fafc" />
      <stop offset="100%" stop-color="#475569" />
    </linearGradient>
    <linearGradient id="flagWave" x1="0" y1="0" x2="1" y2="0.2">
      <stop offset="0%" stop-color="${palette.primary}" />
      <stop offset="35%" stop-color="${palette.highlight}" />
      <stop offset="68%" stop-color="${palette.secondary}" />
      <stop offset="100%" stop-color="${palette.primary}" />
    </linearGradient>
    <linearGradient id="flagShade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.12" />
      <stop offset="28%" stop-color="#000000" stop-opacity="0.18" />
      <stop offset="56%" stop-color="#ffffff" stop-opacity="0.16" />
      <stop offset="82%" stop-color="#000000" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.08" />
    </linearGradient>
    <filter id="dropShadow" x="-10%" y="-10%" width="130%" height="130%">
      <feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#0f172a" flood-opacity="0.24" />
    </filter>
  </defs>

  <rect width="800" height="500" fill="url(#bgGrad)" />
  <circle cx="670" cy="80" r="190" fill="${palette.accent}" opacity="0.12" />
  <circle cx="140" cy="430" r="160" fill="${palette.primary}" opacity="0.08" />
  <ellipse cx="445" cy="445" rx="235" ry="18" fill="#0f172a" opacity="0.12" />

  <g filter="url(#dropShadow)">
    <!-- Waving House Flag Body -->
    <path d="M188,82 C310,48 430,116 555,82 C618,65 668,72 708,86 L678,208 L712,332 C652,315 588,302 522,324 C404,362 294,296 188,328 Z" fill="url(#flagWave)" />
    <!-- Diagonal House Trim Sash -->
    <path d="M188,108 L701,254 L696,282 L188,136 Z" fill="${palette.accent}" opacity="0.24" />
    <path d="M188,82 C310,48 430,116 555,82 C618,65 668,72 708,86 L678,208 L712,332 C652,315 588,302 522,324 C404,362 294,296 188,328 Z" fill="url(#flagShade)" />
    <!-- Gold Top & Bottom Trim Borders -->
    <path d="M188,82 C310,48 430,116 555,82 C618,65 668,72 708,86" fill="none" stroke="${palette.accent}" stroke-width="6" stroke-linecap="round" />
    <path d="M188,328 C294,296 404,362 522,324 C588,302 652,315 712,332" fill="none" stroke="${palette.accent}" stroke-width="6" stroke-linecap="round" />

    <!-- Emblem & House Banner -->
    ${renderEmblem(palette.emblem, palette.accent)}
    <text x="455" y="298" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="36" font-weight="700" letter-spacing="4" fill="#ffffff">${escapeXml(labelText)}</text>
    <text x="455" y="122" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="700" letter-spacing="3" fill="${palette.accent}">${escapeXml(houseTitleText)} · ${escapeXml(palette.motto)}</text>
  </g>

  <!-- Metallic Flagpole & Gold Finial -->
  <rect x="174" y="64" width="14" height="384" rx="7" fill="url(#poleGrad)" />
  <circle cx="181" cy="54" r="14" fill="${palette.accent}" stroke="#ffffff" stroke-width="2" />
  <rect x="169" y="80" width="24" height="8" rx="4" fill="${palette.accent}" />
  <rect x="169" y="324" width="24" height="8" rx="4" fill="${palette.accent}" />
  <rect x="162" y="442" width="38" height="10" rx="5" fill="#1e293b" />
</svg>`;

    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};
