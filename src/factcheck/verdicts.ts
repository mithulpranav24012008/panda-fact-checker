/**
 * How a claim relates to the textbook sources:
 * - supported: every fact in it is in the sources (or follows directly from them);
 * - contradicted: the sources state something different (a wrong number, name, definition…);
 * - unverifiable: the sources neither confirm nor deny it.
 */
export type ClaimVerdict = "supported" | "contradicted" | "unverifiable";

/** Below this confidence a verdict is treated as uncertain and sent to a person to check. */
export const REVIEW_CONFIDENCE = 0.6;

/** Clamp a model-given confidence into 0–1 (models sometimes answer 85 for 0.85). */
export function normaliseConfidence(c: number): number {
  if (!Number.isFinite(c)) return 0.5;
  const v = c > 1 ? c / 100 : c;
  return Math.min(1, Math.max(0, Math.round(v * 100) / 100));
}
