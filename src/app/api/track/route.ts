import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkRateLimit, recordCall } from "@/lib/rate-limiter";
import { runOpenClawAgent } from "@/lib/openclaw";

export async function POST() {
  // Check rate limits for both services
  const gmailLimit = checkRateLimit("gmail");
  const linkedinLimit = checkRateLimit("linkedin");

  if (gmailLimit.isLimited && linkedinLimit.isLimited) {
    return NextResponse.json(
      {
        error: "Both Gmail and LinkedIn are rate limited",
        gmail: gmailLimit,
        linkedin: linkedinLimit,
      },
      { status: 429 }
    );
  }

  const db = getDb();
  const results: { emailResponses: unknown[]; linkedinMessages: unknown[] } = {
    emailResponses: [],
    linkedinMessages: [],
  };

  // Track Gmail responses if not rate limited
  if (!gmailLimit.isLimited) {
    try {
      recordCall("gmail");
      const emailResult = runOpenClawAgent(
        `Use the jobclaw-tracker skill to check Gmail for job application responses from the last 14 days. Return JSON with emailResponses array.`
      );

      try {
        const parsed = JSON.parse(emailResult);
        results.emailResponses = parsed.emailResponses || [];

        // Update application statuses in DB
        for (const resp of results.emailResponses as {
          company: string;
          status: string;
          summary: string;
        }[]) {
          const job = db
            .prepare(
              "SELECT id FROM jobs WHERE company LIKE ? AND status IN ('applied', 'new', 'interested')"
            )
            .get(`%${resp.company}%`) as { id: string } | undefined;

          if (job) {
            const statusMap: Record<string, string> = {
              acknowledged: "applied",
              interview_scheduled: "interviewing",
              rejected: "rejected",
              offer: "offer",
            };
            const newStatus = statusMap[resp.status] || "applied";
            db.prepare(
              "UPDATE jobs SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
            ).run(newStatus, job.id);
          }
        }
      } catch {
        // Non-JSON response
      }
    } catch (error) {
      const err = error as Error;
      results.emailResponses = [{ error: err.message }];
    }
  }

  // Track LinkedIn messages if not rate limited
  if (!linkedinLimit.isLimited) {
    try {
      recordCall("linkedin");
      const linkedinResult = runOpenClawAgent(
        `Use the jobclaw-tracker skill to check LinkedIn messages for referral follow-ups. Return JSON with linkedinMessages array.`
      );

      try {
        const parsed = JSON.parse(linkedinResult);
        results.linkedinMessages = parsed.linkedinMessages || [];
      } catch {
        // Non-JSON response
      }
    } catch (error) {
      const err = error as Error;
      results.linkedinMessages = [{ error: err.message }];
    }
  }

  return NextResponse.json({
    ...results,
    rateLimits: {
      gmail: checkRateLimit("gmail"),
      linkedin: checkRateLimit("linkedin"),
    },
  });
}
