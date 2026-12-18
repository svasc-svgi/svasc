const MONTHS = [
  { short: 'Jan', full: 'January', aliases: ['jan', 'january'] },
  { short: 'Feb', full: 'February', aliases: ['feb', 'february'] },
  { short: 'Mar', full: 'March', aliases: ['mar', 'march'] },
  { short: 'Apr', full: 'April', aliases: ['apr', 'april'] },
  { short: 'May', full: 'May', aliases: ['may'] },
  { short: 'Jun', full: 'June', aliases: ['jun', 'june'] },
  { short: 'Jul', full: 'July', aliases: ['jul', 'july'] },
  { short: 'Aug', full: 'August', aliases: ['aug', 'august'] },
  { short: 'Sep', full: 'September', aliases: ['sep', 'sept', 'september'] },
  { short: 'Oct', full: 'October', aliases: ['oct', 'october'] },
  { short: 'Nov', full: 'November', aliases: ['nov', 'november'] },
  { short: 'Dec', full: 'December', aliases: ['dec', 'december'] },
];

const MONTH_INDEX = new Map();
MONTHS.forEach((m, idx) => {
  m.aliases.forEach((a) => MONTH_INDEX.set(a, idx));
});

const parseMonthToken = (token) => {
  if (!token) return -1;
  const cleaned = String(token).toLowerCase().replace(/[^a-z]/g, '');
  return MONTH_INDEX.has(cleaned) ? MONTH_INDEX.get(cleaned) : -1;
};

const isValidDay = (day, monthIdx, year) => {
  if (!Number.isInteger(day) || day < 1 || day > 31) return false;
  if (monthIdx < 0 || monthIdx > 11) return false;
  const checkYear = year && year >= 1900 && year <= 2200 ? year : 2024;
  const d = new Date(Date.UTC(checkYear, monthIdx, day));
  return d.getUTCMonth() === monthIdx && d.getUTCDate() === day;
};

const normalizeYear = (raw) => {
  if (!raw) return null;
  const str = String(raw).trim();
  const kMatch = str.match(/^2k(\d{2})$/i);
  if (kMatch) return 2000 + Number(kMatch[1]);
  const num = Number(str);
  if (Number.isInteger(num) && num >= 1900 && num <= 2200) return num;
  return null;
};

const buildResult = (day, monthIdx, year) => {
  if (!isValidDay(day, monthIdx, year)) return null;
  const meta = MONTHS[monthIdx];
  const safeYear = year || null;
  const sortKey = safeYear ? safeYear * 10000 + (monthIdx + 1) * 100 + day : null;
  const display = safeYear ? `${day} ${meta.full} ${safeYear}` : `${day} ${meta.full}`;
  const displayShort = safeYear ? `${day} ${meta.short} ${safeYear}` : `${day} ${meta.short}`;
  const weekday = safeYear
    ? new Date(Date.UTC(safeYear, monthIdx, day)).toLocaleDateString('en-US', {
        weekday: 'long',
        timeZone: 'UTC',
      })
    : '';

  return {
    day,
    monthIndex: monthIdx,
    monthShort: meta.short,
    monthFull: meta.full,
    year: safeYear,
    weekday,
    sortKey,
    display,
    displayShort,
  };
};

/**
 * Timezone-safe publication date parser.
 * Never falls back to Date.now() or invents missing year/day/month values.
 */
export const parseDateParts = (raw) => {
  if (raw === null || raw === undefined) return null;

  if (raw instanceof Date) {
    if (isNaN(raw.getTime())) return null;
    return buildResult(raw.getUTCDate(), raw.getUTCMonth(), raw.getUTCFullYear());
  }

  const str = String(raw).trim();
  if (!str) return null;

  // 1. ISO date-only or ISO timestamp: YYYY-MM-DD or YYYY-MM-DDTHH:...
  const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    return buildResult(Number(isoMatch[3]), Number(isoMatch[2]) - 1, Number(isoMatch[1]));
  }

  // 2. DD.MM.YYYY / DD/MM/YYYY / DD-MM-YYYY
  const dmyNumMatch = str.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})\b/);
  if (dmyNumMatch) {
    return buildResult(Number(dmyNumMatch[1]), Number(dmyNumMatch[2]) - 1, Number(dmyNumMatch[3]));
  }

  // Normalize ordinal suffixes, dots, commas (handles "Sep. 24, 2026", "17 July 2026 , Chemistry Department")
  const normalized = str
    .replace(/(\d{1,2})(st|nd|rd|th)\b/gi, '$1')
    .replace(/\./g, ' ')
    .replace(/\s*,\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 3. "25 May 2026" or "25 May"
  const dmyMatch = normalized.match(/^(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}|2[kK]\d{2}))?\b/);
  if (dmyMatch) {
    const mIdx = parseMonthToken(dmyMatch[2]);
    if (mIdx !== -1) {
      return buildResult(Number(dmyMatch[1]), mIdx, normalizeYear(dmyMatch[3]));
    }
  }

  // 4. "May 25 2026" or "October 27"
  const mdyMatch = normalized.match(/^([A-Za-z]+)\s+(\d{1,2})(?:\s+(\d{4}|2[kK]\d{2}))?\b/);
  if (mdyMatch) {
    const mIdx = parseMonthToken(mdyMatch[1]);
    if (mIdx !== -1) {
      return buildResult(Number(mdyMatch[2]), mIdx, normalizeYear(mdyMatch[3]));
    }
  }

  return null;
};

export const formatDisplayDate = (raw) => {
  const parsed = parseDateParts(raw);
  return parsed ? parsed.display : '';
};

export const formatEventDateSafe = (raw, withWeekday = true) => {
  if (!raw) return '';
  const parsed = parseDateParts(raw);
  if (!parsed) return String(raw).trim();
  if (withWeekday && parsed.weekday) {
    return `${parsed.display} • ${parsed.weekday}`;
  }
  return parsed.display;
};

export const extractBlogDateFields = (item) => {
  if (!item) return { day: null, month: '', year: null, dateDisplay: '', sortKey: null };

  // Authoritative publication date always takes priority over createdAt or legacy day/month
  const parsed = parseDateParts(item.publishedDate || item.date);
  if (parsed) {
    return {
      day: parsed.day,
      month: parsed.monthShort,
      year: parsed.year,
      dateDisplay: parsed.display,
      sortKey: parsed.sortKey,
    };
  }

  // Explicit day/month stored on dedicated HomeBlog entry without a full date string
  if (item.day !== undefined && item.day !== null && item.month) {
    const parsedYear = normalizeYear(item.year);
    const mIdx = parseMonthToken(item.month);
    const fromParts = mIdx !== -1 ? buildResult(Number(item.day), mIdx, parsedYear) : null;
    if (fromParts) {
      return {
        day: fromParts.day,
        month: fromParts.monthShort,
        year: fromParts.year,
        dateDisplay: fromParts.display,
        sortKey: fromParts.sortKey,
      };
    }
    return {
      day: Number(item.day) || String(item.day).trim() || null,
      month: String(item.month).trim(),
      year: parsedYear,
      dateDisplay: [String(item.day).trim(), String(item.month).trim(), parsedYear].filter(Boolean).join(' '),
      sortKey: null,
    };
  }

  return { day: null, month: '', year: null, dateDisplay: '', sortKey: null };
};

export const getPublicationSortKey = (item) => {
  if (!item) return null;
  if (typeof item.sortKey === 'number') return item.sortKey;
  return extractBlogDateFields(item).sortKey;
};

export const sortByPublicationDateDesc = (items) => {
  return [...items].sort((a, b) => {
    const keyA = getPublicationSortKey(a);
    const keyB = getPublicationSortKey(b);
    if (keyA !== null && keyB !== null && keyA !== keyB) return keyB - keyA;
    if (keyA !== null && keyB === null) return -1;
    if (keyA === null && keyB !== null) return 1;
    const orderA = Number.isFinite(Number(a?.order)) ? Number(a.order) : Number.MAX_SAFE_INTEGER;
    const orderB = Number.isFinite(Number(b?.order)) ? Number(b.order) : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return String(a?.title || '').localeCompare(String(b?.title || ''));
  });
};
