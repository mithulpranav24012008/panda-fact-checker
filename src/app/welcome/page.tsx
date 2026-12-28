import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { requireSignedIn, safeNext } from "@/lib/auth/current";
import { loadCatalog } from "@/lib/syllabus/catalog";
import { pick, uiOf } from "@/lib/ui-text";
import { ProfileForm } from "@/components/profile-form";
import { cookies } from "next/headers";
import { LANG_COOKIE, getProfile, signInLanguage } from "@/lib/profile";
import { BrandMark } from "@/components/site-nav";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = { title: "Welcome · Panda Fact Checker" };

/** Reads the session cookie, so this route renders per request. */
export const instant = false;

/** Asked once, right after the first sign-in: which classes and subjects the teacher teaches. */
export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const teacher = await requireSignedIn();
  await connection();
  const next = safeNext((await searchParams).next);
  const language = signInLanguage((await cookies()).get(LANG_COOKIE)?.value);
  // Already answered: this page is not shown again (changes go through Settings).
  if (await getProfile(teacher.id)) redirect(next);
  const ui = uiOf(language);
  const catalog = await loadCatalog();
  const subjects = { "10": catalog["10"].map((s) => s.name), "12": catalog["12"].map((s) => s.name) };
  return (
    <>
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
        <BrandMark />
        <ThemeToggle />
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <div>
          <p className="font-semibold text-muted">{pick(ui, `Welcome, ${teacher.name}`, `स्वागत है, ${teacher.name}`, `வரவேற்கிறோம், ${teacher.name}`)}</p>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">{pick(ui, "What do you teach?", "आप क्या पढ़ाते हैं?", "நீங்கள் என்ன கற்பிக்கிறீர்கள்?")}</h1>
          <p className="mt-2 max-w-prose text-lg text-muted">
            {pick(ui, "So that checks look in your books first.", "ताकि जाँच पहले आपकी पुस्तकों में हो।", "சரிபார்ப்பு முதலில் உங்கள் புத்தகங்களில் தேட.")}
          </p>
        </div>
        <ProfileForm initial={null} defaultLanguage={language} subjects={subjects} mode="welcome" next={next} />
      </main>
    </>
  );
}
