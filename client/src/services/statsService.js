import apiClient from './apiClient';

let hasRecordedHomeVisitInLoad = false;
let homeVisitPromise = null;
let getStatsPromise = null;
let latestStats = null;

export const formatStatsDate = (value) => {
  if (!value) return '—';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(dt);
};

export const formatVisitorCount = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return '—';
  return num.toLocaleString('en-US');
};

export const getLatestCachedStats = () => latestStats;

const emitStatsUpdate = (stats) => {
  if (!stats || typeof stats.totalVisitors !== 'number') return;
  latestStats = stats;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('svasc:stats-updated', { detail: stats }));
  }
};

export const getVisitorStats = async () => {
  if (getStatsPromise) return getStatsPromise;

  getStatsPromise = apiClient
    .get(`/visitors?t=${Date.now()}`)
    .then((res) => {
      const data = res?.data ?? res;
      if (data && typeof data.totalVisitors === 'number') {
        emitStatsUpdate(data);
        return data;
      }
      return latestStats;
    })
    .catch(() => latestStats)
    .finally(() => {
      getStatsPromise = null;
    });

  return getStatsPromise;
};

export const recordHomeVisitOnce = async () => {
  if (hasRecordedHomeVisitInLoad && homeVisitPromise) {
    return homeVisitPromise;
  }
  if (hasRecordedHomeVisitInLoad) {
    return latestStats;
  }

  hasRecordedHomeVisitInLoad = true;
  homeVisitPromise = apiClient
    .post('/visitors/visit', { page: '/' })
    .then((res) => {
      const data = res?.data ?? res;
      if (data && typeof data.totalVisitors === 'number') {
        emitStatsUpdate(data);
        return data;
      }
      return latestStats;
    })
    .catch(() => getVisitorStats());

  return homeVisitPromise;
};
