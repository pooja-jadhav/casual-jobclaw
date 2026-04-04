"use client";

import { useState } from "react";

interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  url: string;
  description: string | null;
  fit_score: number | null;
  status: string;
  created_at: string;
}

interface JobCardProps {
  job: Job;
  onStatusChange?: (id: string, status: string) => void;
}

const statusColors: Record<string, string> = {
  new: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  interested:
    "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  applied:
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  interviewing:
    "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  offer:
    "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  rejected: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  closed: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400",
};

const statuses = [
  "new",
  "interested",
  "applied",
  "interviewing",
  "offer",
  "rejected",
  "closed",
];

const DESC_PREVIEW_LEN = 120;

export default function JobCard({ job, onStatusChange }: JobCardProps) {
  const [expanded, setExpanded] = useState(false);
  const desc = job.description || "";
  const isLong = desc.length > DESC_PREVIEW_LEN;

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {job.title || "Untitled"}
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {job.company}
            {job.location ? ` — ${job.location}` : ""}
          </p>
        </div>
        {job.fit_score !== null && (
          <div
            className={`flex-shrink-0 text-sm font-bold px-2 py-1 rounded ${
              job.fit_score >= 70
                ? "text-green-700 bg-green-50 dark:text-green-400 dark:bg-green-900/20"
                : job.fit_score >= 40
                  ? "text-yellow-700 bg-yellow-50 dark:text-yellow-400 dark:bg-yellow-900/20"
                  : "text-red-700 bg-red-50 dark:text-red-400 dark:bg-red-900/20"
            }`}
          >
            {job.fit_score}%
          </div>
        )}
      </div>

      {desc && (
        <div className="mt-2">
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            {expanded || !isLong ? desc : `${desc.slice(0, DESC_PREVIEW_LEN)}...`}
          </p>
          {isLong && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1"
            >
              {expanded ? "See less" : "See more"}
            </button>
          )}
        </div>
      )}

      <div className="mt-3 flex items-center gap-2">
        <select
          value={job.status}
          onChange={(e) => onStatusChange?.(job.id, e.target.value)}
          className={`text-xs font-medium px-2 py-1 rounded cursor-pointer border-0 ${statusColors[job.status] || statusColors.new}`}
        >
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>

        {job.url && (
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-600 dark:text-blue-400 hover:underline ml-auto"
          >
            View listing
          </a>
        )}
      </div>

      <p className="mt-2 text-xs text-zinc-400">
        {new Date(job.created_at).toLocaleDateString()}
      </p>
    </div>
  );
}
