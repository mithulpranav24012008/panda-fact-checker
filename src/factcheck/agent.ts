/**
 * PS01 fact-check agent: take any AI-generated answer about CBSE school content and
 *   1. split it into individual factual claims,
 *   2. retrieve NCERT textbook evidence for each claim (hybrid keyword + vector search),
 *   3. judge each claim supported / contradicted / unverifiable, with a confidence score,
 *   4. recompute written arithmetic and check textbook references (no model needed),
 *   5. write a corrected answer with citations,
 *   6. send uncertain claims to a person (the review queue).
 */
import { z } from "zod";
import { search } from "../lib/search/hybrid";
import type { SearchFilters, SearchHit } from "../lib/search/types";
import { bookTitle, toSourceRef } from "./sources";
import { REVIEW_CONFIDENCE, normaliseConfidence, type ClaimVerdict } from "./verdicts";
import type { SourceRef } from "./sources";
import { checkArithmetic, type MathCheck } from "./math";
import { checkCitations, type CitationCheck } from "./citations";
import { askJson, hasModel } from "./llm";

export interface CheckRequest {
  text: string;
  /** Narrow the evidence search to one class and/or subject. */
  cls?: 10 | 12;
  subject?: string;
  /** Skip the corrected-answer step (the benchmark measures detection only). */
  skipCorrection?: boolean;
}

export interface CheckedClaim {
  index: number;
  text: string;
  kind: "fact" | "calculation" | "definition";
  verdict: ClaimVerdict;
  confidence: number;
  reason: string;
  /** Corrected wording for a contradicted claim. */
  correction: string | null;
  evidence: SourceRef[];
  /** True when a person should check this verdict (unverifiable, or confidence below the threshold). */
  needs_review: boolean;
  /** What decided the verdict: the textbook judge, or a model-free arithmetic check. */
  decided_by: "judge" | "arithmetic" | "no_model";
}

export interface CheckReport {
  claims: CheckedClaim[];
  citations: CitationCheck[];
  arithmetic: MathCheck[];
  corrected: { text: string; changes: string[] } | null;
  summary: {
    claims: number;
    supported: number;
    contradicted: number;
    unverifiable: number;
    /** Claims not judged because the model was unavailable. */
    unchecked: number;
    needs_review: number;
    fabricated_citations: number;
    arithmetic_errors: number;
    /** True when a checked claim is contradicted or unverifiable, a citation is fabricated, or arithmetic is wrong. */
    hallucination_detected: boolean;
  };
  /** Sources numbered as the corrected answer cites them ([S1] is sources[0]). */
  sources: SourceRef[];
  meta: {
    model: string | null;
    latency_ms: { extract: number; retrieve: number; judge: number; correct: number; total: number };
    tokens: { input: number; output: number };
    /** Set when the model steps could not run (no key, quota): the report then has only model-free checks. */
    degraded: string | null;
  };
}

const ExtractSchema = z.object({
  claims: z.array(z.object({ text: z.string(), kind: z.enum(["fact", "calculation", "definition"]) })),
});

const JudgeSchema = z.object({
  results: z.array(
    z.object({
      index: z.number(),
      verdict: z.enum(["supported", "contradicted", "unverifiable"]),
      confidence: z.number(),
      reason: z.string(),
      evidence_ids: z.array(z.string()),
      correction: z.string(),
    }),
  ),
});

const CorrectSchema = z.object({ corrected: z.string(), changes: z.array(z.string()) });

export const MAX_ANSWER_CHARS = 8000;
const EVIDENCE_PER_CLAIM = 3;
const MAX_SOURCES = 18;
/** The second look searches every book, so it takes more passages per claim. */
const SECOND_LOOK_PER_CLAIM = 4;
const SECOND_LOOK_SOURCES = 14;

/** A check answers within about this time, with whatever it has: a stalled service must not keep a teacher waiting. */
const budgetMs = () => Number(process.env.CHECK_BUDGET_MS ?? 75_000);

/** Split into sentences without a model (fallback when Gemini is unavailable). */
export function sentenceClaims(text: string): { text: string; kind: "fact" | "calculation" | "definition" }[] {
  return text
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.replace(/^[\s*•\-–\d.)]+/, "").trim())
    .filter((s) => s.length >= 12 && /\p{L}/u.test(s) && !/\?$/.test(s))
    .slice(0, 25)
    .map((s) => ({ text: s, kind: checkArithmetic(s).length ? ("calculation" as const) : ("fact" as const) }));
}

/** Search the textbooks for one claim; class/subject narrow the search when given. */
async function evidenceFor(claim: string, filters: SearchFilters): Promise<SearchHit[]> {
  const hits = await search(claim, { filters, limit: EVIDENCE_PER_CLAIM, withText: true });
  if (hits.length || !filters.subjects) return hits;
  // A subject filter that finds nothing (a claim from another subject) falls back to the class.
  return search(claim, { filters: { ...filters, subjects: undefined }, limit: EVIDENCE_PER_CLAIM, withText: true });
}

/** The claim as the judge sees it: models misjudge arithmetic, so say when the sums in it were recomputed and hold. */
function forJudge(text: string): string {
  const sums = checkArithmetic(text);
  return sums.length > 0 && sums.every((m) => m.ok) ? `${text} [recomputed: the arithmetic is right]` : text;
}

/** Source blocks with short ids (S1, S2 …) so the model can cite them reliably. */
function blocks(hits: SearchHit[], numbers = hits.map((_, i) => i + 1)): string {
  return hits
    .map((h, i) => {
      const pages = h.page_start == null ? "" : ` · page ${h.page_start}${h.page_end && h.page_end !== h.page_start ? `–${h.page_end}` : ""}`;
      return `<SOURCE id="S${numbers[i]}">\nClass ${h.class} · ${h.subject} · ${bookTitle(h.book_code)} · ${h.chapter_title}${pages}\n${(h.text ?? "").trim()}\n</SOURCE>`;
    })
    .join("\n\n");
}

/** Run the whole check. Model failures degrade to the model-free checks instead of failing the request. */
export async function checkAnswer(req: CheckRequest): Promise<CheckReport> {
  const t0 = Date.now();
  const deadline = t0 + budgetMs();
  const text = req.text.slice(0, MAX_ANSWER_CHARS);
  const tokens = { input: 0, output: 0 };
  const add = (t: { input: number; output: number }) => ((tokens.input += t.input), (tokens.output += t.output));
  let model: string | null = null;
  let degraded: string | null = hasModel() ? null : "No Gemini key is set, so claims were not judged against the textbook.";
  const latency = { extract: 0, retrieve: 0, judge: 0, correct: 0, total: 0 };

  // Model-free checks run alongside everything else.
  const citationsP = checkCitations(text, { cls: req.cls, subject: req.subject });
  const arithmetic = checkArithmetic(text);

  // 1. Claims.
  let t = Date.now();
  let extracted = sentenceClaims(text);
  if (!degraded) {
    try {
      const r = await askJson("factcheck-extract", `ANSWER:\n${text}`, ExtractSchema, { deadline: t0 + budgetMs() * 0.45 });
      add(r.tokens);
      model = r.model;
      if (r.data.claims.length) extracted = r.data.claims.slice(0, 25);
    } catch (err) {
      degraded = `The claim splitter could not run (${shortError(err)}); sentences were checked instead.`;
    }
  }
  latency.extract = Date.now() - t;

  // 2. Evidence for each claim, merged into one numbered list.
  t = Date.now();
  const filters: SearchFilters = { classes: req.cls ? [req.cls] : undefined, subjects: req.subject ? [req.subject] : undefined };
  const perClaim = await Promise.all(extracted.map((c) => evidenceFor(c.text, filters).catch(() => [] as SearchHit[])));
  const sources: SearchHit[] = [];
  const indexOf = new Map<string, number>();
  for (let rank = 0; rank < EVIDENCE_PER_CLAIM; rank++) {
    for (const hits of perClaim) {
      const h = hits[rank];
      if (h && !indexOf.has(h.id) && sources.length < MAX_SOURCES) {
        indexOf.set(h.id, sources.length);
        sources.push(h);
      }
    }
  }
  latency.retrieve = Date.now() - t;

  // 3. Judge every claim against the evidence.
  t = Date.now();
  let verdicts: z.infer<typeof JudgeSchema>["results"] = [];
  let judged = false;
  if (hasModel()) {
    try {
      if (sources.length) {
        const list = extracted.map((c, i) => `${i}. ${forJudge(c.text)}`).join("\n");
        const r = await askJson("factcheck-judge", `CLAIMS:\n${list}\n\nSOURCES:\n${blocks(sources)}`, JudgeSchema, { timeoutMs: 60_000, deadline });
        add(r.tokens);
        model ??= r.model;
        verdicts = r.data.results;
      }
      judged = true; // with no passage at all, every claim is still open for the second look
    } catch (err) {
      degraded = `The textbook judge could not run (${shortError(err)}); only arithmetic and citations were checked.`;
    }
    if (judged) verdicts = await secondLook(verdicts);
  }

  /**
   * Before calling a claim unverifiable, search every book (a Class 10 answer may rest on a Class 12 page) and
   * judge it again with its first passages and the new ones. The new verdict counts only when it is confident
   * and names a passage it was shown; otherwise the first verdict stands. If the call fails, the report says so.
   */
  async function secondLook(first: typeof verdicts): Promise<typeof verdicts> {
    const open = extracted.map((c, i) => ({ c, i })).filter(({ c, i }) => (first.find((v) => v.index === i)?.verdict ?? "unverifiable") === "unverifiable" && !checkArithmetic(c.text).some((m) => !m.ok));
    if (open.length === 0) return first;
    if (deadline - Date.now() < 12_000) return first; // keep the time left for the corrected answer
    const wider = await Promise.all(open.map(({ c }) => search(c.text, { limit: EVIDENCE_PER_CLAIM + SECOND_LOOK_PER_CLAIM, withText: true }).catch(() => [] as SearchHit[])));
    const extra: SearchHit[] = [];
    for (let rank = 0; rank < EVIDENCE_PER_CLAIM + SECOND_LOOK_PER_CLAIM; rank++) {
      for (const hits of wider) {
        const h = hits[rank];
        if (h && !indexOf.has(h.id) && !extra.some((x) => x.id === h.id) && extra.length < SECOND_LOOK_SOURCES) extra.push(h);
      }
    }
    if (extra.length === 0 && open.every(({ i }) => first.some((v) => v.index === i))) return first;
    const known = sources.filter((s) => open.some(({ i }) => perClaim[i].some((h) => h.id === s.id)));
    const shown = [...known, ...extra];
    const numbers = [...known.map((h) => indexOf.get(h.id)! + 1), ...extra.map((_, k) => sources.length + k + 1)];
    const list = open.map(({ c }, k) => `${k}. ${forJudge(c.text)}`).join("\n");
    const r = await askJson("factcheck-judge", `CLAIMS:\n${list}\n\nSOURCES:\n${blocks(shown, numbers)}`, JudgeSchema, { timeoutMs: 45_000, deadline }).catch((err) => {
      degraded = `The second search of all books could not be judged (${shortError(err)}), so some "can't verify" results may be too strict.`;
      return null;
    });
    if (!r) {
      if (sources.length === 0) judged = false; // no judge has seen any claim
      return first;
    }
    add(r.tokens);
    model ??= r.model;
    extra.forEach((h) => indexOf.set(h.id, sources.push(h) - 1));
    const settled = new Map<number, (typeof first)[number]>();
    for (const v of r.data.results) {
      const claim = open[v.index];
      const evidence_ids = v.evidence_ids.filter((id) => numbers.includes(Number(id.replace(/^S/i, ""))));
      if (claim && v.verdict !== "unverifiable" && evidence_ids.length && normaliseConfidence(v.confidence) >= REVIEW_CONFIDENCE) settled.set(claim.i, { ...v, index: claim.i, evidence_ids });
    }
    return [...first.filter((v) => !settled.has(v.index)), ...settled.values()];
  }
  latency.judge = Date.now() - t;

  const claims: CheckedClaim[] = extracted.map((c, i) => {
    const math = checkArithmetic(c.text);
    const wrong = math.find((m) => !m.ok);
    if (wrong) {
      return {
        index: i,
        text: c.text,
        kind: "calculation",
        verdict: "contradicted",
        confidence: 0.97,
        reason: `Arithmetic error: ${wrong.expression} — the result is ${fmt(wrong.computed)}, not ${fmt(wrong.stated)}.`,
        correction: c.text.replace(String(wrong.stated), fmt(wrong.computed)),
        evidence: [],
        needs_review: false,
        decided_by: "arithmetic",
      };
    }
    const v = verdicts.find((x) => x.index === i);
    if (!judged) {
      return { index: i, text: c.text, kind: c.kind, verdict: "unverifiable", confidence: 0, reason: "Not checked against the textbook (the model was unavailable).", correction: null, evidence: [], needs_review: true, decided_by: "no_model" };
    }
    if (!v) {
      return { index: i, text: c.text, kind: c.kind, verdict: "unverifiable", confidence: 0.3, reason: sources.length ? "The checker gave no verdict for this claim." : "No textbook passage was found for this claim.", correction: null, evidence: [], needs_review: true, decided_by: "judge" };
    }
    const confidence = normaliseConfidence(v.confidence);
    const evidence = v.evidence_ids
      .map((id) => sources[Number(id.replace(/^S/i, "")) - 1])
      .filter((h): h is SearchHit => Boolean(h))
      .map((h) => toSourceRef(h));
    return {
      index: i,
      text: c.text,
      kind: c.kind,
      verdict: v.verdict,
      confidence,
      reason: v.reason,
      correction: v.verdict === "contradicted" && v.correction.trim() ? v.correction.trim() : null,
      evidence,
      needs_review: v.verdict === "unverifiable" || confidence < REVIEW_CONFIDENCE,
      decided_by: "judge",
    };
  });

  const citations = await citationsP;

  // 5. Corrected answer.
  t = Date.now();
  let corrected: CheckReport["corrected"] = null;
  const problems = claims.some((c) => c.verdict !== "supported") || citations.some((c) => c.status === "fabricated") || arithmetic.some((m) => !m.ok);
  if (!req.skipCorrection && problems) {
    if (hasModel() && judged) {
      try {
        const r = await askJson("factcheck-correct", correctionInput(text, claims, citations, arithmetic, sources), CorrectSchema, { timeoutMs: 60_000, deadline });
        add(r.tokens);
        corrected = { text: r.data.corrected, changes: r.data.changes };
      } catch {
        corrected = replaceCorrections(text, claims, arithmetic);
      }
    } else corrected = replaceCorrections(text, claims, arithmetic);
  }
  latency.correct = Date.now() - t;
  latency.total = Date.now() - t0;

  const count = (v: ClaimVerdict) => claims.filter((c) => c.verdict === v && c.decided_by !== "no_model").length;
  const summary = {
    claims: claims.length,
    supported: count("supported"),
    contradicted: count("contradicted"),
    unverifiable: count("unverifiable"),
    unchecked: claims.filter((c) => c.decided_by === "no_model").length,
    needs_review: claims.filter((c) => c.needs_review).length,
    fabricated_citations: citations.filter((c) => c.status === "fabricated").length,
    arithmetic_errors: arithmetic.filter((m) => !m.ok).length,
    hallucination_detected: false,
  };
  // Claims left unchecked because the model was unavailable are not evidence of a hallucination.
  const judgedProblems = claims.filter((c) => c.verdict !== "supported" && c.decided_by !== "no_model").length;
  summary.hallucination_detected = judgedProblems + summary.fabricated_citations + summary.arithmetic_errors > 0;

  return { claims, citations, arithmetic, corrected, summary, sources: sources.map((h) => toSourceRef(h)), meta: { model, latency_ms: latency, tokens, degraded } };
}

function correctionInput(text: string, claims: CheckedClaim[], citations: CitationCheck[], arithmetic: MathCheck[], sources: SearchHit[]): string {
  const ids = new Map(sources.map((h, i) => [h.id, `S${i + 1}`]));
  const lines = claims.map(
    (c) => `- [${c.verdict}, ${Math.round(c.confidence * 100)}%] ${c.text}${c.correction ? `\n  correction: ${c.correction}` : ""}${c.verdict !== "supported" ? `\n  reason: ${c.reason}` : ""}${c.evidence.length ? `\n  sources: ${c.evidence.map((e) => ids.get(e.id)).filter(Boolean).join(", ")}` : ""}`,
  );
  const cites = citations.filter((c) => c.status !== "valid").map((c) => `- [${c.status}] ${c.text} — ${c.reason}`);
  const maths = arithmetic.filter((m) => !m.ok).map((m) => `- ${m.expression} should give ${fmt(m.computed)}`);
  return [
    `ORIGINAL:\n${text}`,
    `CHECKED CLAIMS:\n${lines.join("\n")}`,
    cites.length ? `CITATION PROBLEMS:\n${cites.join("\n")}` : "",
    maths.length ? `ARITHMETIC PROBLEMS:\n${maths.join("\n")}` : "",
    `SOURCES:\n${blocks(sources)}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Model-free correction: swap each contradicted claim for its correction where it appears verbatim. */
export function replaceCorrections(text: string, claims: CheckedClaim[], arithmetic: MathCheck[]): { text: string; changes: string[] } {
  let out = text;
  const changes: string[] = [];
  for (const c of claims) {
    if (c.correction && out.includes(c.text)) {
      out = out.replace(c.text, c.correction);
      changes.push(`"${c.text}" → "${c.correction}"`);
    }
  }
  for (const m of arithmetic) {
    if (!m.ok && out.includes(m.expression)) {
      const fixed = m.expression.replace(new RegExp(`${String(m.stated).replace(".", "\\.")}$`), fmt(m.computed));
      out = out.replace(m.expression, fixed);
      changes.push(`${m.expression} → ${fixed}`);
    }
  }
  return { text: out, changes };
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 1000) / 1000);
}

function shortError(err: unknown): string {
  return ((err as Error)?.message ?? String(err)).split("\n")[0].slice(0, 120);
}
