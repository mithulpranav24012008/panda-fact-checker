import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Use a throwaway data folder so tests never touch the real app database.
process.env.APP_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "pfc-crypto-"));
delete process.env.AUTH_SECRET;
delete process.env.DATA_ENCRYPTION_KEY;

const { fingerprint, isSealed, seal, unseal } = await import("@/lib/crypto");
const { databaseTls } = await import("@/lib/db-tls");
const { many } = await import("@/lib/db");
const { createTeacherSession } = await import("@/lib/auth/session");
const { getProfile, saveProfile } = await import("@/lib/profile");
const { addReviewItems, listReviewItems, resolveReviewItem } = await import("@/factcheck/review");

const DEVICE = "device-cccccccccccccccccccc";

describe("field encryption", () => {
  it("round-trips any text and never gives the same output twice", () => {
    for (const text of ["", "The SI unit of resistance is the ohm.", "ओम का नियम ✓"]) expect(unseal(seal(text, "a"), "a")).toBe(text);
    expect(seal("same", "a")).not.toBe(seal("same", "a"));
  });

  it("does not open changed text, or text moved to another field", () => {
    const sealed = seal("secret", "claim:1");
    expect(unseal(sealed, "claim:2")).toBeNull();
    const raw = Buffer.from(sealed.slice(5), "base64url");
    raw[raw.length - 1] ^= 1;
    expect(unseal(`enc1:${raw.toString("base64url")}`, "claim:1")).toBeNull();
    expect(unseal("enc1:short", "claim:1")).toBeNull();
  });

  it("still reads text stored before encryption", () => {
    expect(unseal("plain", "a")).toBe("plain");
  });
});

describe("what the database holds", () => {
  it("encrypts items and their teachers saved before encryption, and leaves other teachers alone", async () => {
    await many("INSERT INTO teachers (id, name, device) VALUES ('p1', 'Plain One', 'device-eeeeeeeeeeeeeeeeeeee'), ('p2', 'Other App', 'device-ffffffffffffffffffff')");
    await many("INSERT INTO review_items (id, teacher_id, source, claim, verdict, confidence) VALUES ('r1', 'p1', 'check', 'Plain claim', 'unverifiable', 0.4)");
    const [item] = await listReviewItems("p1"); // the first use of the queue encrypts what is there
    expect(item.claim).toBe("Plain claim");
    const names = await many<{ id: string; name: string }>("SELECT id, name FROM teachers WHERE id IN ('p1', 'p2') ORDER BY id");
    expect(names.map((n) => isSealed(n.name))).toEqual([true, false]);
    expect((await createTeacherSession("Plain One", "device-eeeeeeeeeeeeeeeeeeee")).id).toBe("p1");
  });

  it("has no readable name, browser id, profile, claim, reason, evidence or note", async () => {
    const t = await createTeacherSession("Mrs. Readable", DEVICE);
    await saveProfile(t.id, { classes: [10], subjects: ["10:Science"], language: "en" });
    await addReviewItems(t.id, [{ source: "check", claim: "Readable claim", verdict: "unverifiable", confidence: 0.4, reason: "Readable reason", evidence: [] }]);
    const [item] = await listReviewItems(t.id);
    await resolveReviewItem(t.id, item.id, { status: "reviewed", human_verdict: "supported", note: "Readable note" });

    const stored = JSON.stringify([await many("SELECT * FROM teachers"), await many("SELECT * FROM review_items")]);
    expect(stored).not.toMatch(/Readable|Science/);
    expect(stored).not.toContain(DEVICE);

    expect((await getProfile(t.id))?.subjects).toEqual(["10:Science"]);
    expect((await listReviewItems(t.id, "all"))[0]).toMatchObject({ claim: "Readable claim", reason: "Readable reason", note: "Readable note" });
  });

  it("does not queue the same open claim twice", async () => {
    const t = await createTeacherSession("Twice", DEVICE);
    const item = { source: "check" as const, claim: "Same claim", verdict: "unverifiable" as const, confidence: 0.4, reason: "" };
    expect(await addReviewItems(t.id, [item, item])).toBe(1);
    expect(await addReviewItems(t.id, [item])).toBe(0);
  });

  it("finds a teacher saved before encryption and encrypts them on sign-in", async () => {
    const old = "device-dddddddddddddddddddd";
    await many("INSERT INTO teachers (id, name, device) VALUES ('old-1', 'Old Teacher', $1)", [old]);
    expect((await createTeacherSession("Old Teacher", old)).id).toBe("old-1");
    const [row] = await many<{ name: string; device: string }>("SELECT name, device FROM teachers WHERE id = 'old-1'");
    expect(isSealed(row.name)).toBe(true);
    expect(row.device).toBe(fingerprint(old));
    expect((await createTeacherSession("Old Teacher", old)).id).toBe("old-1");
  });
});

describe("database TLS", () => {
  it("checks Supabase's certificate, encrypts other remote hosts, and skips this computer", () => {
    expect(databaseTls("postgresql://u:p@aws-0-ap-south-1.pooler.supabase.com:6543/postgres")).toMatchObject({ rejectUnauthorized: true, minVersion: "TLSv1.2" });
    expect(databaseTls("postgres://u:p@db.example.org/x")).toBe("require");
    expect(databaseTls("postgres://u:p@evil-supabase.com.example.org/x")).toBe("require");
    expect(databaseTls("postgres://localhost:5432/x")).toBe(false);
  });
});
