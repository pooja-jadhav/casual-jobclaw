---
name: jobclaw-gmail
description: Scan Gmail for job alert emails and extract job listings with titles, companies, and URLs. Used by JobClaw job search agent.
metadata:
  {
    "openclaw": {
      "emoji": "📧",
      "requires": { "bins": ["gog"] }
    }
  }
---

# JobClaw Gmail Scanner

Scan the user's Gmail inbox for job alert emails and extract structured job data.

## What You Do

1. Use `gog gmail search` to find recent job alert emails
2. Read each email and extract job listings (title, company, location, URL)
3. Return structured JSON with all found jobs

## How to Search

Search for job alert emails from the last 7 days:

```bash
gog gmail search 'newer_than:7d (subject:"job alert" OR subject:"Your job alert for" OR subject:"new jobs" OR subject:"jobs for you" OR subject:"job recommendation" OR from:jobalerts-noreply@linkedin.com OR from:jobs-noreply@linkedin.com OR from:jobalerts-noreply@indeed.com OR from:noreply@glassdoor.com)' --max 10
```

## How to Read an Email

```bash
gog gmail read <message-id>
```

## Output Format

Return a JSON array of job objects. Include a short description snippet extracted from the email body:

```json
[
  {
    "emailId": "<message-id>",
    "title": "Senior Software Engineer",
    "company": "Acme Corp",
    "location": "San Francisco, CA",
    "url": "https://linkedin.com/jobs/view/12345",
    "description": "Brief snippet of the job description from the email body (first 200-300 chars)"
  }
]
```

## Important Rules

- Only scan emails from the last 7 days to avoid duplicates
- Extract LinkedIn job URLs when available (format: linkedin.com/jobs/view/*)
- If a single email contains multiple job listings, extract each one separately
- Skip emails that are clearly not job alerts (newsletters, promotions)
- Return empty array [] if no job alerts found
