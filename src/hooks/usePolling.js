import { useEffect, useRef } from 'react';

const isHidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';

/**
 * Runs `callback` every `intervalMs` while the tab is visible.
 * Ticks are skipped while the page is hidden; when it becomes visible again and the last run is
 * older than the interval, it runs right away so data is fresh. The latest callback is always used,
 * so callers do not need to memoize it.
 */
export default function usePolling(callback, intervalMs, { immediate = true, enabled = true } = {}) {
  const saved = useRef(callback);
  saved.current = callback;

  useEffect(() => {
    if (!enabled) return undefined;
    let lastRun = 0;
    const run = () => {
      lastRun = Date.now();
      saved.current();
    };
    const tick = () => {
      if (!isHidden()) run();
    };
    const onVisible = () => {
      if (!isHidden() && Date.now() - lastRun >= intervalMs) run();
    };

    if (immediate) run();
    const id = setInterval(tick, intervalMs);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [intervalMs, immediate, enabled]);
}
