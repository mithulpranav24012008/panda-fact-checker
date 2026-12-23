import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { gemini, models, withRetry } from "../lib/gemini/client";
import type { SearchHit } from "../lib/search/types";
import { claimsOf, type Claim, type Kit } from "./schema";
import { sourceBlocks } from "./retrieve";

/**
 * How a claim relates to the textbook sources:
 * - supported: every fact in it is in the sources (or follows directly from them);
 * - contradicted: the sources state something different (a wrong number, name, definition…);
 * - unverifiable: the sources neither confirm nor deny it.
 */
export type ClaimVerdict = "supported" | "contradicted" | "unverifiable";

/** Below this confidence a verdict is treated as uncertain and sent to a person to check. */
export const REVIEW_CONFIDENCE = 0.6;

export interface ClaimCheck {
  claim: Claim;
  verdict: ClaimVerdict;
  /** The checker's confidence in its verdict, 0–1. */
  confidence: number;
  reason: string;
}

export interface Verification {
  /** Source ids the kit cited that were not among the retrieved sources (removed from the kit). */
  badIds: string[];
  claims: Claim[];
  /** One verdict per claim, in order (empty when the check was skipped). */
  checks: ClaimCheck[];
  /** Claims that are contradicted or unverifiable. */
  unsupported: { claim: Claim; reason: string; verdict?: ClaimVerdict; confidence?: number }[];
  /** Share of factual claims that are unsupported (0 when there are none). */
  unsupportedRatio: number;
  /** True when the grounding check itself could not run (e.g. quota), so the result is unknown. */
  skipped: boolean;
}

/** Fix an id that differs from a retrieved one only by zero-padding ("jesc1-ch09-31" → "jesc1-ch09-031"). */
export function repairId(id: string, allowed: Set<string>): string | null {
  if (allowed.has(id)) return id;
  const m = id.trim().match(/^(.*?)-?(\d+)$/);
  if (m) {
    const candidate = `${m[1]}-${m[2].padStart(3, "0")}`;
    if (allowed.has(candidate)) return candidate;
  }
  return null;
}

/** Repair or remove cited ids that were not retrieved. Returns the ids removed. Mutates the kit (or plan). */
export function dropBadIds(kit: Kit | object, allowed: Set<string>): string[] {
  const bad = new Set<string>();
  const clean = (ids: string[]) =>
    ids.flatMap((id) => {
      const fixed = repairId(id, allowed);
      if (fixed) return [fixed];
      bad.add(id);
      return [];
    });
  const walk = (node: unknown) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === "object") {
      const o = node as Record<string, unknown>;
      if (Array.isArray(o.source_ids)) o.source_ids = clean(o.source_ids as string[]);
      Object.values(o).forEach(walk);
    }
  };
  walk(kit);
  return [...bad];
}

export const VerdictSchema = z.object({
  results: z.array(
    z.object({
      index: z.number(),
      verdict: z.enum(["supported", "contradicted", "unverifiable"]),
      confidence: z.number().min(0).max(1),
      reason: z.string(),
    }),
  ),
});
export type RawVerdict = z.infer<typeof VerdictSchema>["results"][number];

/** Clamp a model-given confidence into 0–1 (models sometimes answer 85 for 0.85). */
export function normaliseConfidence(c: number): number {
  if (!Number.isFinite(c)) return 0.5;
  const v = c > 1 ? c / 100 : c;
  return Math.min(1, Math.max(0, Math.round(v * 100) / 100));
}

/** Turn raw verdicts into one check per claim. A claim the model skipped is unverifiable with low confidence. */
export function toChecks(claims: Claim[], verdicts: RawVerdict[]): ClaimCheck[] {
  return claims.map((claim, i) => {
    const v = verdicts.find((x) => x.index === i);
    if (!v) return { claim, verdict: "unverifiable", confidence: 0.3, reason: "The checker gave no verdict for this claim." };
    return { claim, verdict: v.verdict, confidence: normaliseConfidence(v.confidence), reason: v.reason };
  });
}

let verifyPrompt: string | null = null;

/** Ask the fast model which claims are not supported by the sources. */
async function checkClaims(claims: Claim[], sources: SearchHit[], model: string): Promise<RawVerdict[]> {
  verifyPrompt ??= fs.readFileSync(path.join(process.cwd(), "prompts", "system", "verify.md"), "utf8");
  const list = claims.map((c, i) => `${i}. [cites: ${c.source_ids.join(", ") || "none"}] ${c.text}`).join("\n");
  // A stalled call must not hang the request: give up after 30 s (the kit is then marked "not fully checked").
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Number(process.env.VERIFY_TIMEOUT_MS ?? 30_000));
  try {
    const res = await withRetry(
      () =>
        gemini().models.generateContent({
          model,
          contents: `CLAIMS:\n${list}\n\nSOURCES:\n${sourceBlocks(sources)}`,
          config: {
            systemInstruction: verifyPrompt!,
            responseMimeType: "application/json",
            responseJsonSchema: z.toJSONSchema(VerdictSchema, { target: "draft-7" }),
            temperature: 0,
            abortSignal: controller.signal,
          },
        }),
      { retries: 2 },
    );
    return VerdictSchema.parse(JSON.parse(res.text ?? "{}")).results;
  } finally {
    clearTimeout(timer);
  }
}

/** Check claims with the fast model, then with the fallback model if the first is overloaded. */
async function checkWithFallback(claims: Claim[], sources: SearchHit[]) {
  try {
    return await checkClaims(claims, sources, models.fast);
  } catch (err) {
    if (models.fallback === models.fast) throw err;
    return await checkClaims(claims, sources, models.fallback);
  }
}

export async function verifyKit(kit: Kit, sources: SearchHit[]): Promise<Verification> {
  const badIds = dropBadIds(kit, new Set(sources.map((s) => s.id)));
  return checkGrounding(claimsOf(kit), sources, badIds);
}

/** Check a list of cited claims against the sources (used for kits and session plans). */
export async function checkGrounding(claims: Claim[], sources: SearchHit[], badIds: string[] = []): Promise<Verification> {
  if (claims.length === 0) return { badIds, claims, checks: [], unsupported: [], unsupportedRatio: 0, skipped: false };
  // Claims with no valid citation are unsupported by definition.
  const uncited = claims.filter((c) => c.source_ids.length === 0);
  let verdicts: RawVerdict[];
  try {
    verdicts = await checkWithFallback(claims, sources);
  } catch (err) {
    console.warn(`[verify] grounding check skipped: ${(err as Error).message?.slice(0, 100)}`);
    return { badIds, claims, checks: [], unsupported: uncited.map((claim) => ({ claim, reason: "no valid source cited" })), unsupportedRatio: uncited.length / claims.length, skipped: true };
  }
  return summarise(claims, toChecks(claims, verdicts), uncited, badIds);
}

/** Collect the contradicted and unverifiable claims (plus uncited ones) from per-claim checks. */
export function summarise(claims: Claim[], checks: ClaimCheck[], uncited: Claim[], badIds: string[]): Verification {
  const unsupported: Verification["unsupported"] = checks
    .filter((c) => c.verdict !== "supported")
    .map((c) => ({ claim: c.claim, reason: c.reason, verdict: c.verdict, confidence: c.confidence }));
  for (const c of uncited) if (!unsupported.some((u) => u.claim === c)) unsupported.push({ claim: c, reason: "no valid source cited", verdict: "unverifiable", confidence: 0.9 });
  return { badIds, claims, checks, unsupported, unsupportedRatio: unsupported.length / claims.length, skipped: false };
}

/** Numbers that appear in a text: Latin and Devanagari digits, decimals. Single digits are ignored (list markers, "one"). */
export function numbersIn(text: string): string[] {
  const ascii = text.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
  return (ascii.match(/\d+(?:\.\d+)?/g) ?? []).filter((n) => n.length > 1 || n.includes("."));
}

/** Numbers that appear in one language's kit but not the other's (for "both" mode). */
export function numberMismatch(en: Kit, hi: Kit): string[] {
  const set = (k: Kit) => new Set(claimsOf(k).flatMap((c) => numbersIn(c.text)));
  const a = set(en);
  const b = set(hi);
  return [...[...a].filter((n) => !b.has(n)), ...[...b].filter((n) => !a.has(n))];
}
