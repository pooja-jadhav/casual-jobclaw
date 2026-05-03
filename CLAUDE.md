# JobClaw — Agent Guide

JobClaw is a **local-first, open-source job-search agent**. Everything runs on the developer's machine: a Next.js dashboard, a SQLite store, an Ollama LLM, and OpenClaw skills that automate Gmail / Google Drive / LinkedIn.

> Detailed architecture, schema, and data flow live in [implementation.md](implementation.md).
> Product scope and milestones live in [requirements.md](requirements.md).

@AGENTS.md

## Project setup

| Item        | Value                                                |
|-------------|------------------------------------------------------|
| Framework   | Next.js 16 (App Router) + TypeScript                 |
| UI          | Tailwind CSS v4                                      |
| Storage     | SQLite via `better-sqlite3` → [data/jobclaw.db](data/) (gitignored) |
| LLM         | Ollama @ `http://localhost:11434` (default model `qwen2.5-coder:7b`) |
| Automation  | OpenClaw 2026.4.2 gateway @ `ws://localhost:18789`   |
| Dev port    | `4000` (`npm run dev`)                               |

### Run it

```bash
npm install
cp .env.example .env.local        # then fill in values (never commit .env.local)
npm run dev                       # http://localhost:4000
```

Required local services:
- **Ollama** running with the model in `OLLAMA_MODEL`
- **OpenClaw** gateway with the `gog`, `peekaboo`, and the four `jobclaw-*` skills under [openclaw-skills/](openclaw-skills/) registered

### Source layout

- [src/app/](src/app/) — pages (`/`, `/jobs`, `/followups`, `/mock`, `/settings`) and API routes under `src/app/api/*`
- [src/lib/](src/lib/) — `db.ts`, `ollama.ts`, `openclaw.ts`, `email-parser.ts`, `job-matcher.ts`, `rate-limiter.ts`
- [src/components/](src/components/) — `PipelineBoard`, `JobCard`, `RateLimitBadge`
- [openclaw-skills/](openclaw-skills/) — `jobclaw-gmail`, `jobclaw-linkedin`, `jobclaw-drive`, `jobclaw-tracker`

## Personal credentials policy — READ BEFORE WIRING UP ANY TOOL

**All personal secrets stay in [personal/](personal/) (gitignored). Never commit them, never paste them into source files, and never echo them in logs.**

This includes — but is not limited to:

| Tool / service | What goes in `personal/`                                            |
|----------------|---------------------------------------------------------------------|
| Google OAuth (Gmail, Drive) | `client_secret_*.json`, downloaded credential files, refresh/access tokens |
| LinkedIn       | Saved cookies / session blobs, exported login state, app passwords  |
| OpenClaw       | Gateway tokens (also fine in `.env.local` since `.env*` is ignored) |
| Any future API | Keys, bearer tokens, `.pem` files, service-account JSON             |

Rules of the road:

1. **Storage.** Drop the credential file under `personal/` (e.g. `personal/google-oauth.json`, `personal/linkedin-cookies.json`). The whole folder is in `.gitignore` along with `*client_secret*.json`, `*credentials*.json`, `*token*.json`, `*.key`, `*.pem`.
2. **Loading.** Code reads the path from an env var in `.env.local` (e.g. `GOOGLE_OAUTH_CLIENT_PATH=./personal/google-oauth.json`). The repo ships only `.env.example` with placeholder names — no real values.
3. **Never inline.** Do not hardcode tokens, client secrets, or cookies in any file under `src/`, `openclaw-skills/`, or anywhere else that git tracks.
4. **Pre-commit check.** Before `git add`, run `git status` and confirm nothing under `personal/` or `.env.local` appears. If it does, stop and re-check `.gitignore`.
5. **If a secret leaks.** Rotate it immediately at the provider (revoke OAuth client, sign out LinkedIn sessions, regenerate the token), then purge it from history with `git filter-repo` before pushing.
