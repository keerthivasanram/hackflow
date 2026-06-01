/**
 * Tiny localStorage-backed store for mock services. Persisting to localStorage
 * lets the invite → accept → notify flow survive page reloads and the separate
 * accept-login within the same browser. SSR-safe (returns the seed on the server).
 *
 * Source of truth is localStorage — read fresh on each op so cross-"session"
 * mutations (HOD invites, invitee accepts, HOD is notified) stay consistent.
 */
const PREFIX = 'hf_';

export function loadMock<T>(key: string, seed: T): T {
  if (typeof window === 'undefined') return seed;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw == null) {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as T;
  } catch {
    return seed;
  }
}

export function saveMock<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* quota / serialization errors are non-fatal in mock mode */
  }
}
