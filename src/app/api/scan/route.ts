import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkRateLimit, recordCall } from "@/lib/rate-limiter";
import { runGogCommand } from "@/lib/openclaw";
import { parseJobAlertEmail } from "@/lib/email-parser";
import { v4 as uuid } from "uuid";

export async function POST() {
  // Check rate limit
  const limit = checkRateLimit("gmail");
  if (limit.isLimited) {
    return NextResponse.json(
      {
        error: "Rate limited",
        nextAvailableAt: limit.nextAvailableAt,
        message: `Gmail rate limit reached (${limit.callsUsed}/2 in last 15 min). Try again after ${limit.nextAvailableAt}`,
      },
      { status: 429 }
    );
  }

  try {
    // Record the call
    recordCall("gmail");

    // Search for job alert emails from the last 7 days
    const searchResult = runGogCommand(
      `gmail search 'newer_than:7d (subject:"job alert" OR subject:"Your job alert for" OR subject:"new jobs" OR subject:"jobs for you" OR from:jobalerts-noreply@linkedin.com OR from:jobs-noreply@linkedin.com OR from:jobalerts-noreply@indeed.com)' --max 10 --json`
    );

    let emails: { id: string; subject: string; snippet: string }[];
    try {
      emails = JSON.parse(searchResult);
    } catch {
      return NextResponse.json(
        { error: "Failed to parse Gmail response", raw: searchResult },
        { status: 500 }
      );
    }

    const db = getDb();
    const newJobs: unknown[] = [];

    for (const email of emails) {
      // Check if we already processed this email
      const existing = db
        .prepare("SELECT id FROM jobs WHERE source_email_id = ?")
        .get(email.id);
      if (existing) continue;

      // Parse the email for job listings
      const parsed = parseJobAlertEmail(
        email.id,
        email.subject,
        email.snippet
      );

      for (const job of parsed) {
        const id = uuid();
        db.prepare(
          `INSERT INTO jobs (id, title, company, location, url, source_email_id, description, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'new')`
        ).run(id, job.title, job.company, job.location, job.url, job.sourceEmailId, job.description);

        newJobs.push(
          db.prepare("SELECT * FROM jobs WHERE id = ?").get(id)
        );
      }
    }

    return NextResponse.json({
      message: `Scan complete. Found ${emails.length} emails, added ${newJobs.length} new jobs.`,
      newJobs,
      rateLimit: checkRateLimit("gmail"),
    });
  } catch (error) {
    const err = error as Error;
    return NextResponse.json(
      { error: "Scan failed: " + err.message },
      { status: 500 }
    );
  }
}
