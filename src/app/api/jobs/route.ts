import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { v4 as uuid } from "uuid";

export async function GET(req: NextRequest) {
  const db = getDb();
  const status = req.nextUrl.searchParams.get("status");

  let jobs;
  if (status) {
    jobs = db
      .prepare("SELECT * FROM jobs WHERE status = ? ORDER BY updated_at DESC")
      .all(status);
  } else {
    jobs = db.prepare("SELECT * FROM jobs ORDER BY updated_at DESC").all();
  }

  return NextResponse.json({ jobs });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = await req.json();

  const id = uuid();
  db.prepare(
    `INSERT INTO jobs (id, title, company, location, url, source_email_id, description, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    body.title || "",
    body.company || "",
    body.location || "",
    body.url || "",
    body.sourceEmailId || "",
    body.description || "",
    body.status || "new"
  );

  const job = db.prepare("SELECT * FROM jobs WHERE id = ?").get(id);
  return NextResponse.json({ job }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const body = await req.json();

  if (!body.id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const fields: string[] = [];
  const values: unknown[] = [];

  for (const key of [
    "title",
    "company",
    "location",
    "url",
    "description",
    "fit_score",
    "fit_reasoning",
    "status",
  ]) {
    if (body[key] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(body[key]);
    }
  }

  if (fields.length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  fields.push("updated_at = CURRENT_TIMESTAMP");
  values.push(body.id);

  db.prepare(`UPDATE jobs SET ${fields.join(", ")} WHERE id = ?`).run(
    ...values
  );

  const job = db.prepare("SELECT * FROM jobs WHERE id = ?").get(body.id);
  return NextResponse.json({ job });
}

export async function DELETE(req: NextRequest) {
  const db = getDb();
  const { id } = await req.json();

  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  db.prepare("DELETE FROM jobs WHERE id = ?").run(id);
  return NextResponse.json({ success: true });
}
