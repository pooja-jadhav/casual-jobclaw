import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { chat } from "@/lib/ollama";

export async function POST(req: NextRequest) {
  const { jobId, action, answer, history } = await req.json();

  if (action === "generate") {
    // Generate a new interview question based on the job description
    if (!jobId) {
      return NextResponse.json(
        { error: "jobId is required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const job = db.prepare("SELECT * FROM jobs WHERE id = ?").get(jobId) as {
      title: string;
      company: string;
      description: string;
    } | undefined;

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    const questionType =
      (await req.json().catch(() => ({}))) as { type?: string };
    const type = questionType.type || "system_design";

    const prompt =
      type === "coding"
        ? `You are a technical interviewer for the role of ${job.title} at ${job.company}. Based on this job description, ask ONE coding question that tests skills relevant to this role. Be specific and practical. Just ask the question, nothing else.

Job Description: ${job.description || "Not available"}`
        : `You are a technical interviewer for the role of ${job.title} at ${job.company}. Based on this job description, ask ONE system design question that tests skills relevant to this role. Be specific and practical. Just ask the question, nothing else.

Job Description: ${job.description || "Not available"}`;

    try {
      const question = await chat([{ role: "user", content: prompt }]);
      return NextResponse.json({ question });
    } catch (error) {
      const err = error as Error;
      return NextResponse.json(
        { error: "Failed to generate question: " + err.message },
        { status: 500 }
      );
    }
  }

  if (action === "evaluate") {
    // Evaluate the user's answer
    if (!answer) {
      return NextResponse.json(
        { error: "answer is required" },
        { status: 400 }
      );
    }

    const messages = [
      ...(history || []),
      { role: "user", content: answer },
      {
        role: "user",
        content:
          "Now evaluate my answer. Score it 1-10, highlight strengths, identify gaps, and suggest improvements. Be constructive and specific.",
      },
    ];

    try {
      const evaluation = await chat(messages);
      return NextResponse.json({ evaluation });
    } catch (error) {
      const err = error as Error;
      return NextResponse.json(
        { error: "Failed to evaluate: " + err.message },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
