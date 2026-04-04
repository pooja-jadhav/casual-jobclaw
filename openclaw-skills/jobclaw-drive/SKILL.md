---
name: jobclaw-drive
description: Sync resume and cover letters from a Google Drive folder. Used by JobClaw job search agent.
metadata:
  {
    "openclaw": {
      "emoji": "📁",
      "requires": { "bins": ["gog"] }
    }
  }
---

# JobClaw Google Drive Sync

Download resume and cover letter files from a specific Google Drive folder.

## How to List Files

```bash
gog drive list "<folder-path>" --max 20
```

## How to Download a File

```bash
gog drive download "<file-id>" --output /tmp/jobclaw-drive/
```

## What to Look For

In the configured Drive folder, find:
1. **Resume**: Files with "resume" or "cv" in the name (PDF, DOCX, TXT)
2. **Cover Letters**: Files with "cover" or "letter" in the name

## Output Format

Return JSON:

```json
{
  "resume": {
    "filename": "resume.pdf",
    "text": "<extracted text content>"
  },
  "coverLetters": [
    {
      "filename": "cover_letter_google.pdf",
      "text": "<extracted text content>"
    }
  ]
}
```

## Important Rules

- Only download files from the user-configured folder path
- Extract text from PDFs and DOCX files
- If a file can't be parsed, skip it and note it in the output
- Don't modify any files on Drive — read only
