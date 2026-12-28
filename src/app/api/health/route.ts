import { connection } from "next/server";
import { one } from "@/lib/db";
import { hasVectors } from "@/lib/search/vector";

/** GET /api/health: whether the checker can run. Says nothing about keys, models or where the data is kept. */
export async function GET() {
  await connection();
  let chunks = 0;
  try {
    chunks = (await one<{ n: number }>("SELECT COUNT(*)::int AS n FROM chunks"))!.n;
  } catch {
    /* index missing */
  }
  const indexOk = chunks > 0;
  const vectors = await hasVectors().catch(() => false);
  return Response.json({ ok: indexOk && Boolean(process.env.GEMINI_API_KEY), index: { keyword: indexOk, chunks, vectors } }, { status: indexOk ? 200 : 503 });
}
