import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fingerprint, isSealed, seal, unseal } from "../lib/crypto";
import { changed, db, many, one, type Db } from "../lib/db";
import type { SourceRef } from "./sources";
import type { ClaimVerdict } from "./verdicts";

/**
 * The human review queue: claims whose verdict the checker was unsure about (unverifiable, or confidence
 * below the threshold). The teacher confirms the verdict, corrects it, or dismisses the item. Every query
 * is scoped to the owner. The claim, reason, evidence and note are encrypted before they are stored; the
 * verdict, confidence and status stay readable so the queue can be filtered and counted.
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

/**
 * Create the table on databases made before this migration existed. Only when it is missing: running the
 * migration on every start made two servers starting together fail with "tuple concurrently updated".
 */
export function ensureReviewSchema(): Promise<void> {
  ready ??= (async () => {
    const d = await db();
    const [{ missing }] = await d.query<{ missing: boolean }>("SELECT to_regclass('public.review_items') IS NULL AS missing");
    if (missing) await createTable(d);
    // Housekeeping: a failure here must not close the page. It is tried again on the next start.
    await sealOldItems().catch((e) => console.warn("[review] older items not encrypted yet:", (e as Error).message));
  })().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}

async function createTable(d: Db): Promise<void> {
  const sql = fs.readFileSync(path.join(process.cwd(), "supabase", "migrations", "20261224000000_review_queue.sql"), "utf8");
  for (const stmt of sql.split(/;\s*$/m).map((s) => s.replace(/^\s*--.*$/gm, "").trim()).filter(Boolean)) await d.query(stmt);
}

type Row = Omit<ReviewItem, "evidence" | "confidence"> & { evidence: string; confidence: number | string };
type SecretField = "claim" | "reason" | "evidence" | "note";

const sealField = (id: string, field: SecretField, text: string) => seal(text, `review_items.${field}:${id}`);
const openField = (r: Pick<Row, "id" | SecretField>, field: SecretField) => unseal(r[field], `review_items.${field}:${r.id}`);

const toItem = (r: Row): ReviewItem => ({
  ...r,
  claim: openField(r, "claim") ?? "This item can no longer be read.",
  reason: openField(r, "reason") ?? "",
  note: openField(r, "note") ?? "",
  evidence: safeJson(openField(r, "evidence") ?? "[]"),
  confidence: Number(r.confidence),
});

/**
 * Encrypt items, and the teachers they belong to, saved before encryption was added. Teachers without review
 * items are left alone: the database is shared with an older app that reads its own rows as plain text.
 * Only where the key is the one readers use: in production, or
 * with the local database. A preview or a laptop pointed at the live database could have another key.
 */
async function sealOldItems(): Promise<void> {
  if (process.env.DATABASE_URL && process.env.VERCEL_ENV !== "production") return;
  const rows = await many<Pick<Row, "id" | SecretField>>("SELECT id, claim, reason, evidence, note FROM review_items WHERE claim NOT LIKE 'enc1:%' LIMIT 500");
  for (const r of rows) {
    const s = (field: SecretField) => (isSealed(r[field]) ? r[field] : sealField(r.id, field, r[field]));
    await many("UPDATE review_items SET claim = $2, reason = $3, evidence = $4, note = $5 WHERE id = $1 AND claim = $6", [r.id, s("claim"), s("reason"), s("evidence"), s("note"), r.claim]);
  }
  const teachers = await many<{ id: string; name: string; device: string | null; profile: string | null }>(
    "SELECT id, name, device, profile FROM teachers t WHERE name NOT LIKE 'enc1:%' AND EXISTS (SELECT 1 FROM review_items r WHERE r.teacher_id = t.id) LIMIT 500",
  );
  for (const t of teachers) {
    const device = t.device && !t.device.startsWith("fp1:") ? fingerprint(t.device) : t.device;
    const profile = t.profile && !isSealed(t.profile) ? seal(t.profile, `teachers.profile:${t.id}`) : t.profile;
    await many("UPDATE teachers SET name = $2, device = $3, profile = $4 WHERE id = $1 AND name = $5", [t.id, seal(t.name, `teachers.name:${t.id}`), device, profile, t.name]);
  }
}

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
  const open = await many<{ id: string; claim: string }>("SELECT id, claim FROM review_items WHERE teacher_id = $1 AND status = 'open'", [teacherId]);
  const known = new Set(open.map((r) => unseal(r.claim, `review_items.claim:${r.id}`)));
  const room = Math.max(0, REVIEW_LIMITS.open - open.length);
  let added = 0;
  for (const it of items.slice(0, Math.min(REVIEW_LIMITS.perRequest, room))) {
    const claim = it.claim.slice(0, 2000);
    if (known.has(claim)) continue;
    known.add(claim);
    const id = crypto.randomUUID();
    added += await changed(
      "INSERT INTO review_items (id, teacher_id, source, ref, claim, verdict, confidence, reason, evidence, note) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING 1",
      [id, teacherId, it.source, it.ref ?? null, sealField(id, "claim", claim), it.verdict, it.confidence, sealField(id, "reason", it.reason.slice(0, 1000)), sealField(id, "evidence", JSON.stringify((it.evidence ?? []).slice(0, 5))), sealField(id, "note", "")],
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
      [id, teacherId, status, action.human_verdict, sealField(id, "note", (action.note ?? "").slice(0, 1000))],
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
