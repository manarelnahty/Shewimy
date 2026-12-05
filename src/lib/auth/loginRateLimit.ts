/**
 * Simple in-memory login throttle: MAX_FAILED_ATTEMPTS failures per key within WINDOW_MS
 * locks that key out until the window expires. Resets on success.
 *
 * Note: in-memory => per server instance. For multi-instance/serverless deployments
 * back this with a shared store (Redis / Upstash).
 */

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

interface AttemptRecord {
  count: number;
  windowStartedAt: number;
}

const attemptsByKey = new Map<string, AttemptRecord>();

function pruneExpired(now: number): void {
  for (const [key, record] of attemptsByKey) {
    if (now - record.windowStartedAt > WINDOW_MS) attemptsByKey.delete(key);
  }
}

/** Returns seconds to wait if the key is locked out, otherwise 0. */
export function getLockoutSeconds(key: string): number {
  const now = Date.now();
  pruneExpired(now);
  const record = attemptsByKey.get(key);
  if (!record || record.count < MAX_FAILED_ATTEMPTS) return 0;
  return Math.ceil((record.windowStartedAt + WINDOW_MS - now) / 1000);
}

export function registerFailedAttempt(key: string): void {
  const now = Date.now();
  const record = attemptsByKey.get(key);
  if (!record || now - record.windowStartedAt > WINDOW_MS) {
    attemptsByKey.set(key, { count: 1, windowStartedAt: now });
    return;
  }
  record.count += 1;
}

export function clearAttempts(key: string): void {
  attemptsByKey.delete(key);
}
