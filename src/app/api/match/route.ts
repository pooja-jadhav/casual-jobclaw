import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { matchJob } from "@/lib/job-matcher";

export async function POST(req: NextRequest) {
  const { jobId } = await req.json();

  if (!jobId) {
    return NextResponse.json({ error: "jobId is required" }, { status: 400 });
  }

  const db = getDb();

  const job = db.prepare("SELECT * FROM jobs WHERE id = ?").get(jobId) as {
    id: string;
    description: string;
  } | undefined;

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  if (!job.description) {
    return NextResponse.json(
      { error: "Job has no description. Scrape it first." },
      { status: 400 }
    );
  }

  const profile = db.prepare("SELECT * FROM profile WHERE id = 1").get() as {
    resume_text: string;
    cover_letters: string;
    preferences: string;
  };

  if (!profile.resume_text) {
    return NextResponse.json(
      { error: "No resume found. Upload or sync from Drive first." },
      { status: 400 }
    );
  }

  try {
    const result = await matchJob(
      job.description,
      profile.resume_text,
      profile.cover_letters || "[]",
      profile.preferences || "{}"
    );

    db.prepare(
      "UPDATE jobs SET fit_score = ?, fit_reasoning = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
    ).run(result.score, JSON.stringify(result), jobId);

    return NextResponse.json({ match: result });
  } catch (error) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Matching failed: " + err.message },
      { status: 500 }
    );
  }
}
