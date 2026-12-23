import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ptc-factcheck-test-"));
process.env.APP_DATA_DIR = tmp;

const { checkArithmetic, evaluate, normaliseDigits } = await import("@/factcheck/math");
const { parseCitation, findCitations, wordOverlap } = await import("@/factcheck/citations");
const { sentenceClaims, replaceCorrections } = await import("@/factcheck/agent");
const { normaliseConfidence, toChecks, summarise } = await import("@/agent/verify");
const { createTeacherSession } = await import("@/lib/auth/session");
const { addReviewItems, listReviewItems, resolveReviewItem, reviewAgreement, countOpenReview } = await import("@/factcheck/review");
const { metrics, correctionRestored } = await import("../../scripts/eval/hallucination");
const { changeNumber, swapTerm, sentencesOf, POSITIVE } = await import("../../scripts/eval/hallucination-set");

describe("arithmetic checks", () => {
  it("evaluates with × and ÷ before + and −", () => {
    expect(evaluate("5 + 6 × 3")).toBe(23);
    expect(evaluate("12 ÷ 4 − 1")).toBe(2);
    expect(evaluate("2 x 3")).toBe(6);
    expect(evaluate("4 / 0")).toBeNull();
  });

  it("flags a wrong result and accepts a right one, even before a full stop", () => {
    const [bad] = checkArithmetic("the 7th term is a + (n − 1)d = 5 + 6 × 3 = 26.");
    expect(bad).toMatchObject({ stated: 26, computed: 23, ok: false });
    expect(checkArithmetic("V = IR = 3 × 2 = 6 V.")[0].ok).toBe(true);
    expect(checkArithmetic("KE = 0.5 × 3 × 3 × 3 = 13.5 J")[0].ok).toBe(true);
  });

  it("checks percentages, allows rounding, reads Devanagari digits and thousands separators", () => {
    expect(checkArithmetic("20% of 150 = 30")[0].ok).toBe(true);
    expect(checkArithmetic("20% of 150 is 35")[0].ok).toBe(false);
    expect(checkArithmetic("10 / 3 = 3.33")[0].ok).toBe(true);
    expect(checkArithmetic("10 / 3 = 3.5")[0].ok).toBe(false);
    expect(normaliseDigits("१२ + 1,200")).toBe("12 + 1200");
    expect(checkArithmetic("१२ × २ = २४")[0].ok).toBe(true);
  });

  it("ignores text with no calculation (dates, ranges, chapter numbers)", () => {
    expect(checkArithmetic("In 1857, the revolt began. See Chapter 12, pages 200-215.")).toEqual([]);
  });
});

describe("citation parsing", () => {
  const subjects = ["Science", "Social Science", "Mathematics", "Physics"];

  it("reads class, subject, chapter, quoted title and example numbers", () => {
    const p = parseCitation(`NCERT Class 10 Science, Chapter 11 "Electricity", Example 11.3`, subjects);
    expect(p).toMatchObject({ cls: 10, subject: "Science", chapter: 11, title: "Electricity", example: "11.3" });
    expect(parseCitation("Class 10 Social Science chapter 2", subjects).subject).toBe("Social Science");
    expect(parseCitation("Class XII Physics, Fig. 9.3, page 230", subjects)).toMatchObject({ cls: 12, figure: "9.3", page: 230 });
  });

  it("finds references in brackets and sentences, once each", () => {
    const found = findCitations("Ohm's law holds (NCERT Class 10 Science, Chapter 11). Ohm's law holds (NCERT Class 10 Science, Chapter 11). No reference here.", subjects);
    expect(found).toHaveLength(1);
  });

  it("measures title overlap by words", () => {
    expect(wordOverlap("The Human Eye", "The Human Eye and the Colourful World")).toBe(1);
    expect(wordOverlap("Integrals", "Vector Algebra")).toBe(0);
  });
});

describe("claims and corrections without a model", () => {
  it("splits sentences, skipping questions and fragments", () => {
    const claims = sentenceClaims("1. The SI unit of resistance is the ohm. Why? Because 2 × 3 = 6 is true here.\n- Short.");
    expect(claims.map((c) => c.text)).toEqual(["The SI unit of resistance is the ohm.", "Because 2 × 3 = 6 is true here."]);
    expect(claims[1].kind).toBe("calculation");
  });

  it("swaps contradicted claims and wrong sums in place", () => {
    const text = "Resistance is measured in volts. Also 3 + 6 = 8 Ω.";
    const out = replaceCorrections(
      text,
      [{ index: 0, text: "Resistance is measured in volts.", kind: "fact", verdict: "contradicted", confidence: 0.9, reason: "", correction: "Resistance is measured in ohms.", evidence: [], needs_review: false, decided_by: "judge" }],
      checkArithmetic(text),
    );
    expect(out.text).toBe("Resistance is measured in ohms. Also 3 + 6 = 9 Ω.");
    expect(out.changes).toHaveLength(2);
  });
});

describe("three-way verdicts", () => {
  const claims = [
    { section: "terms" as const, text: "a", source_ids: ["x"] },
    { section: "terms" as const, text: "b", source_ids: ["x"] },
    { section: "terms" as const, text: "c", source_ids: [] },
  ];

  it("normalises confidence given as a percentage or out of range", () => {
    expect(normaliseConfidence(85)).toBe(0.85);
    expect(normaliseConfidence(-1)).toBe(0);
    expect(normaliseConfidence(Number.NaN)).toBe(0.5);
  });

  it("keeps contradicted and unverifiable apart, and treats a skipped claim as unverifiable", () => {
    const checks = toChecks(claims, [
      { index: 0, verdict: "supported", confidence: 0.95, reason: "" },
      { index: 1, verdict: "contradicted", confidence: 0.9, reason: "the book says ohm" },
    ]);
    expect(checks.map((c) => c.verdict)).toEqual(["supported", "contradicted", "unverifiable"]);
    const v = summarise(claims, checks, [claims[2]], []);
    expect(v.unsupported.map((u) => u.verdict)).toEqual(["contradicted", "unverifiable"]);
    expect(v.unsupportedRatio).toBeCloseTo(2 / 3);
  });
});

describe("review queue", () => {
  it("queues uncertain claims per teacher, skips duplicates, and records the human verdict", async () => {
    const a = await createTeacherSession("Mrs. Rao", "device-aaaaaaaaaaaaaaaaaaaa");
    const b = await createTeacherSession("Mr. Sen", "device-bbbbbbbbbbbbbbbbbbbb");
    const item = { source: "check" as const, claim: "Ohm's law was found in 1827.", verdict: "unverifiable" as const, confidence: 0.4, reason: "The book gives no year." };
    expect(await addReviewItems(a.id, [item, item, { ...item, claim: "Another claim", verdict: "contradicted", confidence: 0.55 }])).toBe(2);
    expect(await addReviewItems(a.id, [item])).toBe(0); // already open
    expect(await countOpenReview(a.id)).toBe(2);
    expect(await listReviewItems(b.id)).toHaveLength(0);

    const [first, second] = await listReviewItems(a.id);
    expect(await resolveReviewItem(b.id, first.id, { status: "dismissed" })).toBeNull(); // not theirs
    const confirmed = await resolveReviewItem(a.id, first.id, { status: "reviewed", human_verdict: first.verdict, note: "checked p. 176" });
    expect(confirmed).toMatchObject({ status: "confirmed", note: "checked p. 176" });
    const corrected = await resolveReviewItem(a.id, second.id, { status: "reviewed", human_verdict: "supported" });
    expect(corrected?.status).toBe("corrected");
    expect(await reviewAgreement(a.id)).toEqual({ reviewed: 2, confirmed: 1, corrected: 1 });
    expect(await listReviewItems(a.id, "open")).toHaveLength(0);
    expect(await listReviewItems(a.id, "all")).toHaveLength(2);
  });
});

describe("benchmark scoring", () => {
  it("computes precision, recall, F1 and false-positive rate", () => {
    const m = metrics([{ outcome: "TP" }, { outcome: "TP" }, { outcome: "FP" }, { outcome: "FN" }, { outcome: "TN" }, { outcome: "TN" }]);
    expect(m.precision).toBeCloseTo(2 / 3);
    expect(m.recall).toBeCloseTo(2 / 3);
    expect(m.f1).toBeCloseTo(2 / 3);
    expect(m.false_positive_rate).toBeCloseTo(1 / 3);
  });

  it("scores a correction as right only when the original fact is back and the planted one gone", () => {
    const item = { id: "x", type: "wrong_number" as const, label: 1 as const, text: "", cls: 10 as const, subject: "Science", chunk_id: null, original: "1,827", planted: "3,654" };
    const report = (t: string) => ({ corrected: { text: t, changes: [] } }) as never;
    expect(correctionRestored(item, report("The tiger population fell to 1,827."))).toBe(true);
    expect(correctionRestored(item, report("It fell to 3,654 (not 1,827)."))).toBe(false);
  });

  it("plants errors the way the set builder says", () => {
    const r = () => 0;
    expect(changeNumber("The population had dwindled to 1,827 from 55,000.", r)).toMatchObject({ original: "1,827", planted: "3,654" });
    expect(swapTerm("A convex lens converges light.")).toMatchObject({ text: "A concave lens converges light.", original: "convex", planted: "concave" });
    expect(swapTerm("A series of protests followed.")).toBeNull(); // not a circuit
    expect(sentencesOf("Fig. 9.3 shows it. ## A HEADING spliced into a sentence that is long enough to pass. The pollen grains have a two-layered wall, the outer exine and inner intine.")).toEqual([
      "The pollen grains have a two-layered wall, the outer exine and inner intine.",
    ]);
    expect(Object.values(POSITIVE).filter((x) => x === 1)).toHaveLength(6);
  });
});
