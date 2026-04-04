# JobClaw — Requirements

## Overview

JobClaw is an open-source, local-first job search automation agent. It helps job seekers manage their entire job hunting pipeline — from discovering jobs to preparing for interviews — with all data stored locally on their machine.

## Functional Requirements

### FR1: Gmail Integration
- Integrate with user's Gmail to scan for job alert emails
- Support LinkedIn job alerts (from `jobalerts-noreply@linkedin.com`, subject: "Your job alert for...")
- Support Indeed and Glassdoor job alert emails
- Extract job title, company, location, URL, and description snippet from emails
- Avoid re-processing emails already scanned (deduplicate by email ID)

### FR2: LinkedIn Integration
- Navigate to LinkedIn job URLs extracted from emails
- Scrape full job descriptions from LinkedIn job pages
- Handle LinkedIn login requirement (user logs in manually, session cookies persist)
- Check LinkedIn messages for referral conversations that need follow-up
- Detect session expiry and prompt user to re-login

### FR3: AI Job Matching
- Score each job description against the user's resume and past cover letters
- Use areas of experience from cover letters as additional matching context
- Return a fit score (0-100) with reasoning, key matches, and gaps
- Resume and cover letters sourced from Google Drive (synced locally)
- AI runs locally via Ollama — no data leaves the machine

### FR4: Dashboard & Pipeline Tracking
- Kanban-style pipeline board: New → Interested → Applied → Interviewing → Offer
- Rejected and Closed jobs shown in a separate collapsible section
- Job cards display title, company, location, fit score, and description with see more/less
- Filter and sort jobs by title, company, date, or fit score
- Track application statuses and detect email responses (acknowledged, interview, rejected, offer)
- Follow-up page highlighting applications with no response for 7+ days

### FR5: Email Response Tracking
- Scan Gmail for responses to job applications (from Greenhouse, Lever, Ashby, etc.)
- Classify responses: acknowledged, interview scheduled, rejected, offer
- Match responses to known companies in the jobs database
- Update job statuses automatically based on email responses

### FR6: LinkedIn Message Tracking
- Check LinkedIn messaging for unread replies to referral requests
- Flag conversations with no reply after 5+ days as needing follow-up
- Read-only — never send messages automatically

### FR7: Mock Interview
- Generate system design or coding questions relevant to a specific job description
- User answers in a text-based Q&A format
- AI evaluates the answer: scores 1-10, highlights strengths, identifies gaps, suggests improvements
- Questions tailored to the job's required skills and experience level

### FR8: Google Drive Integration
- User configures a specific Google Drive folder path (e.g., "Job Search/Documents")
- Sync resume and cover letter files from that folder
- Parse PDF and DOCX files to extract text
- Store extracted text locally in SQLite for AI matching
- "Sync from Drive" button to refresh local copies

## Non-Functional Requirements

### NFR1: Local-First & Privacy
- All user data stored locally (SQLite database in `data/` directory)
- No external databases or cloud storage
- User data directory is gitignored — never committed to the repo
- AI inference runs locally via Ollama — no data sent to external APIs

### NFR2: Rate Limiting
- Maximum 2 calls to Gmail per 15 minutes
- Maximum 2 calls to LinkedIn per 15 minutes
- Rate limit tracked in SQLite with sliding window
- Dashboard displays live rate limit status (calls remaining, cooldown timer)
- API returns 429 with estimated wait time when limit reached
- Protects against account flags/bans from Google and LinkedIn

### NFR3: Open Source
- MIT license
- Clean separation of user data vs application code
- Multi-user support via local profiles
- Easy setup: clone, install, configure, run

### NFR4: Developer Experience
- Single command to start: `npm run dev`
- Dashboard at localhost:4000
- TypeScript throughout (type safety)
- Tailwind CSS for styling (consistent, maintainable)

## Prerequisites

| Dependency   | Version       | Purpose                                     |
|-------------|---------------|---------------------------------------------|
| Node.js     | 18+           | Runtime for Next.js and OpenClaw            |
| Ollama      | Latest        | Local LLM for AI matching and interviews    |
| OpenClaw    | 2026.4+       | Gmail, Google Drive, LinkedIn automation    |
| gog CLI     | (via OpenClaw)| Google Workspace CLI (Gmail, Drive)         |

## Setup Steps

1. Clone the repository
2. Run `npm install`
3. Install and pull an Ollama model: `ollama pull llama3.2`
4. Set up gog authentication: `gog auth add your@gmail.com --services gmail,drive`
5. Run `npm run dev` — dashboard opens at http://localhost:4000
6. Go to Settings → configure Google Drive folder path → Sync from Drive
7. Click "Scan Gmail" on the Pipeline page to start discovering jobs

## User Stories

1. **As a job seeker**, I want my Gmail job alerts automatically parsed so I don't have to manually track each posting.
2. **As a job seeker**, I want each job scored against my resume so I can focus on the best-fit roles.
3. **As a job seeker**, I want to see which applications haven't received a response so I can follow up.
4. **As a job seeker**, I want to track my LinkedIn referral messages so I know who to ping again.
5. **As a job seeker**, I want mock interview questions based on actual job descriptions so I can prepare effectively.
6. **As a job seeker**, I want all my data to stay on my machine so I don't have to trust a third-party service.
