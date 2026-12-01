import React, { ComponentType, lazy } from 'react';

const CHUNK_RELOAD_KEY = 'echamber_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 15_000;

export function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('loading chunk') ||
    msg.includes('expected a javascript-or-wasm module script')
  );
}

/**
 * Wraps React.lazy() so that when a deployment replaces hashed JS chunks
 * while a user still has an older index.html open, the app automatically
 * reloads once (with a short cooldown guard) to fetch the latest bundle.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      const mod = await factory();
      try {
        sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      } catch {
        // Ignore storage errors in restricted contexts
      }
      return mod;
    } catch (error) {
      if (typeof window !== 'undefined' && isChunkLoadError(error)) {
        let canReload = true;
        try {
          const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
          if (Date.now() - lastReload < RELOAD_COOLDOWN_MS) {
            canReload = false;
          } else {
            sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          }
        } catch {
          // Proceed with reload if sessionStorage is unavailable
        }

        if (canReload) {
          window.location.reload();
          // Return a never-resolving promise so ErrorBoundary doesn't flash during reload
          return new Promise<{ default: T }>(() => {});
        }
      }
      throw error;
    }
  });
}
