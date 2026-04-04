"use client";

import { useEffect, useState } from "react";
import JobCard from "@/components/JobCard";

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

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filter, setFilter] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "score">("date");

  useEffect(() => {
    fetch("/api/jobs")
      .then((r) => r.json())
      .then((d) => setJobs(d.jobs || []));
  }, []);

  const filtered = jobs
    .filter(
      (j) =>
        !filter ||
        j.title.toLowerCase().includes(filter.toLowerCase()) ||
        j.company.toLowerCase().includes(filter.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "score") {
        return (b.fit_score || 0) - (a.fit_score || 0);
      }
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });

  async function handleStatusChange(id: string, status: string) {
    await fetch("/api/jobs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    setJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, status } : j))
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-6">
        All Jobs
      </h1>

      <div className="flex gap-4 mb-6">
        <input
          type="text"
          placeholder="Filter by title or company..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="flex-1 px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "date" | "score")}
          className="px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 text-sm"
        >
          <option value="date">Sort by Date</option>
          <option value="score">Sort by Fit Score</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            onStatusChange={handleStatusChange}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="text-center text-zinc-500 py-12">
          No jobs found. Scan your Gmail to get started.
        </p>
      )}
    </div>
  );
}
