import type { CheckReport } from "@/factcheck/agent";

/**
 * What the headline above a fact check may say. "all_supported" is only for a report in which every claim
 * was really judged and supported: a claim nobody checked, or one that could not be verified, must never
 * be shown as a pass.
 */
export type Outcome = "problems" | "not_checked" | "partly_checked" | "unconfirmed" | "no_claims" | "all_supported";

export function outcomeOf(s: CheckReport["summary"]): Outcome {
  if (s.hallucination_detected) return "problems";
  if (s.claims === 0) return "no_claims";
  if (s.unchecked >= s.claims) return "not_checked";
  if (s.unchecked > 0) return "partly_checked";
  return s.supported >= s.claims ? "all_supported" : "unconfirmed";
}

/** A readable note for a check that could not fully run. The raw model error goes to the server log only. */
export function degradedNote(raw: string, summary: Pick<CheckReport["summary"], "claims" | "unchecked">): string {
  if (/^No Gemini key/i.test(raw)) return "No AI model is set up here, so claims were not compared with the textbook.";
  const quota = /\b429\b|quota|RESOURCE_EXHAUSTED/i.test(raw);
  const someJudged = summary.unchecked < summary.claims;
  if (someJudged && /^The claim splitter/i.test(raw)) return "The AI model could not split this answer into claims, so it was checked sentence by sentence.";
  if (someJudged && /^The second search/i.test(raw)) return "The last search across all books could not finish, so some \"Can't verify\" results may be too strict.";
  return quota
    ? "The AI model has reached its usage limit, so claims were not compared with the textbook. Please try again later."
    : "The AI model is not available right now, so claims were not compared with the textbook. Please try again later.";
}
