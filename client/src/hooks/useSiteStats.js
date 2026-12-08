import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  formatStatsDate,
  formatVisitorCount,
  getLatestCachedStats,
  getVisitorStats,
} from '../services/statsService';

/**
 * Subscribes to global visitor count and last-updated date updates without
 * recording extra page visits on internal navigation.
 */
export const useSiteStats = () => {
  const [siteStats, setSiteStats] = useState(() => getLatestCachedStats());
  const location = useLocation();

  useEffect(() => {
    let active = true;

    const handleStatsUpdated = (event) => {
      if (active && event?.detail) {
        setSiteStats(event.detail);
      }
    };

    window.addEventListener('svasc:stats-updated', handleStatsUpdated);

    const cached = getLatestCachedStats();
    if (cached) {
      setSiteStats(cached);
    } else if (location.pathname !== '/') {
      getVisitorStats();
    } else {
      const fallbackTimer = setTimeout(() => {
        if (active && !getLatestCachedStats()) {
          getVisitorStats();
        }
      }, 3500);
      return () => {
        active = false;
        clearTimeout(fallbackTimer);
        window.removeEventListener('svasc:stats-updated', handleStatsUpdated);
      };
    }

    return () => {
      active = false;
      window.removeEventListener('svasc:stats-updated', handleStatsUpdated);
    };
  }, [location.pathname]);

  return {
    lastUpdatedText: formatStatsDate(siteStats?.lastUpdatedAt),
    totalVisitorsText: formatVisitorCount(siteStats?.totalVisitors),
  };
};
