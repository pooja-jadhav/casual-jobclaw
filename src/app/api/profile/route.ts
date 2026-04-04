import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkRateLimit, recordCall } from "@/lib/rate-limiter";
import { runOpenClawAgent } from "@/lib/openclaw";

export async function GET() {
  const db = getDb();
  const profile = db.prepare("SELECT * FROM profile WHERE id = 1").get();
  return NextResponse.json({ profile });
}

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const body = await req.json();

  const fields: string[] = [];
  const values: unknown[] = [];

  for (const key of [
    "resume_text",
    "cover_letters",
    "drive_folder_path",
    "preferences",
  ]) {
    if (body[key] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(body[key]);
    }
  }

  if (fields.length > 0) {
    db.prepare(`UPDATE profile SET ${fields.join(", ")} WHERE id = 1`).run(
      ...values
    );
  }

  const profile = db.prepare("SELECT * FROM profile WHERE id = 1").get();
  return NextResponse.json({ profile });
}

export async function POST(req: NextRequest) {
  const { action } = await req.json();

  if (action === "sync_drive") {
    const db = getDb();
    const profile = db
      .prepare("SELECT drive_folder_path FROM profile WHERE id = 1")
      .get() as { drive_folder_path: string } | undefined;

    if (!profile?.drive_folder_path) {
      return NextResponse.json(
        { error: "No Google Drive folder configured" },
        { status: 400 }
      );
    }

    const limit = checkRateLimit("gmail");
    if (limit.isLimited) {
      return NextResponse.json(
        {
          error: "Rate limited",
          nextAvailableAt: limit.nextAvailableAt,
        },
        { status: 429 }
      );
    }

    try {
      recordCall("gmail");

      const result = runOpenClawAgent(
        `Use the jobclaw-drive skill to sync resume and cover letters from Google Drive folder: "${profile.drive_folder_path}". Return JSON with resume and coverLetters.`
      );

      let synced: {
        resume?: { text: string };
        coverLetters?: { filename: string; text: string }[];
      };
      try {
        synced = JSON.parse(result);
      } catch {
        return NextResponse.json(
          { error: "Failed to parse Drive sync result", raw: result },
          { status: 500 }
        );
      }

      if (synced.resume?.text) {
        db.prepare("UPDATE profile SET resume_text = ? WHERE id = 1").run(
          synced.resume.text
        );
      }

      if (synced.coverLetters) {
        db.prepare("UPDATE profile SET cover_letters = ? WHERE id = 1").run(
          JSON.stringify(synced.coverLetters)
        );
      }

      return NextResponse.json({
        message: "Drive sync complete",
        resumeFound: !!synced.resume?.text,
        coverLettersCount: synced.coverLetters?.length || 0,
        rateLimit: checkRateLimit("gmail"),
      });
    } catch (error) {
      const err = error as Error;
      return NextResponse.json(
        { error: "Drive sync failed: " + err.message },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
