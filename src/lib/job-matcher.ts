import { generate } from "./ollama";

interface MatchResult {
  score: number; // 0-100
  reasoning: string;
  keyMatches: string[];
  gaps: string[];
}

/**
 * Score a job description against the user's resume and cover letters.
 * Returns a score (0-100) with detailed reasoning.
 */
export async function matchJob(
  jobDescription: string,
  resumeText: string,
  coverLetters: string,
  preferences: string
): Promise<MatchResult> {
  const prompt = `You are a job matching expert. Analyze how well this candidate matches a job posting.

## Candidate's Resume:
${resumeText}

## Candidate's Past Cover Letters (showing areas of experience and interest):
${coverLetters}

## Candidate's Preferences:
${preferences}

## Job Description:
${jobDescription}

## Instructions:
Score this job match from 0-100 based on:
1. Skills alignment between resume/cover letters and job requirements
2. Experience level match
3. Domain/industry relevance based on past cover letters
4. Alignment with candidate preferences

Respond ONLY with valid JSON in this exact format:
{
  "score": <number 0-100>,
  "reasoning": "<2-3 sentence explanation>",
  "keyMatches": ["<match1>", "<match2>", ...],
  "gaps": ["<gap1>", "<gap2>", ...]
}`;

  const response = await generate(prompt);

  try {
    // Extract JSON from response (handle markdown code blocks)
    const jsonStr = response.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    return JSON.parse(jsonStr) as MatchResult;
  } catch {
    return {
      score: 0,
      reasoning: "Failed to parse AI response: " + response.slice(0, 200),
      keyMatches: [],
      gaps: [],
    };
  }
}
