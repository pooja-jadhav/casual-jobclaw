# JobClaw — Implementation Details

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  Next.js Dashboard               │
│   (Pipeline view, Job cards, Follow-ups, Mock)   │
│                  localhost:4000                   │
└──────────────────────┬──────────────────────────┘
                       │ API Routes
┌──────────────────────┴──────────────────────────┐
│              Next.js API Layer                    │
│   /api/jobs  /api/scan  /api/match  /api/mock    │
└───────┬──────────┬──────────┬───────────────────┘
        │          │          │
   ┌────▼────┐ ┌───▼────┐ ┌──▼──────┐
   │OpenClaw │ │ SQLite │ │ Ollama  │
   │Gateway  │ │  (DB)  │ │ (LLM)  │
   │ws:18789 │ │        │ │:11434  │
   └─────────┘ └────────┘ └────────┘
   Gmail(gog)              Job matching
   GDrive(gog)             Resume scoring
   LinkedIn(peekaboo)      Mock interviews
   Message checking
```

## Tech Stack

| Layer         | Technology                  | Purpose                                      |
|---------------|----------------------------|----------------------------------------------|
| Frontend      | Next.js 16 + Tailwind CSS  | Dashboard on localhost:4000                  |
| AI            | Ollama (local LLM)         | Job matching, resume scoring, mock interviews|
| Automation    | OpenClaw 2026.4.2          | Gmail, Google Drive, LinkedIn via gog/peekaboo|
| Database      | SQLite (better-sqlite3)    | Local storage for jobs, applications, profile|
| Language      | TypeScript                 | Unified across frontend and backend          |

## Project Structure

```
jobclaw/
├── src/
│   ├── app/                        # Next.js App Router
│   │   ├── page.tsx                # Dashboard home (pipeline board)
│   │   ├── jobs/page.tsx           # All jobs list (filter + sort)
│   │   ├── followups/page.tsx      # Follow-up tracker (no-reply 7+ days)
│   │   ├── mock/page.tsx           # Mock interview (Q&A with Ollama)
│   │   ├── settings/page.tsx       # Profile, Drive sync, preferences
│   │   ├── layout.tsx              # App shell with nav
│   │   ├── api/
│   │   │   ├── jobs/route.ts       # CRUD for jobs
│   │   │   ├── scan/route.ts       # Gmail scan (rate limited)
│   │   │   ├── scrape/route.ts     # LinkedIn scrape (rate limited)
│   │   │   ├── match/route.ts      # AI matching (resume + cover letters + JD)
│   │   │   ├── track/route.ts      # Response tracking (rate limited)
│   │   │   ├── mock/route.ts       # Mock interview Q&A
│   │   │   ├── profile/route.ts    # Profile CRUD + Drive sync
│   │   │   └── rate-limit/route.ts # Rate limit status
│   │   └── globals.css
│   ├── lib/
│   │   ├── db.ts                   # SQLite connection + schema init
│   │   ├── openclaw.ts             # OpenClaw CLI wrapper (gog, agent)
│   │   ├── ollama.ts               # Ollama HTTP API client
│   │   ├── email-parser.ts         # Parse job alert emails → structured data
│   │   ├── job-matcher.ts          # Prompt engineering for AI job matching
│   │   └── rate-limiter.ts         # 2 calls per 15 min per service
│   └── components/
│       ├── PipelineBoard.tsx       # Kanban board (5 columns + rejected section)
│       ├── JobCard.tsx             # Job card with description see more/less
│       └── RateLimitBadge.tsx      # Rate limit status indicator
├── openclaw-skills/                # Custom OpenClaw skills
│   ├── jobclaw-gmail/SKILL.md     # Gmail job alert scanning
│   ├── jobclaw-linkedin/SKILL.md  # LinkedIn scraping (with login flow)
│   ├── jobclaw-drive/SKILL.md     # Google Drive resume/cover letter sync
│   └── jobclaw-tracker/SKILL.md   # Response/message tracking
├── data/                           # Local user data (gitignored)
│   └── jobclaw.db                 # SQLite database
├── .env.example
├── .gitignore
├── package.json
├── next.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

## Database Schema

```sql
-- Jobs discovered from email alerts
CREATE TABLE jobs (
  id TEXT PRIMARY KEY,
  title TEXT,
  company TEXT,
  location TEXT,
  url TEXT,
  source_email_id TEXT,
  description TEXT,
  fit_score REAL,
  fit_reasoning TEXT,
  status TEXT DEFAULT 'new',  -- new|interested|applied|interviewing|offer|rejected|closed
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Application tracking
CREATE TABLE applications (
  id TEXT PRIMARY KEY,
  job_id TEXT REFERENCES jobs(id),
  applied_at DATETIME,
  last_response_at DATETIME,
  response_status TEXT DEFAULT 'no_reply',  -- no_reply|acknowledged|interview_scheduled|rejected|offer
  notes TEXT
);

-- LinkedIn messages / referral tracking
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  job_id TEXT REFERENCES jobs(id),
  contact_name TEXT,
  platform TEXT,        -- linkedin|email
  direction TEXT,       -- sent|received
  content_summary TEXT,
  needs_followup BOOLEAN DEFAULT FALSE,
  sent_at DATETIME,
  last_checked_at DATETIME
);

-- User profile (resume + cover letters from Google Drive)
CREATE TABLE profile (
  id INTEGER PRIMARY KEY DEFAULT 1,
  resume_text TEXT,
  cover_letters TEXT,        -- JSON array of {filename, text}
  drive_folder_path TEXT,
  preferences TEXT           -- JSON: desired_roles, locations, min_salary
);

-- Rate limiting tracker
CREATE TABLE rate_limits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service TEXT NOT NULL,     -- 'gmail' | 'linkedin'
  called_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## Data Flow

1. **Scan**: Next.js API → OpenClaw `gog gmail search` → parse emails → extract jobs → store in SQLite *(rate limited: 2/15min)*
2. **Scrape**: OpenClaw `peekaboo` opens LinkedIn URLs (requires login session) → captures JD text → stores in SQLite *(rate limited: 2/15min)*
3. **Match**: Next.js API sends JD + resume + cover letters to Ollama → returns fit score (0-100) + reasoning → updates SQLite *(local, no rate limit)*
4. **Track**: OpenClaw scans Gmail for application responses + LinkedIn messages → updates job statuses in SQLite *(rate limited: 2/15min)*
5. **Dashboard**: Next.js reads SQLite → renders pipeline board, follow-up alerts, stats

## API Routes

| Route              | Method | Description                                      | Rate Limited |
|--------------------|--------|--------------------------------------------------|--------------|
| `/api/jobs`        | GET    | List all jobs, optionally filter by status       | No           |
| `/api/jobs`        | POST   | Create a new job                                 | No           |
| `/api/jobs`        | PATCH  | Update job fields (status, description, etc.)    | No           |
| `/api/jobs`        | DELETE | Delete a job                                     | No           |
| `/api/scan`        | POST   | Scan Gmail for job alert emails                  | Gmail        |
| `/api/scrape`      | POST   | Scrape LinkedIn job page for description         | LinkedIn     |
| `/api/match`       | POST   | AI-match a job against resume + cover letters    | No           |
| `/api/track`       | POST   | Check Gmail responses + LinkedIn messages        | Both         |
| `/api/mock`        | POST   | Generate interview question or evaluate answer   | No           |
| `/api/profile`     | GET    | Get user profile                                 | No           |
| `/api/profile`     | PATCH  | Update profile fields                            | No           |
| `/api/profile`     | POST   | Sync from Google Drive                           | Gmail        |
| `/api/rate-limit`  | GET    | Get rate limit status for all services           | No           |

## Rate Limiting

- **Max 2 calls per 15 minutes** per service (Gmail, LinkedIn)
- Tracked in `rate_limits` SQLite table
- Dashboard shows live rate limit badges (green/yellow/red)
- When limited, API returns 429 with `nextAvailableAt` timestamp

## LinkedIn Login Flow

1. First-time: OpenClaw `peekaboo` opens LinkedIn login page → user logs in manually
2. Subsequent scrapes: reuses browser session with saved cookies
3. Session expired: dashboard prompts user to re-login

## Google Drive Integration

- User configures Drive folder path in Settings (e.g., "Job Search/Documents")
- OpenClaw `gog drive` lists and downloads resume + cover letter files
- Text extracted from PDF/DOCX and stored in SQLite `profile` table
- "Sync from Drive" button refreshes local copies

## AI Matching

Ollama receives a prompt containing:
- Full job description
- User's resume text
- User's past cover letters (showing areas of experience)
- User's preferences (roles, locations, salary)

Returns JSON with:
- `score` (0-100)
- `reasoning` (2-3 sentence explanation)
- `keyMatches` (skills that align)
- `gaps` (missing requirements)

## Pages

| Page          | Path          | Description                                              |
|---------------|---------------|----------------------------------------------------------|
| Pipeline      | `/`           | Kanban board: New → Interested → Applied → Interviewing → Offer. Rejected/Closed shown separately below |
| All Jobs      | `/jobs`       | Filterable, sortable list of all jobs                    |
| Follow-ups    | `/followups`  | Applications with no response for 7+ days                |
| Mock Interview| `/mock`       | Select a job → get system design or coding question → answer → get evaluation from Ollama |
| Settings      | `/settings`   | Drive folder config, resume text, cover letters, job preferences |
