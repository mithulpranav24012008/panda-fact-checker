import { describe, expect, it } from "vitest";
import { degradedNote, outcomeOf } from "@/lib/check-outcome";

const summary = (o: Partial<Parameters<typeof outcomeOf>[0]>) => ({
  claims: 0, supported: 0, contradicted: 0, unverifiable: 0, unchecked: 0, needs_review: 0,
  fabricated_citations: 0, arithmetic_errors: 0, hallucination_detected: false, ...o,
});

describe("fact-check headline", () => {
  it("never reports a pass when claims were not checked or not confirmed", () => {
    expect(outcomeOf(summary({ claims: 1, unchecked: 1 }))).toBe("not_checked");
    expect(outcomeOf(summary({ claims: 3, supported: 2, unchecked: 1 }))).toBe("partly_checked");
    expect(outcomeOf(summary({ claims: 3, supported: 2, unverifiable: 1 }))).toBe("unconfirmed");
    expect(outcomeOf(summary({}))).toBe("no_claims");
  });
  it("reports problems first, and a pass only when every claim is supported", () => {
    expect(outcomeOf(summary({ claims: 2, unchecked: 2, arithmetic_errors: 1, hallucination_detected: true }))).toBe("problems");
    expect(outcomeOf(summary({ claims: 2, supported: 2 }))).toBe("all_supported");
  });
});

describe("degraded note", () => {
  it("hides the raw model error", () => {
    const quota = degradedNote('The textbook judge could not run ({"error":{"code":429,"message":"You exceeded your current quota); only arithmetic and citations were checked.');
    expect(quota).toMatch(/usage limit/);
    const other = degradedNote("The textbook judge could not run (fetch failed); only arithmetic and citations were checked.");
    expect(other).toMatch(/not available right now/);
    for (const n of [quota, other]) expect(n).not.toMatch(/[{}]|429|fetch failed/);
  });
});
