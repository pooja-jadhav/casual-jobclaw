import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "jobclaw.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      title TEXT,
      company TEXT,
      location TEXT,
      url TEXT,
      source_email_id TEXT,
      description TEXT,
      fit_score REAL,
      fit_reasoning TEXT,
      status TEXT DEFAULT 'new',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      job_id TEXT REFERENCES jobs(id),
      applied_at DATETIME,
      last_response_at DATETIME,
      response_status TEXT DEFAULT 'no_reply',
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      job_id TEXT REFERENCES jobs(id),
      contact_name TEXT,
      platform TEXT,
      direction TEXT,
      content_summary TEXT,
      needs_followup BOOLEAN DEFAULT FALSE,
      sent_at DATETIME,
      last_checked_at DATETIME
    );

    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY DEFAULT 1,
      resume_text TEXT,
      cover_letters TEXT,
      drive_folder_path TEXT,
      preferences TEXT
    );

    CREATE TABLE IF NOT EXISTS rate_limits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      service TEXT NOT NULL,
      called_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Ensure a default profile row exists
  const existing = db.prepare("SELECT id FROM profile WHERE id = 1").get();
  if (!existing) {
    db.prepare(
      "INSERT INTO profile (id, resume_text, cover_letters, preferences) VALUES (1, '', '[]', '{}')"
    ).run();
  }
}
