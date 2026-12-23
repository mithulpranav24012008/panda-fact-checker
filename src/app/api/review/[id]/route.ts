import { connection } from "next/server";
import { z } from "zod";
import { sessionFromRequest } from "@/lib/auth/session";
import { crossSiteBlocked } from "@/lib/api/same-origin";
import { resolveReviewItem } from "@/factcheck/review";

const Patch = z.union([
  z.object({ status: z.literal("dismissed") }).strict(),
  z.object({ status: z.literal("reviewed"), human_verdict: z.enum(["supported", "contradicted", "unverifiable"]), note: z.string().max(1000).optional() }).strict(),
]);
const json = (status: number, error: string, message: string) => Response.json({ error, message }, { status });
const validId = (id: string) => /^[0-9a-f-]{36}$/.test(id);

/** PATCH /api/review/:id — give the teacher's verdict on a claim, or dismiss it. */
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  await connection();
  const blocked = crossSiteBlocked(request);
  if (blocked) return blocked;
  const s = sessionFromRequest(request);
  if (!s) return json(401, "unauthorized", "Please sign in.");
  const { id } = await ctx.params;
  const parsed = Patch.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json(400, "bad_request", "Choose supported, contradicted or unverifiable.");
  const item = validId(id) ? await resolveReviewItem(s.id, id, parsed.data) : null;
  return item ? Response.json({ item }) : json(404, "not_found", "This item is not in your review queue.");
}
