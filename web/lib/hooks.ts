'use client';
import { useSyncExternalStore } from 'react';

/**
 * Small hooks that read browser-only values without "setState in an effect".
 * Each one renders the server value first (so hydration matches) and the real value right after.
 */

const noSubscribe = () => () => {};

/** false on the server and during hydration, true afterwards. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}

/** A value that exists only in the browser. `read` must return a primitive (or the same object) each time. */
export function useClientValue<T>(read: () => T, server: T): T {
  return useSyncExternalStore(noSubscribe, read, () => server);
}

/** Live result of a CSS media query; `server` until hydrated. */
export function useMediaQuery(query: string, server = false): boolean {
  return useSyncExternalStore(
    cb => {
      const q = matchMedia(query);
      q.addEventListener('change', cb);
      return () => q.removeEventListener('change', cb);
    },
    () => matchMedia(query).matches,
    () => server
  );
}

export function useReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}

/* ---------- storage ---------- */

const STORAGE_EVENT = 'hairt-storage';
type Area = 'local' | 'session';
const area = (a: Area): Storage | null => {
  try { return a === 'local' ? localStorage : sessionStorage; } catch { return null; }
};
function subscribeStorage(cb: () => void) {
  window.addEventListener('storage', cb);
  window.addEventListener(STORAGE_EVENT, cb);
  return () => { window.removeEventListener('storage', cb); window.removeEventListener(STORAGE_EVENT, cb); };
}

/** Raw string stored under `key` (null if missing, blocked, or on the server). Updates when `writeStorage` changes it. */
export function useStorage(key: string | null, where: Area = 'local'): string | null {
  return useSyncExternalStore(
    subscribeStorage,
    () => (key ? area(where)?.getItem(key) ?? null : null),
    () => null
  );
}

export function writeStorage(key: string, value: string | null, where: Area = 'local') {
  const s = area(where);
  if (!s) return;
  try {
    if (value === null) s.removeItem(key); else s.setItem(key, value);
  } catch { /* full or blocked */ }
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

export function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

/* ---------- clock ---------- */

/** Current time rounded down to `stepMs`, ticking every `stepMs`; null until hydrated. */
export function useNow(stepMs = 1000): number | null {
  return useSyncExternalStore(
    cb => { const id = setInterval(cb, stepMs); return () => clearInterval(id); },
    () => Math.floor(Date.now() / stepMs) * stepMs,
    () => null
  );
}
