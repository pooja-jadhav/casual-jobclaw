export interface ParsedJobAlert {
  title: string;
  company: string;
  location: string;
  url: string;
  description: string;
  sourceEmailId: string;
}

/**
 * Parse a job alert email body into structured job data.
 * Handles common job alert formats from LinkedIn, Indeed, Glassdoor, etc.
 */
export function parseJobAlertEmail(
  emailId: string,
  subject: string,
  body: string
): ParsedJobAlert[] {
  const jobs: ParsedJobAlert[] = [];

  // Extract LinkedIn job URLs
  const linkedinUrls = body.match(
    /https?:\/\/(?:www\.)?linkedin\.com\/jobs\/view\/[^\s"<>)]+/g
  );

  // Extract Indeed URLs
  const indeedUrls = body.match(
    /https?:\/\/(?:www\.)?indeed\.com\/viewjob[^\s"<>)]+/g
  );

  const allUrls = [...(linkedinUrls || []), ...(indeedUrls || [])];

  // Try to extract job title and company from nearby text
  // Common patterns: "Job Title at Company" or "Job Title - Company"
  const jobPatterns = [
    /(?:^|\n)([^-\n]+?)\s+(?:at|@)\s+([^-\n]+?)(?:\s*[-–]\s*(.+?))?(?:\n|$)/gm,
    /(?:^|\n)([^-\n]+?)\s*[-–]\s*([^-\n]+?)(?:\s*[-–]\s*(.+?))?(?:\n|$)/gm,
  ];

  if (allUrls.length > 0) {
    // If we found URLs, create entries for each
    for (const url of allUrls) {
      jobs.push({
        title: extractTitleNearUrl(body, url) || "Unknown Title",
        company: extractCompanyNearUrl(body, url) || "Unknown Company",
        location: "",
        url: cleanUrl(url),
        description: extractDescriptionNearUrl(body, url),
        sourceEmailId: emailId,
      });
    }
  } else {
    // Fallback: try to extract from subject line
    for (const pattern of jobPatterns) {
      let match;
      while ((match = pattern.exec(subject + "\n" + body)) !== null) {
        jobs.push({
          title: match[1]?.trim() || "Unknown Title",
          company: match[2]?.trim() || "Unknown Company",
          location: match[3]?.trim() || "",
          url: "",
          description: body.slice(0, 300).trim(),
          sourceEmailId: emailId,
        });
      }
      if (jobs.length > 0) break;
    }
  }

  return jobs;
}

function extractTitleNearUrl(body: string, url: string): string {
  const idx = body.indexOf(url);
  if (idx < 0) return "";

  // Look at the 200 chars before the URL for a title
  const before = body.slice(Math.max(0, idx - 200), idx);
  const lines = before.split("\n").filter((l) => l.trim().length > 0);
  return lines[lines.length - 1]?.trim() || "";
}

function extractCompanyNearUrl(body: string, url: string): string {
  const idx = body.indexOf(url);
  if (idx < 0) return "";

  const before = body.slice(Math.max(0, idx - 200), idx);
  const lines = before.split("\n").filter((l) => l.trim().length > 0);
  if (lines.length >= 2) {
    return lines[lines.length - 2]?.trim() || "";
  }
  return "";
}

function extractDescriptionNearUrl(body: string, url: string): string {
  const idx = body.indexOf(url);
  if (idx < 0) return body.slice(0, 300).trim();

  // Grab text around the URL (200 chars before, 300 chars after)
  const start = Math.max(0, idx - 200);
  const end = Math.min(body.length, idx + url.length + 300);
  return body.slice(start, end).replace(url, "").trim().slice(0, 300);
}

function cleanUrl(url: string): string {
  // Remove tracking parameters
  try {
    const u = new URL(url);
    u.searchParams.delete("utm_source");
    u.searchParams.delete("utm_medium");
    u.searchParams.delete("utm_campaign");
    u.searchParams.delete("refId");
    u.searchParams.delete("trackingId");
    return u.toString();
  } catch {
    return url;
  }
}
