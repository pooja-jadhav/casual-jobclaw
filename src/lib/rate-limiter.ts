import { getDb } from "./db";

const MAX_CALLS = 2;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export type Service = "gmail" | "linkedin";

interface RateLimitStatus {
  service: Service;
  callsUsed: number;
  callsRemaining: number;
  nextAvailableAt: string | null; // ISO timestamp or null if available now
  isLimited: boolean;
}

export function checkRateLimit(service: Service): RateLimitStatus {
  const db = getDb();
  const windowStart = new Date(Date.now() - WINDOW_MS).toISOString();

  const rows = db
    .prepare(
      "SELECT called_at FROM rate_limits WHERE service = ? AND called_at > ? ORDER BY called_at ASC"
    )
    .all(service, windowStart) as { called_at: string }[];

  const callsUsed = rows.length;
  const callsRemaining = Math.max(0, MAX_CALLS - callsUsed);
  const isLimited = callsUsed >= MAX_CALLS;

  let nextAvailableAt: string | null = null;
  if (isLimited && rows.length > 0) {
    const oldestCall = new Date(rows[0].called_at);
    nextAvailableAt = new Date(oldestCall.getTime() + WINDOW_MS).toISOString();
  }

  return { service, callsUsed, callsRemaining, nextAvailableAt, isLimited };
}

export function recordCall(service: Service): void {
  const db = getDb();
  db.prepare("INSERT INTO rate_limits (service) VALUES (?)").run(service);

  // Clean up old entries (older than 1 hour)
  const cutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  db.prepare("DELETE FROM rate_limits WHERE called_at < ?").run(cutoff);
}

export function getAllRateLimits(): RateLimitStatus[] {
  return [checkRateLimit("gmail"), checkRateLimit("linkedin")];
}
