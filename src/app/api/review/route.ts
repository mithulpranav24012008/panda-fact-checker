import { connection } from "next/server";
import { sessionFromRequest } from "@/lib/auth/session";
import { listReviewItems, reviewAgreement, type ReviewStatus } from "@/factcheck/review";

const STATUSES = ["open", "confirmed", "corrected", "dismissed", "all"] as const;

/** GET /api/review?status=open — the teacher's review queue. */
export async function GET(request: Request) {
  await connection();
  const s = sessionFromRequest(request);
  if (!s) return Response.json({ error: "unauthorized", message: "Please sign in." }, { status: 401 });
  const q = new URL(request.url).searchParams.get("status") ?? "open";
  const status = (STATUSES as readonly string[]).includes(q) ? (q as ReviewStatus | "all") : "open";
  const [items, agreement] = await Promise.all([listReviewItems(s.id, status), reviewAgreement(s.id)]);
  return Response.json({ items, agreement });
}
