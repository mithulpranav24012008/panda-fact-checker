import { z } from "zod";

/**
 * What a teacher teaches, asked once after the first sign-in and changeable in Settings.
 * Subjects are per class ("10:Science", "12:Physics"), because the two classes have different subjects.
 * Sets the subjects the fact checker offers to search. Kept free of server code (the forms use it).
 */
export const TeacherProfile = z
  .object({
    classes: z.array(z.union([z.literal(10), z.literal(12)])).min(1, "Pick at least one class.").max(2),
    subjects: z
      .array(z.string().regex(/^(10|12):[^:]{1,60}$/, "Subjects are stored as class:subject."))
      .min(1, "Pick at least one subject.")
      .max(20),
    language: z.enum(["en", "hi", "ta", "both"]),
  })
  .strict()
  .refine((p) => p.subjects.every((s) => p.classes.includes(Number(s.split(":")[0]) as 10 | 12)), { message: "Each subject must belong to a class you teach." });

export type TeacherProfile = z.infer<typeof TeacherProfile>;

/** The teacher's subjects for one class. */
export function subjectsFor(profile: TeacherProfile | null, cls: 10 | 12): string[] {
  return (profile?.subjects ?? []).filter((s) => s.startsWith(`${cls}:`)).map((s) => s.slice(s.indexOf(":") + 1));
}

/** Defaults for a form: the first class they teach, their subject there if they have just one, their language. */
export function profileDefaults(profile: TeacherProfile | null): { cls: 10 | 12; subject: string; language: "en" | "hi" | "ta" | "both" } {
  const cls = profile?.classes[0] ?? 10;
  const subs = subjectsFor(profile, cls);
  // "Both" is no longer offered: a profile saved with it works in English.
  return { cls, subject: subs.length === 1 ? subs[0] : "", language: profile?.language === "both" ? "en" : (profile?.language ?? "en") };
}
