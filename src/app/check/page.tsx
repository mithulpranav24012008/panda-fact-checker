import type { Metadata } from "next";
import { connection } from "next/server";
import { requireTeacher } from "@/lib/auth/current";
import { getProfile, teacherLang } from "@/lib/profile";
import { PageShell } from "@/components/page-shell";
import { FactCheck } from "@/components/fact-check";

export const metadata: Metadata = { title: "Fact check · Panda Teacher Companion" };

/** Reads the session cookie before rendering (to redirect signed-out visitors), so this route renders per request. */
export const instant = false;

export default async function CheckPage() {
  const teacher = await requireTeacher("/check");
  await connection();
  const [lang, profile] = await Promise.all([teacherLang(teacher.id), getProfile(teacher.id)]);
  const subjects = (profile?.subjects ?? []).map((s) => ({ cls: Number(s.slice(0, 2)) as 10 | 12, subject: s.slice(3) }));
  return (
    <PageShell
      lang={lang}
      teacher={teacher.name}
      title="Fact check"
      titleHi="तथ्य जाँच"
      intro="Paste an answer from any AI tool. Each claim is checked against the NCERT textbooks: supported, contradicted, or can't be verified, with how sure the checker is. Calculations are recomputed, textbook references are looked up, and you get a corrected answer with sources."
      introHi="किसी भी AI टूल का उत्तर चिपकाएँ। हर दावे की जाँच NCERT पुस्तकों से होती है: समर्थित, विरोधाभासी, या जाँच नहीं हो सकी — और जाँचकर्ता कितना निश्चित है। गणनाएँ दोबारा की जाती हैं, पुस्तक के संदर्भ देखे जाते हैं, और स्रोतों के साथ सुधारा गया उत्तर मिलता है।"
    >
      <FactCheck language={lang} subjects={subjects} />
    </PageShell>
  );
}
