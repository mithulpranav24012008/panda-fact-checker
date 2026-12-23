import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Use a throwaway data folder so tests never touch the real app database.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ptc-test-"));
process.env.APP_DATA_DIR = tmp; // the generated sign-in secret goes here
delete process.env.AUTH_SECRET;

const { createTeacherSession, decodeSession, encodeSession, sessionFromRequest, SESSION_COOKIE } = await import("@/lib/auth/session");

const key = Buffer.from("test-secret");
const DEVICE = "device-aaaaaaaaaaaaaaaaaaaa";
const OTHER_DEVICE = "device-bbbbbbbbbbbbbbbbbbbb";

describe("sessions", () => {
  const s = { id: "t1", name: "Mrs. Sharma", role: "teacher" as const, exp: Date.now() + 60_000 };

  it("round-trips a signed session", async () => {
    expect(decodeSession(encodeSession(s, key), key)).toEqual(s);
  });

  it("rejects a tampered payload or signature", async () => {
    const [payload, sig] = encodeSession(s, key).split(".");
    const forged = Buffer.from(JSON.stringify({ ...s, id: "someone-else" })).toString("base64url");
    expect(decodeSession(`${forged}.${sig}`, key)).toBeNull();
    expect(decodeSession(`${payload}.${sig.slice(0, -2)}xx`, key)).toBeNull();
    expect(decodeSession(encodeSession(s, Buffer.from("other-secret")), key)).toBeNull();
  });

  it("rejects expired sessions, junk and empty cookies", async () => {
    expect(decodeSession(encodeSession({ ...s, exp: Date.now() - 1 }, key), key)).toBeNull();
    expect(decodeSession("not-a-session", key)).toBeNull();
    expect(decodeSession(undefined, key)).toBeNull();
  });

  it("generates and keeps a secret when AUTH_SECRET is not set", async () => {
    const session = await createTeacherSession("Secret Test", DEVICE);
    const cookie = encodeSession(session);
    expect(fs.existsSync(path.join(tmp, "auth-secret"))).toBe(true);
    expect(decodeSession(cookie)?.name).toBe("Secret Test");
  });

  it("reads the session from a request's Cookie header", async () => {
    const session = await createTeacherSession("Header Test", DEVICE);
    const req = new Request("http://localhost/api/history", { headers: { cookie: `a=1; ${SESSION_COOKIE}=${encodeURIComponent(encodeSession(session))}` } });
    expect(sessionFromRequest(req)?.id).toBe(session.id);
    expect(sessionFromRequest(new Request("http://localhost/"))).toBeNull();
  });

  it("returns the same teacher when signing in again with the same name", async () => {
    const a = await createTeacherSession("  Mr.   Verma ", DEVICE);
    const b = await createTeacherSession("Mr. Verma", DEVICE);
    expect(a.name).toBe("Mr. Verma");
    expect(b.id).toBe(a.id);
    expect((await createTeacherSession("", DEVICE)).name).toBe("Demo Teacher");
  });

  it("gives the same name in another browser a different teacher", async () => {
    const here = await createTeacherSession("Mrs. Iyer", DEVICE);
    const elsewhere = await createTeacherSession("Mrs. Iyer", OTHER_DEVICE);
    expect(elsewhere.id).not.toBe(here.id);
  });
});
