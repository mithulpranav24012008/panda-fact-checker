import crypto from "node:crypto";
import { fingerprint, isSealed, seal, unseal } from "../crypto";
import { many } from "../db";
import { authSecret } from "./secret";

/**
 * Signed-cookie sessions. The cookie holds {teacher id, name, role, expiry} plus an HMAC-SHA256 signature,
 * so it cannot be forged or edited without the secret. Only teachers can sign in; there is no student role.
 */
export const SESSION_COOKIE = "ptc_session";
export const SESSION_DAYS = 7;

export interface Session {
  id: string;
  name: string;
  role: "teacher";
  exp: number;
}

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (payload: string, key: Buffer) => crypto.createHmac("sha256", key).update(payload).digest("base64url");

export function encodeSession(s: Session, key = authSecret()): string {
  const payload = b64(JSON.stringify(s));
  return `${payload}.${sign(payload, key)}`;
}

/** The session in a cookie value, or null if it is missing, tampered with or expired. */
export function decodeSession(value: string | undefined, key = authSecret(), now = Date.now()): Session | null {
  if (!value) return null;
  const [payload, sig] = value.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload, key);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    if (s.role !== "teacher" || typeof s.id !== "string" || s.exp < now) return null;
    return s;
  } catch {
    return null;
  }
}

export const DEVICE_COOKIE = "ptc_device";

/** A new random browser id for demo sign-in. */
export function newDeviceId(): string {
  return crypto.randomBytes(18).toString("base64url");
}

/** Only well-formed device ids are trusted (they are random, so this only rejects junk). */
export function validDeviceId(v: string | undefined): v is string {
  return Boolean(v && /^[A-Za-z0-9_-]{20,40}$/.test(v));
}

type TeacherRow = { id: string; name: string; device: string; profile: string | null };

/**
 * Session for a demo teacher. A teacher is a name in one browser (device id): signing in again in the
 * same browser with the same name returns the same teacher and their review queue, while the same name
 * typed in another browser is a different teacher, so nobody can open someone else's queue by name.
 */
export async function createTeacherSession(name: string, device: string): Promise<Session> {
  const clean = name.replace(/\s+/g, " ").trim().slice(0, 60) || "Demo Teacher";
  const tag = fingerprint(device);
  // Names are encrypted, so compare them here. Rows made before encryption hold the browser id itself.
  const rows = await many<TeacherRow>("SELECT id, name, device, profile FROM teachers WHERE device IN ($1, $2) ORDER BY created_at LIMIT 200", [tag, device]);
  const existing = rows.find((r) => unseal(r.name, `teachers.name:${r.id}`) === clean);
  const id = existing?.id ?? crypto.randomUUID();
  if (!existing) await many("INSERT INTO teachers (id, name, device) VALUES ($1, $2, $3)", [id, seal(clean, `teachers.name:${id}`), tag]);
  else if (existing.device !== tag || !isSealed(existing.name)) {
    const profile = existing.profile && !isSealed(existing.profile) ? seal(existing.profile, `teachers.profile:${id}`) : existing.profile;
    await many("UPDATE teachers SET name = $2, device = $3, profile = $4 WHERE id = $1", [id, seal(clean, `teachers.name:${id}`), tag, profile]);
  }
  return { id, name: clean, role: "teacher", exp: Date.now() + SESSION_DAYS * 86_400_000 };
}

export const deviceCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 365 * 86_400,
};

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_DAYS * 86_400,
};

/** Read the session from the request's cookies (for route handlers). */
export function sessionFromRequest(request: Request): Session | null {
  const cookie = request.headers.get("cookie") ?? "";
  const m = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  return decodeSession(m ? decodeURIComponent(m[1]) : undefined);
}
