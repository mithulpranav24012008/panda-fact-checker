import type { Metadata } from "next";
import { connection } from "next/server";
import { requireTeacher } from "@/lib/auth/current";
import { getProfile } from "@/lib/profile";
import { loadCatalog } from "@/lib/syllabus/catalog";
import { PageShell } from "@/components/page-shell";
import { ProfileForm } from "@/components/profile-form";
import { teacherLang } from "@/lib/profile";

export const metadata: Metadata = { title: "Settings · Panda Fact Checker" };

/** Reads the session cookie, so this route renders per request. */
export const instant = false;

/** Change what the teacher teaches (asked once at the first sign-in). */
export default async function SettingsPage() {
  const teacher = await requireTeacher("/settings");
  await connection();
  const catalog = await loadCatalog();
  const subjects = { "10": catalog["10"].map((s) => s.name), "12": catalog["12"].map((s) => s.name) };
  return (
    <PageShell lang={await teacherLang(teacher.id)} teacher={teacher.name} title="Settings" titleHi="सेटिंग्स" introHi="वे कक्षाएँ, विषय और भाषा जिनसे तथ्य-जाँच शुरू होती है।" intro="The classes, subjects and language your fact checks start with.">
      <ProfileForm initial={await getProfile(teacher.id)} subjects={subjects} mode="settings" />
    </PageShell>
  );
}
