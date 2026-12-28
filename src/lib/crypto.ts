import crypto from "node:crypto";
import { authSecret } from "./auth/secret";

/**
 * Encryption of teachers' data before it reaches the database (AES-256-GCM, a new random nonce each time).
 * Someone who gets a copy of the database, but not the server's secret, cannot read names, profiles, claims or notes.
 *
 * The key is derived from DATA_ENCRYPTION_KEY, or from AUTH_SECRET when that is not set. Changing the one in use
 * makes stored data unreadable. `context` (which field of which row) is authenticated with the text, so an
 * encrypted value copied into another row or column does not open.
 */
const PREFIX = "enc1:";
const NONCE = 12;
const TAG = 16;

const keys = new Map<string, Buffer>();
function key(purpose: string): Buffer {
  let k = keys.get(purpose);
  if (!k) {
    const root = process.env.DATA_ENCRYPTION_KEY ? Buffer.from(process.env.DATA_ENCRYPTION_KEY) : authSecret();
    keys.set(purpose, (k = Buffer.from(crypto.hkdfSync("sha256", root, "panda-fact-checker", purpose, 32))));
  }
  return k;
}

export const isSealed = (value: string): boolean => value.startsWith(PREFIX);

export function seal(text: string, context: string): string {
  const nonce = crypto.randomBytes(NONCE);
  const c = crypto.createCipheriv("aes-256-gcm", key("data-v1"), nonce, { authTagLength: TAG });
  c.setAAD(Buffer.from(context));
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return PREFIX + Buffer.concat([nonce, c.getAuthTag(), body]).toString("base64url");
}

/** The text, or null when it was changed, moved or sealed with another key. Text stored before encryption is returned as is. */
export function unseal(value: string, context: string): string | null {
  if (!isSealed(value)) return value;
  try {
    const raw = Buffer.from(value.slice(PREFIX.length), "base64url");
    const d = crypto.createDecipheriv("aes-256-gcm", key("data-v1"), raw.subarray(0, NONCE), { authTagLength: TAG });
    d.setAAD(Buffer.from(context));
    d.setAuthTag(raw.subarray(NONCE, NONCE + TAG));
    return Buffer.concat([d.update(raw.subarray(NONCE + TAG)), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/** A keyed fingerprint of a browser id: it can be looked up, but the id cannot be read back and used to sign in. */
export function fingerprint(id: string): string {
  return `fp1:${crypto.createHmac("sha256", key("device-v1")).update(id).digest("base64url")}`;
}
