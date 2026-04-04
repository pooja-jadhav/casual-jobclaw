---
name: jobclaw-linkedin
description: Scrape LinkedIn job pages to extract full job descriptions. Requires active LinkedIn session. Used by JobClaw job search agent.
metadata:
  {
    "openclaw": {
      "emoji": "💼",
      "requires": { "bins": ["peekaboo"] }
    }
  }
---

# JobClaw LinkedIn Scraper

Open LinkedIn job URLs in the browser and extract full job descriptions.

## Prerequisites

The user must be logged into LinkedIn in their default browser. If not logged in, guide them to log in first.

## How to Scrape a Job Page

1. Open the LinkedIn job URL:
```bash
peekaboo app launch "Safari" --open "<job-url>"
```

2. Wait for page to load (2-3 seconds), then capture:
```bash
peekaboo see --annotate --path /tmp/linkedin-job.png
```

3. Read the page content and extract:
   - Full job description text
   - Required qualifications
   - Nice-to-have qualifications
   - Job type (full-time, contract, etc.)
   - Experience level
   - Salary range (if shown)

## Login Flow

If the page shows a login wall:

1. Navigate to LinkedIn login:
```bash
peekaboo app launch "Safari" --open "https://www.linkedin.com/login"
```

2. Tell the user to log in manually
3. Wait for confirmation before proceeding

## Output Format

Return JSON:

```json
{
  "url": "<job-url>",
  "description": "<full job description text>",
  "qualifications": "<required qualifications>",
  "jobType": "Full-time",
  "experienceLevel": "Mid-Senior level",
  "salary": "$120k-$160k" 
}
```

## Important Rules

- Always check if the user is logged in before scraping
- Wait for full page load before capturing
- If LinkedIn shows a CAPTCHA or block, stop immediately and notify the user
- Do not scrape more than 1 page per invocation (rate limiting handled by caller)
