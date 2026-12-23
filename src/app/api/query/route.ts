import { connection } from "next/server";
import { runAgent } from "@/agent";
import { QueryRequest } from "@/lib/api/schemas";
import { rateLimit } from "@/lib/api/rate-limit";
import { crossSiteBlocked } from "@/lib/api/same-origin";
import { QuotaExhaustedError } from "@/lib/gemini/client";
import { sessionFromRequest } from "@/lib/auth/session";
import { saveKit } from "@/lib/history";
import { addReviewItems } from "@/factcheck/review";

/** POST /api/query — ask the agent. Body: { query, language?, filters?, previous? }. */
export async function POST(request: Request) {
  await connection();
  const blocked = crossSiteBlocked(request);
  if (blocked) return blocked;
  const requestId = crypto.randomUUID().slice(0, 8);
  const t0 = Date.now();

  const session = sessionFromRequest(request);
  if (!session) {
    return Response.json({ error: "unauthorized", message: "Please sign in as a teacher." }, { status: 401, headers: { "X-Request-Id": requestId } });
  }

  const limit = rateLimit(session.id, Number(process.env.RATE_LIMIT_PER_MIN ?? 12), 60_000);
  if (!limit.ok) {
    return Response.json(
      { error: "too_many_requests", message: `Too many questions in a minute. Try again in ${limit.retryAfterS} seconds.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterS), "X-Request-Id": requestId } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request", message: "The request body must be JSON." }, { status: 400 });
  }
  const parsed = QueryRequest.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "bad_request", message: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }

  try {
    const res = await runAgent(parsed.data);
    const historyId = res.kind === "kit" ? await saveKit(session.id, parsed.data.query, res) : null;
    // Uncertain claims in the kit go to the teacher's review queue (a failure here must not lose the kit).
    if (res.kind === "kit" && res.meta.review?.length) {
      await addReviewItems(session.id, res.meta.review.map((r) => ({ source: "kit" as const, ref: historyId, ...r }))).catch((e) => console.warn("[query] review queue:", (e as Error).message));
    }
    // Log without the question text or anything personal.
    console.log(`[query ${requestId}] ${res.kind} in ${Date.now() - t0} ms`);
    const body = res.kind === "kit" ? { ...res, query: parsed.data.query, ...(historyId ? { history_id: historyId } : {}) } : res;
    return Response.json(body, { headers: { "X-Request-Id": requestId } });
  } catch (err) {
    if (err instanceof QuotaExhaustedError) {
      return Response.json(
        { error: "quota_exhausted", message: "Today's free AI quota is used up. Try again tomorrow, or add another API key." },
        { status: 503, headers: { "X-Request-Id": requestId } },
      );
    }
    const status = (err as { status?: number })?.status;
    console.error(`[query ${requestId}] failed after ${Date.now() - t0} ms: ${(err as Error).message?.slice(0, 200)}`);
    return Response.json(
      {
        error: status === 429 || status === 503 ? "busy" : "server_error",
        message: status === 429 || status === 503 ? "The AI service is busy right now. Please try again in a minute." : "Something went wrong while preparing the kit. Please try again.",
      },
      { status: status === 429 || status === 503 ? 503 : 500, headers: { "X-Request-Id": requestId } },
    );
  }
}
