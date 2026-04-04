"use client";

import { useEffect, useState, useCallback } from "react";
import JobCard from "./JobCard";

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

const columns = [
  { key: "new", label: "New", color: "border-blue-400" },
  { key: "interested", label: "Interested", color: "border-purple-400" },
  { key: "applied", label: "Applied", color: "border-yellow-400" },
  { key: "interviewing", label: "Interviewing", color: "border-orange-400" },
  { key: "offer", label: "Offer", color: "border-green-400" },
];

export default function PipelineBoard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState("");
  const [showRejected, setShowRejected] = useState(false);

  const fetchJobs = useCallback(async () => {
    try {
      const res = await fetch("/api/jobs");
      const data = await res.json();
      setJobs(data.jobs || []);
    } catch {
      setMessage("Failed to load jobs");
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  async function handleScan() {
    setScanning(true);
    setMessage("");
    try {
      const res = await fetch("/api/scan", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setMessage(data.message);
        fetchJobs();
      } else {
        setMessage(data.message || data.error);
      }
    } catch {
      setMessage("Scan failed — is OpenClaw running?");
    }
    setScanning(false);
  }

  async function handleStatusChange(id: string, status: string) {
    try {
      await fetch("/api/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      setJobs((prev) =>
        prev.map((j) => (j.id === id ? { ...j, status } : j))
      );
    } catch {
      setMessage("Failed to update status");
    }
  }

  const rejectedJobs = jobs.filter(
    (j) => j.status === "rejected" || j.status === "closed"
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Job Pipeline
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            {jobs.length} jobs tracked
          </p>
        </div>
        <button
          onClick={handleScan}
          disabled={scanning}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
        >
          {scanning ? "Scanning..." : "Scan Gmail"}
        </button>
      </div>

      {message && (
        <div className="mb-4 p-3 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm text-zinc-700 dark:text-zinc-300">
          {message}
        </div>
      )}

      {/* Active pipeline columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {columns.map((col) => {
          const colJobs = jobs.filter((j) => j.status === col.key);
          return (
            <div key={col.key} className="min-w-0">
              <div
                className={`border-t-2 ${col.color} rounded-t-lg bg-zinc-100/50 dark:bg-zinc-800/50 px-3 py-2 mb-2`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    {col.label}
                  </h2>
                  <span className="text-xs text-zinc-400 bg-zinc-200 dark:bg-zinc-700 px-1.5 py-0.5 rounded-full">
                    {colJobs.length}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                {colJobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    onStatusChange={handleStatusChange}
                  />
                ))}
                {colJobs.length === 0 && (
                  <p className="text-xs text-zinc-400 text-center py-4">
                    No jobs
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Rejected / Closed section — separate from main pipeline */}
      {rejectedJobs.length > 0 && (
        <div className="mt-8">
          <button
            onClick={() => setShowRejected(!showRejected)}
            className="flex items-center gap-2 text-sm font-semibold text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
          >
            <span
              className={`transition-transform ${showRejected ? "rotate-90" : ""}`}
            >
              ▶
            </span>
            Rejected / Closed ({rejectedJobs.length})
          </button>

          {showRejected && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rejectedJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
