---
name: jobclaw-tracker
description: Track job application responses in Gmail and LinkedIn messages for follow-up. Used by JobClaw job search agent.
metadata:
  {
    "openclaw": {
      "emoji": "🔍",
      "requires": { "bins": ["gog", "peekaboo"] }
    }
  }
---

# JobClaw Application Tracker

Check Gmail for responses to job applications and LinkedIn for referral message replies.

## Gmail Response Tracking

Search for application-related emails:

```bash
gog gmail search 'newer_than:14d (subject:"application" OR subject:"interview" OR subject:"position" OR subject:"role" OR subject:"thank you for applying" OR from:*@greenhouse.io OR from:*@lever.co OR from:*@ashbyhq.com)' --max 10
```

Read each matching email:
```bash
gog gmail read <message-id>
```

Classify each response as:
- **acknowledged**: "We received your application"
- **interview_scheduled**: Mentions interview, call, or meeting
- **rejected**: "We've decided to move forward with other candidates"
- **offer**: Mentions offer, compensation, or start date

## LinkedIn Message Checking

1. Open LinkedIn messaging:
```bash
peekaboo app launch "Safari" --open "https://www.linkedin.com/messaging/"
```

2. Capture the messages list:
```bash
peekaboo see --annotate --path /tmp/linkedin-messages.png
```

3. Look for unread replies or conversations that need follow-up

## Output Format

```json
{
  "emailResponses": [
    {
      "emailId": "<id>",
      "company": "Acme Corp",
      "status": "interview_scheduled",
      "summary": "Phone screen scheduled for April 10"
    }
  ],
  "linkedinMessages": [
    {
      "contact": "Jane Doe",
      "company": "BigTech",
      "needsFollowup": true,
      "lastMessage": "Sent referral request 5 days ago, no reply"
    }
  ]
}
```

## Important Rules

- Only check emails from the last 14 days
- Match responses to known companies from the jobs database
- Flag messages with no reply after 5+ days as needing follow-up
- Do not send any messages — read only
