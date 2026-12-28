import { connection } from "next/server";
import { z } from "zod";
import { sessionFromRequest } from "@/lib/auth/session";
import { crossSiteBlocked } from "@/lib/api/same-origin";
import { clientKey, rateLimit } from "@/lib/api/rate-limit";
import { QuotaExhaustedError } from "@/lib/gemini/client";
import { MAX_ANSWER_CHARS, checkAnswer } from "@/factcheck/agent";
import { addReviewItems } from "@/factcheck/review";
import { degradedNote } from "@/lib/check-outcome";

const Body = z
  .object({
    text: z.string().trim().min(20, "Paste an answer of at least a sentence.").max(MAX_ANSWER_CHARS, `Keep the answer under ${MAX_ANSWER_CHARS.toLocaleString("en-IN")} characters.`),
    cls: z.union([z.literal(10), z.literal(12)]).optional(),
    subject: z.string().max(60).optional(),
  })
  .strict();

const json = (status: number, error: string, message: string) => Response.json({ error, message }, { status });

/**
 * POST /api/check — fact-check an AI-generated answer against the NCERT textbooks.
 * Body { text, cls?, subject? }. Uncertain claims go to the teacher's review queue.
 */
export async function POST(request: Request) {
  await connection();
  const blocked = crossSiteBlocked(request);
  if (blocked) return blocked;
  const s = sessionFromRequest(request);
  if (!s) return json(401, "unauthorized", "Please sign in.");
  // Per teacher, and per network address: signing in again as someone new must not get round the first limit.
  const mine = rateLimit(`check:${s.id}`, Number(process.env.CHECK_RATE_PER_MIN ?? 6), 60_000);
  const limit = mine.ok ? rateLimit(`check-ip:${clientKey(request.headers)}`, Number(process.env.CHECK_RATE_PER_MIN_IP ?? 20), 60_000) : mine;
  if (!limit.ok) return json(429, "too_many_requests", `Too many checks in a minute. Try again in ${limit.retryAfterS} seconds.`);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json(400, "bad_request", parsed.error.issues[0]?.message ?? "That answer could not be checked.");

  try {
    const report = await checkAnswer(parsed.data);
    const review_added = await addReviewItems(
      s.id,
      report.claims
        .filter((c) => c.needs_review && c.decided_by !== "no_model")
        .map((c) => ({ source: "check" as const, claim: c.text, verdict: c.verdict, confidence: c.confidence, reason: c.reason, evidence: c.evidence })),
    );
    console.log(`[check] ${report.summary.claims} claims, ${report.meta.latency_ms.total} ms, ${report.meta.tokens.input + report.meta.tokens.output} tokens`);
    if (report.meta.degraded) console.warn(`[check] degraded: ${report.meta.degraded}`);
    const meta = { ...report.meta, degraded: report.meta.degraded && degradedNote(report.meta.degraded, report.summary) };
    return Response.json({ ...report, meta, review_added });
  } catch (err) {
    if (err instanceof QuotaExhaustedError) return json(503, "quota_exhausted", "Today's free AI quota is used up. Try again tomorrow.");
    console.error("[check] failed:", (err as Error).message);
    return json(500, "check_failed", "The check could not finish. Try again.");
  }
}
