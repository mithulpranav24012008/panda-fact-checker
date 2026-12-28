import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { dataDir } from "../db";

let secret: Buffer | null = null;

/** AUTH_SECRET if set; otherwise a random secret generated once into data/auth-secret (git-ignored). */
export function authSecret(): Buffer {
  if (secret) return secret;
  if (process.env.AUTH_SECRET) return (secret = Buffer.from(process.env.AUTH_SECRET));
  // On a host with several server instances (Vercel), each would generate its own file: require the env var.
  if (process.env.VERCEL) throw new Error("AUTH_SECRET is not set");
  const file = path.join(dataDir(), "auth-secret");
  if (!fs.existsSync(file)) {
    fs.mkdirSync(dataDir(), { recursive: true });
    fs.writeFileSync(file, crypto.randomBytes(32).toString("base64url"), { mode: 0o600 });
  }
  return (secret = Buffer.from(fs.readFileSync(file, "utf8").trim()));
}
