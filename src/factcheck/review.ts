import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { changed, db, many, one } from "../lib/db";
import type { SourceRef } from "../agent/types";
import type { ClaimVerdict } from "../agent/verify";

/**
 * The human review queue: claims whose verdict the checker was unsure about (unverifiable, or confidence
 * below the threshold). The teacher confirms the verdict, corrects it, or dismisses the item. Every query
 * is scoped to the owner.
 */
export type ReviewStatus = "open" | "confirmed" | "corrected" | "dismissed";

export interface ReviewItem {
  id: string;
  created_at: string;
  source: "check" | "kit";
  ref: string | null;
  claim: string;
  verdict: ClaimVerdict;
  confidence: number;
  reason: string;
  evidence: SourceRef[];
  status: ReviewStatus;
  human_verdict: ClaimVerdict | null;
  note: string;
  resolved_at: string | null;
}

export interface NewReviewItem {
  source: "check" | "kit";
  ref?: string | null;
  claim: string;
  verdict: ClaimVerdict;
  confidence: number;
  reason: string;
  evidence?: SourceRef[];
}

export const REVIEW_LIMITS = { perRequest: 25, open: 500 } as const;

let ready: Promise<void> | null = null;

/** Create the table on databases made before this migration existed (the migration is idempotent). */
export function ensureReviewSchema(): Promise<void> {
  ready ??= (async () => {
    const d = await db();
    const sql = fs.readFileSync(path.join(process.cwd(), "supabase", "migrations", "20261224000000_review_queue.sql"), "utf8");
    for (const stmt of sql.split(/;\s*$/m).map((s) => s.replace(/^\s*--.*$/gm, "").trim()).filter(Boolean)) await d.query(stmt);
  })().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}

type Row = Omit<ReviewItem, "evidence" | "confidence"> & { evidence: string; confidence: number | string };

const toItem = (r: Row): ReviewItem => ({ ...r, confidence: Number(r.confidence), evidence: safeJson(r.evidence) });

function safeJson(s: string): SourceRef[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Queue items for a teacher; skips claims already open for them. Returns how many were added. */
export async function addReviewItems(teacherId: string, items: NewReviewItem[]): Promise<number> {
  await ensureReviewSchema();
  const open = await one<{ n: number }>("SELECT count(*)::int AS n FROM review_items WHERE teacher_id = $1 AND status = 'open'", [teacherId]);
  const room = Math.max(0, REVIEW_LIMITS.open - (open?.n ?? 0));
  let added = 0;
  for (const it of items.slice(0, Math.min(REVIEW_LIMITS.perRequest, room))) {
    const dup = await one("SELECT 1 FROM review_items WHERE teacher_id = $1 AND status = 'open' AND claim = $2", [teacherId, it.claim]);
    if (dup) continue;
    added += await changed(
      "INSERT INTO review_items (id, teacher_id, source, ref, claim, verdict, confidence, reason, evidence) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING 1",
      [crypto.randomUUID(), teacherId, it.source, it.ref ?? null, it.claim.slice(0, 2000), it.verdict, it.confidence, it.reason.slice(0, 1000), JSON.stringify((it.evidence ?? []).slice(0, 5))],
    );
  }
  return added;
}

export async function listReviewItems(teacherId: string, status: ReviewStatus | "all" = "open"): Promise<ReviewItem[]> {
  await ensureReviewSchema();
  const rows =
    status === "all"
      ? await many<Row>("SELECT * FROM review_items WHERE teacher_id = $1 ORDER BY created_at DESC LIMIT 200", [teacherId])
      : await many<Row>("SELECT * FROM review_items WHERE teacher_id = $1 AND status = $2 ORDER BY created_at DESC LIMIT 200", [teacherId, status]);
  return rows.map(toItem);
}

export async function countOpenReview(teacherId: string): Promise<number> {
  await ensureReviewSchema();
  return (await one<{ n: number }>("SELECT count(*)::int AS n FROM review_items WHERE teacher_id = $1 AND status = 'open'", [teacherId]))?.n ?? 0;
}

/** Resolve an item: the teacher's verdict decides whether it was confirmed or corrected. */
export async function resolveReviewItem(
  teacherId: string,
  id: string,
  action: { status: "dismissed" } | { status: "reviewed"; human_verdict: ClaimVerdict; note?: string },
): Promise<ReviewItem | null> {
  await ensureReviewSchema();
  const row = await one<Row>("SELECT * FROM review_items WHERE id = $1 AND teacher_id = $2", [id, teacherId]);
  if (!row) return null;
  if (action.status === "dismissed") {
    await changed("UPDATE review_items SET status = 'dismissed', resolved_at = public.utc_now_text() WHERE id = $1 AND teacher_id = $2 RETURNING 1", [id, teacherId]);
  } else {
    const status = action.human_verdict === row.verdict ? "confirmed" : "corrected";
    await changed(
      "UPDATE review_items SET status = $3, human_verdict = $4, note = $5, resolved_at = public.utc_now_text() WHERE id = $1 AND teacher_id = $2 RETURNING 1",
      [id, teacherId, status, action.human_verdict, (action.note ?? "").slice(0, 1000)],
    );
  }
  const updated = await one<Row>("SELECT * FROM review_items WHERE id = $1 AND teacher_id = $2", [id, teacherId]);
  return updated ? toItem(updated) : null;
}

/** How often people agreed with the checker's uncertain verdicts (a signal for tuning the threshold). */
export async function reviewAgreement(teacherId: string): Promise<{ reviewed: number; confirmed: number; corrected: number }> {
  await ensureReviewSchema();
  const r = await one<{ confirmed: number; corrected: number }>(
    "SELECT count(*) FILTER (WHERE status = 'confirmed')::int AS confirmed, count(*) FILTER (WHERE status = 'corrected')::int AS corrected FROM review_items WHERE teacher_id = $1",
    [teacherId],
  );
  return { reviewed: (r?.confirmed ?? 0) + (r?.corrected ?? 0), confirmed: r?.confirmed ?? 0, corrected: r?.corrected ?? 0 };
}
