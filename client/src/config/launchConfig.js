/**
 * Toggle `enabled` to `false` (or set `VITE_ENABLE_LAUNCH_SCREEN=false` in env)
 * after the official college launch event to send visitors directly to the homepage.
 */
export const LAUNCH_SCREEN_CONFIG = {
  enabled: import.meta.env.VITE_ENABLE_LAUNCH_SCREEN !== 'false',
  countdownSeconds: 10,
  activationDurationMs: 2100,
  exitTransitionMs: 420,
  sessionStorageKey: 'svasc_official_launch_done_v1',
};

export const shouldShowLaunchScreen = () => {
  if (!LAUNCH_SCREEN_CONFIG.enabled) return false;
  if (typeof window === 'undefined') return false;

  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('launch') === '1' || params.get('replay-launch') === '1') {
      sessionStorage.removeItem(LAUNCH_SCREEN_CONFIG.sessionStorageKey);
      return true;
    }
    if (params.get('skip-launch') === '1') {
      sessionStorage.setItem(LAUNCH_SCREEN_CONFIG.sessionStorageKey, '1');
      return false;
    }
    return sessionStorage.getItem(LAUNCH_SCREEN_CONFIG.sessionStorageKey) !== '1';
  } catch {
    return false;
  }
};

export const markLaunchScreenCompleted = () => {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(LAUNCH_SCREEN_CONFIG.sessionStorageKey, '1');
    const url = new URL(window.location.href);
    if (url.searchParams.has('launch') || url.searchParams.has('replay-launch')) {
      url.searchParams.delete('launch');
      url.searchParams.delete('replay-launch');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
  } catch {
    // Ignore storage restrictions in private modes
  }
};
