import { lazy } from 'react';

const RELOAD_STORAGE_KEY = 'sq_chunk_reload_guard';
const RELOAD_COOLDOWN_MS = 30000;

export function isChunkLoadError(error) {
  if (!error) return false;
  const msg = String(error?.message || error || '').toLowerCase();
  const name = String(error?.name || '').toLowerCase();
  return (
    name === 'chunkloaderror' ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('loading chunk') ||
    msg.includes('unable to preload css')
  );
}

/**
 * Performs at most one controlled page reload per route within RELOAD_COOLDOWN_MS
 * to recover from stale index.html -> missing hashed chunk after a new deployment.
 * Preserves localStorage auth session and current HashRouter route.
 */
export function attemptControlledChunkReload(error) {
  if (typeof window === 'undefined') return false;
  try {
    const currentRoute = window.location.hash || window.location.pathname || '/';
    const raw = sessionStorage.getItem(RELOAD_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    const now = Date.now();

    if (parsed && parsed.route === currentRoute && now - parsed.timestamp < RELOAD_COOLDOWN_MS) {
      return false; // Already reloaded once recently — prevent infinite loop
    }

    sessionStorage.setItem(
      RELOAD_STORAGE_KEY,
      JSON.stringify({ route: currentRoute, timestamp: now, message: String(error?.message || '') })
    );
    window.location.reload();
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Drop-in replacement for React.lazy with transient retry and controlled stale-chunk recovery.
 */
export function lazyWithRetry(importFn) {
  return lazy(async () => {
    try {
      return await importFn();
    } catch (firstErr) {
      if (!isChunkLoadError(firstErr)) {
        throw firstErr;
      }

      // Brief retry for transient network hiccups
      await new Promise((r) => setTimeout(r, 350));
      try {
        return await importFn();
      } catch (secondErr) {
        if (isChunkLoadError(secondErr)) {
          const reloaded = attemptControlledChunkReload(secondErr);
          if (reloaded) {
            // Keep Promise pending briefly while browser reloads
            return new Promise(() => {});
          }
        }
        throw secondErr;
      }
    }
  });
}
