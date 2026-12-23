import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

// Reads the real catalog, question bank and book text: the local copy loaded by `npm run db:load`.
const local = path.join(process.cwd(), "data", "pglite");
process.env.PGLITE_DIR = local;

// The model is replaced by canned answers so the test checks the agent's wiring, not Gemini.
const calls: string[] = [];
const judged: string[] = [];
let extractOverride: { text: string; kind: "calculation" }[] | null = null;
// What the second look (all books, only the unverifiable claims) finds.
let secondLook: "unverifiable" | "supported" | "bad_id" | "unsure" | "fails" = "unverifiable";
vi.mock("@/factcheck/llm", () => ({
  hasModel: () => true,
  askJson: async (name: string, contents: string) => {
    calls.push(name);
    const tokens = { input: 100, output: 20 };
    if (extractOverride && name === "factcheck-extract") return { model: "mock", tokens, data: { claims: extractOverride } };
    if (extractOverride) {
      judged.push(contents);
      return { model: "mock", tokens, data: { results: [{ index: 0, verdict: "supported", confidence: 0.9, reason: "", evidence_ids: ["S1"], correction: "" }] } };
    }
    if (name === "factcheck-extract")
      return {
        model: "mock",
        tokens,
        data: {
          claims: [
            { text: "The SI unit of electric resistance is the ohm.", kind: "definition" },
            { text: "The SI unit of electric current is the volt.", kind: "definition" },
            { text: "Ohm's law was discovered in a laboratory in Pune.", kind: "fact" },
            { text: "If 3 Ω and 6 Ω are in series, the total is 3 + 6 = 8 Ω.", kind: "calculation" },
          ],
        },
      };
    if (name === "factcheck-judge" && calls.filter((c) => c === name).length === 2) {
      expect(contents).toContain("0. Ohm's law was discovered in a laboratory in Pune.");
      expect(contents.split("SOURCES:")[0]).not.toContain("1. "); // only the open claim is judged again
      if (secondLook === "fails") throw new Error("fetch failed");
      const ids = [...contents.matchAll(/<SOURCE id="S(\d+)">/g)].map((m) => Number(m[1]));
      expect(new Set(ids).size).toBe(ids.length);
      const verdict = secondLook === "unverifiable" ? ("unverifiable" as const) : ("supported" as const);
      return {
        model: "mock",
        tokens,
        data: { results: [{ index: 0, verdict, confidence: secondLook === "unsure" ? 0.4 : 0.9, reason: "", evidence_ids: [secondLook === "bad_id" ? "S999" : `S${Math.max(...ids)}`], correction: "" }] },
      };
    }
    if (name === "factcheck-judge") {
      expect(contents).toContain('<SOURCE id="S1">');
      expect(contents.split("SOURCES:")[0]).not.toContain("[recomputed"); // the only sum here is wrong
      return {
        model: "mock",
        tokens,
        data: {
          results: [
            { index: 0, verdict: "supported", confidence: 0.95, reason: "", evidence_ids: ["S1"], correction: "" },
            { index: 1, verdict: "contradicted", confidence: 92, reason: "The book says the ampere.", evidence_ids: ["S1", "S99"], correction: "The SI unit of electric current is the ampere." },
            { index: 2, verdict: "unverifiable", confidence: 0.8, reason: "No place is given.", evidence_ids: [], correction: "" },
            { index: 3, verdict: "supported", confidence: 0.9, reason: "", evidence_ids: [], correction: "" },
          ],
        },
      };
    }
    return { model: "mock", tokens, data: { corrected: "Fixed answer [S1].", changes: ["volt → ampere"] } };
  },
}));

const { checkCitations } = await import("@/factcheck/citations");
const { checkAnswer } = await import("@/factcheck/agent");

describe.skipIf(!fs.existsSync(path.join(local, "PG_VERSION")))("fact check against the indexed books", () => {
  it("tells real textbook references from fabricated ones", async () => {
    const checks = await checkCitations(
      [
        `See NCERT Class 10 Science, Chapter 11 "Electricity".`,
        `This is in NCERT Class 10 Science, Chapter 19.`,
        `Read NCERT Class 10 Science, Chapter 3 "Electricity".`,
        `Solved in NCERT Class 12 Physics, Chapter 9 "Ray Optics and Optical Instruments".`,
        `Class 10 Mathematics, Example 2.3 shows this.`,
        `Class 10 Mathematics, Example 2.31 shows this.`,
        `This is in NCERT Class 10 Science, Chapter 15 'Electricity'.`,
      ].join("\n"),
    );
    expect(checks.map((c) => c.status)).toEqual(["valid", "fabricated", "fabricated", "valid", "valid", "fabricated", "fabricated"]);
    expect(checks[6].reason).toMatch(/chapter 11/i);
    // Printed page numbers are not indexed: a right one must not be called fabricated.
    const [paged] = await checkCitations(`See NCERT Class 10 Science, Chapter 11 "Electricity", page 176.`);
    expect(paged).toMatchObject({ status: "valid" });
    expect(paged.reason).toMatch(/page number was not checked/i);
    expect(checks[2].reason).toMatch(/chapter 11/i); // names the real chapter
    expect(checks[3].resolved).toMatchObject({ book_code: "leph2", chapter: 9 }); // printed Part II numbering
  });

  it("checks each claim, recomputes sums, links evidence, and corrects the answer", async () => {
    const r = await checkAnswer({ text: "Resistance and current units, plus a series sum. 3 + 6 = 8.", cls: 10, subject: "Science" });
    expect(calls).toEqual(["factcheck-extract", "factcheck-judge", "factcheck-judge", "factcheck-correct"]);
    expect(r.claims.map((c) => c.verdict)).toEqual(["supported", "contradicted", "unverifiable", "contradicted"]);
    expect(r.claims[1]).toMatchObject({ confidence: 0.92, correction: "The SI unit of electric current is the ampere.", needs_review: false });
    expect(r.claims[1].evidence).toHaveLength(1); // the unknown id S99 is dropped
    expect(r.claims[0].evidence[0].class).toBe(10);
    expect(r.claims[2].needs_review).toBe(true); // unverifiable goes to a person
    expect(r.claims[3]).toMatchObject({ decided_by: "arithmetic", verdict: "contradicted" }); // the sum overrides the judge
    expect(r.arithmetic.some((m) => !m.ok)).toBe(true);
    expect(r.summary).toMatchObject({ claims: 4, supported: 1, contradicted: 2, unverifiable: 1, unchecked: 0, hallucination_detected: true });
    expect(r.corrected?.text).toBe("Fixed answer [S1].");
    expect(r.meta.tokens).toEqual({ input: 400, output: 80 });
    expect(r.sources.length).toBeGreaterThan(0);
  });

  it("settles a claim when the second look, over every book, finds the page", async () => {
    calls.length = 0;
    secondLook = "supported";
    const r = await checkAnswer({ text: "Resistance and current units, plus a series sum. 3 + 6 = 8.", cls: 10, subject: "Science", skipCorrection: true });
    expect(r.claims[2]).toMatchObject({ index: 2, verdict: "supported", needs_review: false });
    expect(r.claims[2].evidence).toHaveLength(1);
    expect(r.claims.map((c) => c.verdict)).toEqual(["supported", "contradicted", "supported", "contradicted"]);
  });

  it.each(["bad_id", "unsure"] as const)("keeps the first verdict when the second look is not solid (%s)", async (kind) => {
    calls.length = 0;
    secondLook = kind;
    const r = await checkAnswer({ text: "Resistance and current units, plus a series sum. 3 + 6 = 8.", cls: 10, subject: "Science", skipCorrection: true });
    expect(r.claims[2]).toMatchObject({ verdict: "unverifiable", needs_review: true });
  });

  it("says so when the second look fails, and keeps the first verdicts", async () => {
    calls.length = 0;
    secondLook = "fails";
    const r = await checkAnswer({ text: "Resistance and current units, plus a series sum. 3 + 6 = 8.", cls: 10, subject: "Science", skipCorrection: true });
    expect(r.meta.degraded).toMatch(/second search/i);
    expect(r.claims.map((c) => c.verdict)).toEqual(["supported", "contradicted", "unverifiable", "contradicted"]);
  });

  it("tells the judge when a sum was recomputed and is right", async () => {
    calls.length = 0;
    judged.length = 0;
    extractOverride = [{ text: "For 5 A and 7 Ω, the voltage is 5 × 7 = 35 V.", kind: "calculation" }];
    await checkAnswer({ text: "For 5 A and 7 Ω, the voltage is 5 × 7 = 35 V.", cls: 10, subject: "Science", skipCorrection: true }).finally(() => (extractOverride = null));
    expect(judged[0]).toContain("5 × 7 = 35 V. [recomputed: the arithmetic is right]");
  });
});
