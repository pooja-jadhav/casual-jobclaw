import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkRateLimit, recordCall } from "@/lib/rate-limiter";
import { runOpenClawAgent } from "@/lib/openclaw";

export async function POST(req: NextRequest) {
  const { jobId } = await req.json();

  if (!jobId) {
    return NextResponse.json({ error: "jobId is required" }, { status: 400 });
  }

  // Check rate limit
  const limit = checkRateLimit("linkedin");
  if (limit.isLimited) {
    return NextResponse.json(
      {
        error: "Rate limited",
        nextAvailableAt: limit.nextAvailableAt,
        message: `LinkedIn rate limit reached (${limit.callsUsed}/2 in last 15 min). Try again after ${limit.nextAvailableAt}`,
      },
      { status: 429 }
    );
  }

  const db = getDb();
  const job = db.prepare("SELECT * FROM jobs WHERE id = ?").get(jobId) as {
    id: string;
    url: string;
  } | undefined;

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  if (!job.url) {
    return NextResponse.json(
      { error: "Job has no URL to scrape" },
      { status: 400 }
    );
  }

  try {
    recordCall("linkedin");

    // Use OpenClaw agent to scrape the LinkedIn job page
    const result = runOpenClawAgent(
      `Use the jobclaw-linkedin skill to scrape this LinkedIn job page and return the full job description as JSON: ${job.url}`
    );

    let scraped: { description?: string };
    try {
      scraped = JSON.parse(result);
    } catch {
      // If the result isn't valid JSON, treat the whole response as the description
      scraped = { description: result };
    }

    if (scraped.description) {
      db.prepare(
        "UPDATE jobs SET description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
      ).run(scraped.description, jobId);
    }

    return NextResponse.json({
      message: "Scrape complete",
      description: scraped.description,
      rateLimit: checkRateLimit("linkedin"),
    });
  } catch (error) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Scrape failed: " + err.message },
      { status: 500 }
    );
  }
}
