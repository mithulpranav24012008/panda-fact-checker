import type { Metadata } from "next";
import Link from "next/link";
import { currentTeacher } from "@/lib/auth/current";
import { PageShell } from "@/components/page-shell";
import { teacherLang } from "@/lib/profile";

export const metadata: Metadata = { title: "About · Panda Fact Checker" };

const STEPS = [
  { title: "Split into claims", body: "Gemini breaks the answer into single, checkable facts: definitions, numbers, names, cause and effect, calculations. Without a model, sentences are used." },
  { title: "Find textbook evidence", body: "Each claim is searched in 18,976 passages from the CBSE Class 10 and 12 NCERT books, by keywords and by meaning (pgvector), and the best passages are kept." },
  { title: "Judge every claim", body: "Each claim is marked supported, contradicted or can't verify, with a confidence from 0 to 1 and the passages that decide it. The judge is told not to use its own knowledge." },
  { title: "Check sums and references", body: "Written calculations are recomputed, and chapter, title, example, exercise and figure references are looked up in the books. No model is needed for this." },
  { title: "Correct the answer", body: "Contradicted facts and wrong sums are fixed, made-up references removed, and unverifiable claims flagged, with [S1], [S2] citations to the passages." },
  { title: "Ask a person when unsure", body: "Claims the textbook does not cover, or verdicts under 60% confidence, go to the Review queue, where the teacher gives the final verdict." },
];

export const instant = false;

export default async function AboutPage() {
  const teacher = await currentTeacher();
  return (
    <PageShell
      lang={teacher ? await teacherLang(teacher.id) : "en"}
      teacher={teacher?.name}
      title="About"
      titleHi="परिचय"
      intro="Panda Fact Checker checks AI-generated answers about CBSE Class 10 and 12 content against the NCERT textbooks, claim by claim."
      introHi="पांडा फ़ैक्ट चेकर CBSE कक्षा 10 और 12 के बारे में AI के उत्तरों की NCERT पुस्तकों से दावा-दर-दावा जाँच करता है।"
    >
      <section className="rounded-card border border-card-border bg-card p-6 shadow-card">
        <h2 className="font-display text-xl font-bold">How a check works</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-tint text-sm font-bold text-brand">{i + 1}</span>
              <span>
                <span className="font-semibold text-ink">{s.title}</span>
                <span className="mt-1 block text-sm text-muted">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section className="rounded-card border border-card-border bg-card p-6 shadow-card">
        <h2 className="font-display text-xl font-bold">Measured, not claimed</h2>
        <p className="mt-2 text-muted">
          A benchmark of 119 answers, most built from real NCERT sentences, 71 of them with one planted error (a changed number, a swapped opposite, an invented detail, a fake chapter reference, a wrong title, a wrong sum), measures precision, recall, F1, false alarms, correction accuracy, citation validity, latency and tokens. It catches 70 of the 71 planted errors and wrongly flags 6 of the 48 correct answers. On a second set of 110 answers that was not used to improve the checker, it catches 63 of 70 planted errors and wrongly flags 2 of 40 correct answers. Run it with <code>npm run eval:hallu</code>.
        </p>
      </section>
      <section className="rounded-card border border-card-border bg-card p-6 shadow-card">
        <h2 className="font-display text-xl font-bold">Limits</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
          <li>Evidence comes only from the NCERT and CBSE books indexed here. A true fact that is not in them is marked “can&apos;t verify”, by design.</li>
          <li>The confidence score is the model&apos;s own estimate; the Review queue shows how often teachers agree with the verdicts it was unsure about.</li>
          <li>Many Hindi-medium pages were read from scans (OCR), so Hindi evidence may carry small recognition errors.</li>
        </ul>
      </section>
      <p className="text-sm text-muted">
        Textbook content © NCERT. Search runs with an open-source embedding model; claims are judged with the Google Gemini API. We store only the name you sign in with, your subjects, and your review queue. Built by Team Render Nest for PS01 of the LearningPanda National AI Agent Hackathon.{" "}
        <Link href="/" className="text-brand underline underline-offset-2 hover:decoration-2">
          Check an answer
        </Link>
      </p>
    </PageShell>
  );
}
