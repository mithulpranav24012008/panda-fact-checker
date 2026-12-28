/**
 * A small in-memory rate limiter (sliding window per key). Enough for a single local server;
 * a hosted, multi-instance deployment would need a shared store.
 */
const hits = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): { ok: boolean; retryAfterS: number } {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return { ok: false, retryAfterS: Math.ceil((windowMs - (now - recent[0])) / 1000) };
  }
  // Forget idle keys now and then, so the map cannot grow without end.
  if (hits.size > 5000) for (const [k, ts] of hits) if (now - ts[ts.length - 1] >= windowMs) hits.delete(k);
  recent.push(now);
  hits.set(key, recent);
  return { ok: true, retryAfterS: 0 };
}

/** Best-effort client key from proxy headers, else a single shared key for local use. */
export function clientKey(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0].trim() || headers.get("x-real-ip") || "local";
}
