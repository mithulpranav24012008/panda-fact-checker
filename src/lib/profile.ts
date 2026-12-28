import { seal, unseal } from "./crypto";
import { changed, one } from "./db";
import { TeacherProfile } from "./profile-schema";
import { loadCatalog } from "./syllabus/catalog";
import { uiOf, type UiLang } from "./ui-text";

/** The teacher's saved profile, or null if they have not been asked yet. */
export async function getProfile(teacherId: string): Promise<TeacherProfile | null> {
  const row = await one<{ profile: string | null }>("SELECT profile FROM teachers WHERE id = $1", [teacherId]);
  const text = row?.profile ? unseal(row.profile, `teachers.profile:${teacherId}`) : null;
  if (!text) return null;
  const parsed = TeacherProfile.safeParse(JSON.parse(text));
  return parsed.success ? parsed.data : null;
}

/** Subjects that are not in the books for that class (empty when all are valid). */
export async function unknownSubjects(profile: TeacherProfile): Promise<string[]> {
  let catalog: Awaited<ReturnType<typeof loadCatalog>>;
  try {
    catalog = await loadCatalog();
  } catch {
    return []; // index not built: nothing to check against
  }
  return profile.subjects.filter((s) => {
    const [cls, name] = [s.slice(0, 2) as "10" | "12", s.slice(3)];
    return !catalog[cls]?.some((x) => x.name === name);
  });
}

export async function saveProfile(teacherId: string, profile: TeacherProfile): Promise<boolean> {
  const clean: TeacherProfile = { ...profile, classes: [...new Set(profile.classes)].sort(), subjects: [...new Set(profile.subjects)] };
  return (await changed("UPDATE teachers SET profile = $1 WHERE id = $2 RETURNING 1", [seal(JSON.stringify(clean), `teachers.profile:${teacherId}`), teacherId])) > 0;
}

/** The teacher's saved language as an interface language (English when none is saved or it is "both"). */
export async function teacherLang(teacherId: string): Promise<UiLang> {
  return uiOf((await getProfile(teacherId))?.language);
}

/** The language picked on the sign-in page, kept until the first-sign-in question uses it. */
export const LANG_COOKIE = "ptc_lang";

export function signInLanguage(value: string | undefined): "en" | "hi" | "ta" | "both" | undefined {
  return value === "en" || value === "hi" || value === "ta" || value === "both" ? value : undefined;
}
