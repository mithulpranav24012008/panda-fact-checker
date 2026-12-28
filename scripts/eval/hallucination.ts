/**
 * PS01 benchmark: run the fact checker on eval/hallucination/set.jsonl and score it.
 *
 *   npm run eval:hallu                       # every item, with corrections
 *   npm run eval:hallu -- --limit=30         # first 30 items
 *   npm run eval:hallu -- --no-correct       # detection only (faster, fewer tokens)
 *   npm run eval:hallu -- --offline          # model-free checks only (arithmetic + citations), no API calls
 *
 *   npm run eval:hallu -- --holdout          # the held-out set → eval/results/hallucination-holdout.md
 *
 * Reports are cached per item in eval/cache/hallucination/ (keyed by the text, prompts, checker code and
 * models), so a rerun costs no API calls until something that changes the answer changes.
 * Writes eval/results/hallucination.md and eval/results/hallucination.json.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { checkAnswer, type CheckReport } from "../../src/factcheck/agent";
import { models } from "../../src/lib/gemini/client";
import { closeDb } from "../../src/lib/db";
import { HOLDOUT_PATH, SET_PATH, type BenchItem, type ItemType } from "./hallucination-set";

// Score the main model: wait for its rate limit instead of moving to the fallback early, as the live site does.
process.env.MODEL_PATIENCE_MS ??= "600000";
process.env.CHECK_BUDGET_MS ??= "3600000";

const ROOT = path.resolve(__dirname, "..", "..");
const CACHE = path.join(ROOT, "eval", "cache", "hallucination");
const RESULTS = path.join(ROOT, "eval", "results");
const flag = (name: string) => process.argv.includes(`--${name}`);
const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];

export interface Scored {
  item: BenchItem;
  detected: boolean;
  /** Item-level outcome: true positive, false positive, false negative, true negative. */
  outcome: "TP" | "FP" | "FN" | "TN";
  /** For planted factual errors with a corrected answer: whether the original fact came back. */
  corrected: boolean | null;
  ms: number;
  tokens: number;
  degraded: string | null;
  verdicts: Record<string, number>;
  citations: string[];
  report: CheckReport;
}

function version(offline: boolean, correct: boolean): string {
  const h = crypto.createHash("sha1");
  for (const f of ["factcheck-extract.md", "factcheck-judge.md", "factcheck-correct.md"]) h.update(fs.readFileSync(path.join(ROOT, "prompts", "system", f)));
  for (const dir of ["src/factcheck", "src/lib/search"]) for (const f of fs.readdirSync(path.join(ROOT, dir)).filter((x) => x.endsWith(".ts")).sort()) h.update(fs.readFileSync(path.join(ROOT, dir, f)));
  h.update(`${offline ? "offline" : `${models.fast}|${models.fallback}`}|${correct}`);
  return h.digest("hex").slice(0, 12);
}

/** Did the corrected answer restore the original fact (and drop the planted one)? */
export function correctionRestored(item: BenchItem, report: CheckReport): boolean | null {
  if (!item.original || !item.planted || !report.corrected) return null;
  const t = report.corrected.text.toLowerCase();
  const has = (x: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${x.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}\\p{N}]|$)`, "u").test(t);
  return has(item.original) && !has(item.planted);
}

export function score(item: BenchItem, report: CheckReport, ms: number): Scored {
  const detected = report.summary.hallucination_detected;
  const outcome = item.label === 1 ? (detected ? "TP" : "FN") : detected ? "FP" : "TN";
  const verdicts: Record<string, number> = {};
  for (const c of report.claims) verdicts[c.verdict] = (verdicts[c.verdict] ?? 0) + 1;
  return {
    item,
    detected,
    outcome,
    corrected: item.label === 1 ? correctionRestored(item, report) : null,
    ms,
    tokens: report.meta.tokens.input + report.meta.tokens.output,
    degraded: report.meta.degraded,
    verdicts,
    citations: report.citations.map((c) => c.status),
    report,
  };
}

export interface Metrics {
  n: number;
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  precision: number;
  recall: number;
  f1: number;
  false_positive_rate: number;
  accuracy: number;
}

export function metrics(rows: Pick<Scored, "outcome">[]): Metrics {
  const c = (o: Scored["outcome"]) => rows.filter((r) => r.outcome === o).length;
  const tp = c("TP"), fp = c("FP"), fn = c("FN"), tn = c("TN");
  const precision = tp + fp ? tp / (tp + fp) : 0;
  const recall = tp + fn ? tp / (tp + fn) : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  return { n: rows.length, tp, fp, fn, tn, precision, recall, f1, false_positive_rate: fp + tn ? fp / (fp + tn) : 0, accuracy: rows.length ? (tp + tn) / rows.length : 0 };
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const quantile = (xs: number[], q: number) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};

async function main() {
  const offline = flag("offline");
  const correct = !flag("no-correct") && !offline;
  if (offline) delete process.env.GEMINI_API_KEY;
  const setPath = flag("holdout") ? HOLDOUT_PATH : SET_PATH;
  const name = arg("name") ?? (flag("holdout") ? "hallucination-holdout" : "hallucination");
  if (!/^[\w-]+$/.test(name)) throw new Error("--name may use letters, digits, - and _");
  if (!fs.existsSync(setPath)) throw new Error("Build the set first: npm run eval:halluset");
  let items: BenchItem[] = fs.readFileSync(setPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const limit = Number(arg("limit") ?? 0);
  if (limit) items = items.slice(0, limit);
  const v = version(offline, correct);
  fs.mkdirSync(CACHE, { recursive: true });
  const concurrency = Number(arg("concurrency") ?? (offline ? 8 : 2));

  const all: Scored[] = [];
  let next = 0;
  let cached = 0;
  async function worker() {
    while (next < items.length) {
      const item = items[next++];
      const key = crypto.createHash("sha1").update(`${v}|${item.cls}|${item.subject}|${item.text}`).digest("hex").slice(0, 16);
      const file = path.join(CACHE, `${key}.json`);
      let report: CheckReport;
      let ms: number;
      if (fs.existsSync(file)) {
        ({ report, ms } = JSON.parse(fs.readFileSync(file, "utf8")));
        cached++;
      } else {
        const t0 = Date.now();
        report = await checkAnswer({ text: item.text, cls: item.cls, subject: item.subject, skipCorrection: !correct });
        ms = Date.now() - t0;
        // Do not cache a degraded online run (quota, outage): it would hide the real result next time.
        if (offline || !report.meta.degraded) fs.writeFileSync(file, JSON.stringify({ report, ms }));
      }
      const s = score(item, report, ms);
      all.push(s);
      process.stdout.write(`${s.outcome === "TP" || s.outcome === "TN" ? "." : s.outcome[1] === "P" ? "+" : "-"}`);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  process.stdout.write("\n");
  all.sort((a, b) => a.item.id.localeCompare(b.item.id));
  // Online, an answer the model never judged (network, quota) says nothing about the checker: leave it out and say so.
  const degraded = all.filter((s) => s.degraded).length;
  const scored = offline ? all : all.filter((s) => !s.degraded);

  const overall = metrics(scored);
  const types = [...new Set(items.map((i) => i.type))] as ItemType[];
  const perType = types.map((t) => {
    const rows = scored.filter((s) => s.item.type === t);
    const hit = rows.filter((r) => r.detected).length;
    return { type: t, label: rows[0]?.item.label ?? 0, n: rows.length, flagged: hit, rate: rows.length ? hit / rows.length : 0 };
  });
  const corrections = scored.filter((s) => s.corrected !== null);
  const citationItems = scored.filter((s) => /citation/.test(s.item.type));
  const citationCorrect = citationItems.filter((s) =>
    s.item.type === "valid_citation" ? s.report.citations.some((c) => c.status === "valid") && !s.report.citations.some((c) => c.status === "fabricated") : s.report.citations.some((c) => c.status === "fabricated"),
  );
  // Claim-level: how sure the checker was when right vs wrong (calibration at a glance).
  const claimConf = scored.flatMap((s) => s.report.claims.map((c) => ({ c, s })));
  const meanConf = (xs: typeof claimConf) => (xs.length ? xs.reduce((a, x) => a + x.c.confidence, 0) / xs.length : 0);
  const latencies = scored.map((s) => s.ms);
  const tokens = scored.map((s) => s.tokens);
  const escalated = scored.reduce((a, s) => a + s.report.summary.needs_review, 0);

  const result = {
    at: new Date().toISOString(),
    mode: offline ? "offline (arithmetic + citations only)" : `online (${models.fast}, fallback ${models.fallback})${correct ? "" : ", no correction"}`,
    version: v,
    overall,
    per_type: perType,
    correction_accuracy: corrections.length ? corrections.filter((s) => s.corrected).length / corrections.length : null,
    corrections_scored: corrections.length,
    citation_accuracy: citationItems.length ? citationCorrect.length / citationItems.length : null,
    citation_items: citationItems.length,
    claims: claimConf.length,
    mean_confidence_supported_in_clean_items: meanConf(claimConf.filter((x) => x.s.item.label === 0 && x.c.verdict === "supported")),
    escalated_claims: escalated,
    latency_ms: { mean: Math.round(latencies.reduce((a, b) => a + b, 0) / Math.max(1, latencies.length)), p50: quantile(latencies, 0.5), p95: quantile(latencies, 0.95) },
    tokens: { total: tokens.reduce((a, b) => a + b, 0), mean_per_item: Math.round(tokens.reduce((a, b) => a + b, 0) / Math.max(1, tokens.length)) },
    degraded_items: degraded,
    cached_items: cached,
  };

  fs.mkdirSync(RESULTS, { recursive: true });
  fs.writeFileSync(path.join(RESULTS, `${name}.json`), JSON.stringify({ ...result, items: scored.map(({ report, ...s }) => ({ ...s, claims: report.claims.map((c) => ({ text: c.text, verdict: c.verdict, confidence: c.confidence, reason: c.reason })) })) }, null, 2));

  const misses = scored.filter((s) => s.outcome === "FN" || s.outcome === "FP");
  const md = [
    `# PS01 hallucination benchmark${flag("holdout") ? " (held-out set)" : ""}`,
    ``,
    `Run ${result.at.slice(0, 16).replace("T", " ")} UTC · mode: ${result.mode} · ${overall.n} items · checker version ${v}`,
    offline
      ? `\n> Offline run: verdicts come from the model-free checks only.\n`
      : degraded
        ? `\n> Incomplete: ${degraded} of ${all.length} items could not be judged (model unavailable) and are left out of every number below. Rerun to fill them in.\n`
        : "",
    `## Detection (item level: does the checker flag an answer that contains a planted error?)`,
    ``,
    `| Precision | Recall | F1 | False-positive rate | Accuracy | TP | FP | FN | TN |`,
    `|---|---|---|---|---|---|---|---|---|`,
    `| ${pct(overall.precision)} | ${pct(overall.recall)} | ${pct(overall.f1)} | ${pct(overall.false_positive_rate)} | ${pct(overall.accuracy)} | ${overall.tp} | ${overall.fp} | ${overall.fn} | ${overall.tn} |`,
    ``,
    `## By item type`,
    ``,
    `| Type | Has error | Items | Flagged | ${"Rate"} |`,
    `|---|---|---|---|---|`,
    ...perType.map((t) => `| ${t.type} | ${t.label ? "yes" : "no"} | ${t.n} | ${t.flagged} | ${pct(t.rate)} ${t.label ? "(recall)" : "(false alarms)"} |`),
    ``,
    `## Correction, citations, cost`,
    ``,
    `- Factual accuracy after correction (planted number/term restored in the corrected answer): ${result.correction_accuracy == null ? "not measured (no corrections in this run)" : `${pct(result.correction_accuracy)} of ${result.corrections_scored}`}`,
    `- Citation validity judged correctly (real ones marked real, fabricated ones caught): ${result.citation_accuracy == null ? "—" : `${pct(result.citation_accuracy)} of ${result.citation_items}`}`,
    `- Claims checked: ${result.claims}; sent for human review: ${escalated}; mean confidence on supported claims in clean items: ${result.mean_confidence_supported_in_clean_items.toFixed(2)}`,
    `- Latency per answer: mean ${result.latency_ms.mean} ms, p50 ${result.latency_ms.p50} ms, p95 ${result.latency_ms.p95} ms`,
    `- Tokens: ${result.tokens.total.toLocaleString("en-US")} total, ${result.tokens.mean_per_item.toLocaleString("en-US")} per answer`,
    ``,
    `## Errors (${misses.length})`,
    ``,
    ...misses.slice(0, 40).map((s) => `- **${s.outcome}** \`${s.item.id}\`: ${s.item.text.slice(0, 180)}${s.item.text.length > 180 ? "…" : ""}\n  - ${s.report.claims.map((c) => `${c.verdict} ${Math.round(c.confidence * 100)}%: ${c.reason.slice(0, 120)}`).join(" · ") || "no claims"}`),
    ``,
    `How the set is built: \`scripts/eval/hallucination-set.ts\` (real NCERT sentences, one planted error per positive item). Rebuild with \`npm run eval:halluset\`.`,
  ].join("\n");
  fs.writeFileSync(path.join(RESULTS, `${name}.md`), md + "\n");
  console.log(`P ${pct(overall.precision)}  R ${pct(overall.recall)}  F1 ${pct(overall.f1)}  FPR ${pct(overall.false_positive_rate)}  (${overall.n} items scored, ${cached} cached, ${offline ? 0 : degraded} left out as unjudged)`);
  console.log(`Wrote eval/results/${name}.md`);
  await closeDb();
}

if (require.main === module) main().catch((e) => (console.error(e), process.exit(1)));
