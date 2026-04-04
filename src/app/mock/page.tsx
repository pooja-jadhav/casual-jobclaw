"use client";

import { useEffect, useState } from "react";

interface Job {
  id: string;
  title: string;
  company: string;
  description: string;
}

interface Message {
  role: string;
  content: string;
}

export default function MockPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState("");
  const [questionType, setQuestionType] = useState<
    "system_design" | "coding"
  >("system_design");
  const [messages, setMessages] = useState<Message[]>([]);
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/jobs")
      .then((r) => r.json())
      .then((d) => setJobs(d.jobs || []));
  }, []);

  async function generateQuestion() {
    if (!selectedJob) return;
    setLoading(true);
    setMessages([]);

    try {
      const res = await fetch("/api/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: selectedJob,
          action: "generate",
          type: questionType,
        }),
      });
      const data = await res.json();
      if (data.question) {
        setMessages([{ role: "assistant", content: data.question }]);
      } else {
        setMessages([
          { role: "assistant", content: data.error || "Failed to generate question" },
        ]);
      }
    } catch {
      setMessages([
        { role: "assistant", content: "Error: Is Ollama running?" },
      ]);
    }
    setLoading(false);
  }

  async function submitAnswer() {
    if (!answer.trim()) return;
    setLoading(true);

    const newMessages = [...messages, { role: "user", content: answer }];
    setMessages(newMessages);
    setAnswer("");

    try {
      const res = await fetch("/api/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "evaluate",
          answer,
          history: messages,
        }),
      });
      const data = await res.json();
      if (data.evaluation) {
        setMessages([
          ...newMessages,
          { role: "assistant", content: data.evaluation },
        ]);
      }
    } catch {
      setMessages([
        ...newMessages,
        { role: "assistant", content: "Error evaluating answer" },
      ]);
    }
    setLoading(false);
  }

  const selectedJobData = jobs.find((j) => j.id === selectedJob);

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-6">
        Mock Interview
      </h1>

      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-6 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Select a job
            </label>
            <select
              value={selectedJob}
              onChange={(e) => setSelectedJob(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm"
            >
              <option value="">Choose a job...</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} — {j.company}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Question type
            </label>
            <select
              value={questionType}
              onChange={(e) =>
                setQuestionType(
                  e.target.value as "system_design" | "coding"
                )
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm"
            >
              <option value="system_design">System Design</option>
              <option value="coding">Coding</option>
            </select>
          </div>
        </div>

        {selectedJobData && !selectedJobData.description && (
          <p className="mt-3 text-xs text-yellow-600 dark:text-yellow-400">
            This job has no description yet. Questions will be based on the title only.
          </p>
        )}

        <button
          onClick={generateQuestion}
          disabled={!selectedJob || loading}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium transition-colors"
        >
          {loading && messages.length === 0
            ? "Generating..."
            : "Generate Question"}
        </button>
      </div>

      {messages.length > 0 && (
        <div className="space-y-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`rounded-lg p-4 ${
                msg.role === "assistant"
                  ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                  : "bg-blue-50 dark:bg-blue-900/20 text-zinc-900 dark:text-zinc-100 ml-8"
              }`}
            >
              <p className="text-xs font-medium text-zinc-500 mb-1">
                {msg.role === "assistant" ? "Interviewer" : "You"}
              </p>
              <div className="text-sm whitespace-pre-wrap">{msg.content}</div>
            </div>
          ))}

          {messages.length > 0 &&
            messages[messages.length - 1].role === "assistant" && (
              <div className="flex gap-2">
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your answer..."
                  rows={4}
                  className="flex-1 px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={submitAnswer}
                  disabled={!answer.trim() || loading}
                  className="self-end px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm font-medium transition-colors"
                >
                  {loading ? "..." : "Submit"}
                </button>
              </div>
            )}
        </div>
      )}
    </div>
  );
}
