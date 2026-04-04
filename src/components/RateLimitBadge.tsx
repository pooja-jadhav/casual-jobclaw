"use client";

import { useEffect, useState } from "react";

interface RateLimit {
  service: string;
  callsUsed: number;
  callsRemaining: number;
  nextAvailableAt: string | null;
  isLimited: boolean;
}

export default function RateLimitBadge() {
  const [limits, setLimits] = useState<RateLimit[]>([]);

  useEffect(() => {
    fetchLimits();
    const interval = setInterval(fetchLimits, 30_000);
    return () => clearInterval(interval);
  }, []);

  async function fetchLimits() {
    try {
      const res = await fetch("/api/rate-limit");
      const data = await res.json();
      setLimits(data.limits);
    } catch {
      // Silently fail
    }
  }

  if (limits.length === 0) return null;

  return (
    <div className="flex gap-3">
      {limits.map((limit) => (
        <div
          key={limit.service}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${
            limit.isLimited
              ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
              : limit.callsRemaining === 1
                ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
          }`}
        >
          <span className="capitalize">{limit.service}</span>
          <span>
            {limit.callsRemaining}/2
          </span>
          {limit.isLimited && limit.nextAvailableAt && (
            <span className="text-[10px]">
              (wait {minutesUntil(limit.nextAvailableAt)}m)
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function minutesUntil(isoDate: string): number {
  const diff = new Date(isoDate).getTime() - Date.now();
  return Math.max(1, Math.ceil(diff / 60_000));
}
