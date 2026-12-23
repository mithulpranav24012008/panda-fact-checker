import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ptc-profile-test-"));
process.env.APP_DATA_DIR = tmp; // the generated sign-in secret goes here

const { TeacherProfile, profileDefaults, subjectsFor } = await import("@/lib/profile-schema");
const { getProfile, saveProfile } = await import("@/lib/profile");
const { createTeacherSession } = await import("@/lib/auth/session");

describe("teacher profile", () => {
  it("needs a class, a subject in a chosen class, and a language", async () => {
    expect(TeacherProfile.safeParse({ classes: [10], subjects: ["10:Science"], language: "en" }).success).toBe(true);
    expect(TeacherProfile.safeParse({ classes: [], subjects: ["10:Science"], language: "en" }).success).toBe(false);
    expect(TeacherProfile.safeParse({ classes: [10], subjects: [], language: "en" }).success).toBe(false);
    expect(TeacherProfile.safeParse({ classes: [10], subjects: ["12:Physics"], language: "en" }).success).toBe(false);
    expect(TeacherProfile.safeParse({ classes: [11], subjects: ["10:Science"], language: "en" }).success).toBe(false);
    expect(TeacherProfile.safeParse({ classes: [10], subjects: ["Science"], language: "en" }).success).toBe(false);
    expect(TeacherProfile.safeParse({ classes: [10], subjects: ["10:Science"], language: "fr" }).success).toBe(false);
  });

  it("gives defaults: first class, their subject there if just one, their language", async () => {
    const p = { classes: [10, 12] as (10 | 12)[], subjects: ["10:Science", "12:Physics", "12:Chemistry"], language: "hi" as const };
    expect(subjectsFor(p, 12)).toEqual(["Physics", "Chemistry"]);
    expect(profileDefaults(p)).toEqual({ cls: 10, subject: "Science", language: "hi" });
    expect(profileDefaults({ ...p, classes: [12], subjects: ["12:Physics", "12:Chemistry"] })).toEqual({ cls: 12, subject: "", language: "hi" });
    expect(profileDefaults(null)).toEqual({ cls: 10, subject: "", language: "en" });
  });

  it("is saved per teacher, and missing until answered", async () => {
    const t = await createTeacherSession("Mrs. Rao", "device-aaaaaaaaaaaaaaaaaaaa");
    const other = await createTeacherSession("Mr. Sen", "device-bbbbbbbbbbbbbbbbbbbb");
    expect(await getProfile(t.id)).toBeNull();
    expect(await saveProfile(t.id, { classes: [12, 10, 10], subjects: ["12:Physics", "12:Physics"], language: "both" })).toBe(true);
    expect(await getProfile(t.id)).toEqual({ classes: [10, 12], subjects: ["12:Physics"], language: "both" });
    expect(await getProfile(other.id)).toBeNull();
  });
});
