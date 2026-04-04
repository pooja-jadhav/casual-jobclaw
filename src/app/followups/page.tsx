"use client";

import { useEffect, useState } from "react";
import RateLimitBadge from "@/components/RateLimitBadge";

interface Job {
  id: string;
  title: string;
  company: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export default function FollowupsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [tracking, setTracking] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/jobs")
      .then((r) => r.json())
      .then((d) => {
        const allJobs = d.jobs || [];
        // Show jobs that are applied but haven't been updated in 7+ days
        const stale = allJobs.filter((j: Job) => {
          if (j.status !== "applied") return false;
          const daysSince =
            (Date.now() - new Date(j.updated_at).getTime()) /
            (1000 * 60 * 60 * 24);
          return daysSince >= 7;
        });
        setJobs(stale);
      });
  }, []);

  async function handleTrack() {
    setTracking(true);
    setMessage("");
    try {
      const res = await fetch("/api/track", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setMessage(
          `Found ${(data.emailResponses || []).length} email responses, ${(data.linkedinMessages || []).length} LinkedIn messages`
        );
      } else {
        setMessage(data.error);
      }
    } catch {
      setMessage("Tracking failed — is OpenClaw running?");
    }
    setTracking(false);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Follow-ups
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Applications with no response for 7+ days
          </p>
        </div>
        <div className="flex items-center gap-4">
          <RateLimitBadge />
          <button
            onClick={handleTrack}
            disabled={tracking}
            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 text-sm font-medium transition-colors"
          >
            {tracking ? "Checking..." : "Check Responses"}
          </button>
        </div>
      </div>

      {message && (
        <div className="mb-4 p-3 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm text-zinc-700 dark:text-zinc-300">
          {message}
        </div>
      )}

      {jobs.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-zinc-500 text-lg">No follow-ups needed</p>
          <p className="text-zinc-400 text-sm mt-2">
            All your applications either have responses or were sent less than 7
            days ago.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => {
            const daysSince = Math.floor(
              (Date.now() - new Date(job.updated_at).getTime()) /
                (1000 * 60 * 60 * 24)
            );
            return (
              <div
                key={job.id}
                className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 flex items-center justify-between"
              >
                <div>
                  <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {job.title}
                  </h3>
                  <p className="text-sm text-zinc-500">{job.company}</p>
                </div>
                <div className="text-right">
                  <span className="text-sm font-medium text-red-600 dark:text-red-400">
                    {daysSince} days ago
                  </span>
                  <p className="text-xs text-zinc-400">No response</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
