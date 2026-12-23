import type { Metadata } from "next";
import { connection } from "next/server";
import { requireTeacher } from "@/lib/auth/current";
import { teacherLang } from "@/lib/profile";
import { listReviewItems, reviewAgreement } from "@/factcheck/review";
import { PageShell } from "@/components/page-shell";
import { ReviewQueue } from "@/components/review-queue";

export const metadata: Metadata = { title: "Review · Panda Teacher Companion" };

/** Reads the session cookie before rendering (to redirect signed-out visitors), so this route renders per request. */
export const instant = false;

export default async function ReviewPage() {
  const teacher = await requireTeacher("/review");
  await connection();
  const [lang, items, agreement] = await Promise.all([teacherLang(teacher.id), listReviewItems(teacher.id, "open"), reviewAgreement(teacher.id)]);
  return (
    <PageShell
      lang={lang}
      teacher={teacher.name}
      title="Review"
      titleHi="समीक्षा"
      intro="Claims the checker could not settle on its own: ones the textbook does not cover, or verdicts it was less than 60% sure of. Give your verdict, or dismiss the item."
      introHi="वे दावे जिन्हें जाँचकर्ता खुद तय नहीं कर सका: जो पुस्तक में नहीं हैं, या जिन पर वह 60% से कम निश्चित था। अपना निर्णय दें या आइटम हटाएँ।"
    >
      <ReviewQueue initial={items} agreement={agreement} language={lang} />
    </PageShell>
  );
}
