"use client";

import { useEffect, useState } from "react";
import RateLimitBadge from "@/components/RateLimitBadge";

interface Profile {
  resume_text: string;
  cover_letters: string;
  drive_folder_path: string;
  preferences: string;
}

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile>({
    resume_text: "",
    cover_letters: "[]",
    drive_folder_path: "",
    preferences: "{}",
  });
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState("");
  const [preferences, setPreferences] = useState({
    desired_roles: "",
    locations: "",
    min_salary: "",
  });

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d.profile) {
          setProfile(d.profile);
          try {
            const prefs = JSON.parse(d.profile.preferences || "{}");
            setPreferences({
              desired_roles: prefs.desired_roles || "",
              locations: prefs.locations || "",
              min_salary: prefs.min_salary || "",
            });
          } catch {
            // Invalid JSON, use defaults
          }
        }
      });
  }, []);

  async function handleSave() {
    setSaving(true);
    setMessage("");
    try {
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume_text: profile.resume_text,
          cover_letters: profile.cover_letters,
          drive_folder_path: profile.drive_folder_path,
          preferences: JSON.stringify(preferences),
        }),
      });
      setMessage("Settings saved!");
    } catch {
      setMessage("Failed to save");
    }
    setSaving(false);
  }

  async function handleDriveSync() {
    setSyncing(true);
    setMessage("");
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_drive" }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(
          `Drive sync complete! Resume: ${data.resumeFound ? "found" : "not found"}, Cover letters: ${data.coverLettersCount}`
        );
        // Refresh profile
        const profileRes = await fetch("/api/profile");
        const profileData = await profileRes.json();
        if (profileData.profile) setProfile(profileData.profile);
      } else {
        setMessage(data.error || "Sync failed");
      }
    } catch {
      setMessage("Drive sync failed — is OpenClaw running?");
    }
    setSyncing(false);
  }

  const coverLetters = (() => {
    try {
      return JSON.parse(profile.cover_letters || "[]") as {
        filename: string;
        text: string;
      }[];
    } catch {
      return [];
    }
  })();

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
          Settings
        </h1>
        <RateLimitBadge />
      </div>

      {message && (
        <div className="mb-4 p-3 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm text-zinc-700 dark:text-zinc-300">
          {message}
        </div>
      )}

      <div className="space-y-6">
        {/* Google Drive Sync */}
        <section className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
            Google Drive
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Drive folder path (containing resume + cover letters)
              </label>
              <input
                type="text"
                value={profile.drive_folder_path || ""}
                onChange={(e) =>
                  setProfile({ ...profile, drive_folder_path: e.target.value })
                }
                placeholder="e.g., Job Search/Documents"
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm"
              />
            </div>
            <button
              onClick={handleDriveSync}
              disabled={syncing || !profile.drive_folder_path}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 text-sm font-medium transition-colors"
            >
              {syncing ? "Syncing..." : "Sync from Drive"}
            </button>
          </div>
        </section>

        {/* Resume */}
        <section className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
            Resume
          </h2>
          <textarea
            value={profile.resume_text || ""}
            onChange={(e) =>
              setProfile({ ...profile, resume_text: e.target.value })
            }
            placeholder="Paste your resume text here, or sync from Google Drive above..."
            rows={10}
            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm font-mono resize-y"
          />
        </section>

        {/* Cover Letters */}
        <section className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
            Cover Letters
            {coverLetters.length > 0 && (
              <span className="text-sm font-normal text-zinc-500 ml-2">
                ({coverLetters.length} synced)
              </span>
            )}
          </h2>
          {coverLetters.length > 0 ? (
            <ul className="space-y-2">
              {coverLetters.map((cl, i) => (
                <li
                  key={i}
                  className="text-sm text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800 rounded p-3"
                >
                  <span className="font-medium">{cl.filename}</span>
                  <p className="mt-1 text-xs text-zinc-400 truncate">
                    {cl.text?.slice(0, 100)}...
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">
              No cover letters found. Sync from Google Drive to import them.
            </p>
          )}
        </section>

        {/* Preferences */}
        <section className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
            Preferences
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Desired roles (comma-separated)
              </label>
              <input
                type="text"
                value={preferences.desired_roles}
                onChange={(e) =>
                  setPreferences({
                    ...preferences,
                    desired_roles: e.target.value,
                  })
                }
                placeholder="e.g., Senior Software Engineer, Staff Engineer, Tech Lead"
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Preferred locations (comma-separated)
              </label>
              <input
                type="text"
                value={preferences.locations}
                onChange={(e) =>
                  setPreferences({
                    ...preferences,
                    locations: e.target.value,
                  })
                }
                placeholder="e.g., Remote, San Francisco, New York"
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Minimum salary
              </label>
              <input
                type="text"
                value={preferences.min_salary}
                onChange={(e) =>
                  setPreferences({
                    ...preferences,
                    min_salary: e.target.value,
                  })
                }
                placeholder="e.g., $150,000"
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm"
              />
            </div>
          </div>
        </section>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium transition-colors"
        >
          {saving ? "Saving..." : "Save All Settings"}
        </button>
      </div>
    </div>
  );
}
