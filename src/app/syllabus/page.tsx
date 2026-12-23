import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { requireTeacher } from "@/lib/auth/current";
import { loadCatalog } from "@/lib/syllabus/catalog";
import { PageShell } from "@/components/page-shell";
import { getProfile, teacherLang } from "@/lib/profile";
import { subjectsFor } from "@/lib/profile-schema";
import { booksForLanguage } from "@/lib/syllabus/editions";
import { printedChapter } from "@/lib/syllabus/printed-chapter";

export const metadata: Metadata = { title: "Textbooks · Panda Fact Checker" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Reads the session cookie before rendering (to redirect signed-out visitors), so this route renders per request. */
export const instant = false;

/**
 * The books and chapters of the teacher's own subjects (from sign-in / Settings), in the edition of their
 * language; each chapter opens the reader. Only their classes get a tab.
 */
export default async function SyllabusPage({ searchParams }: { searchParams: SearchParams }) {
  const teacher = await requireTeacher("/syllabus");
  await connection();
  const sp = await searchParams;
  const profile = await getProfile(teacher.id);
  const myClasses = (["10", "12"] as const).filter((c) => subjectsFor(profile, Number(c) as 10 | 12).length > 0);
  const classes = myClasses.length ? myClasses : (["10", "12"] as const);
  const asked = sp.class === "12" ? "12" : sp.class === "10" ? "10" : null;
  const cls = asked && (classes as readonly string[]).includes(asked) ? asked : classes[0];
  const catalog = await loadCatalog();
  const mine = subjectsFor(profile, Number(cls) as 10 | 12);
  const subjects = catalog[cls]
    .filter((s) => !mine.length || mine.includes(s.name))
    .map((s) => ({ ...s, books: booksForLanguage(s.books, profile?.language) }));
  const chapterCount = subjects.reduce((n, s) => n + s.books.reduce((m, b) => m + b.chapters.length, 0), 0);

  return (
    <PageShell
      lang={await teacherLang(teacher.id)}
      teacher={teacher.name}
      title="Textbooks"
      titleHi="पाठ्यपुस्तकें"
      introHi={`कक्षा ${cls} में आपके विषयों की पुस्तकें: ${subjects.length} विषय, ${chapterCount} अध्याय। ये वही पृष्ठ हैं जिनसे तथ्य-जाँच प्रमाण खोजती है।`}
      intro={`The books for your subjects in Class ${cls}: ${subjects.length} ${subjects.length === 1 ? "subject" : "subjects"}, ${chapterCount} chapters. These are the pages the fact checker searches for evidence.`}
    >
      {classes.length > 1 && (
      <nav aria-label="Class" className="flex gap-2">
        {classes.map((c) => (
          <Link
            key={c}
            href={`/syllabus?class=${c}`}
            aria-current={cls === c ? "page" : undefined}
            className={`rounded-pill border px-5 py-2 font-semibold ${cls === c ? "border-brand bg-brand-tint text-brand" : "border-line hover:border-brand"}`}
          >
            Class {c}
          </Link>
        ))}
      </nav>
      )}

      <div className="flex flex-col gap-4">
        {subjects.map((s) => (
          <details key={s.name} className="group rounded-card border border-card-border bg-card shadow-card" open={subjects.length <= 4}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
              <span className="font-display text-lg font-bold text-ink">{s.name}</span>
              <span className="text-sm text-muted">
                {s.books.length} {s.books.length === 1 ? "book" : "books"} <span aria-hidden className="ml-1 inline-block transition-transform group-open:rotate-90">›</span>
              </span>
            </summary>
            <div className="grid gap-5 border-t border-line px-5 py-4 md:grid-cols-2">
              {s.books.map((b) => (
                <section key={b.book_code} className="min-w-0" lang={b.medium} dir={b.medium === "ur" ? "rtl" : undefined}>
                  <h3 className="font-semibold text-ink">
                    {b.title}
                  </h3>
                  <ol className="mt-2 flex flex-col gap-1">
                    {b.chapters.map((c) => (
                      <li key={c.chapter}>
                        <Link
                          href={`/syllabus/${b.book_code}/${c.chapter}`}
                          className="flex gap-2 rounded-lg px-2 py-1 text-sm hover:bg-brand-tint"
                        >
                          <span className="w-6 shrink-0 text-right text-muted">{printedChapter(b.book_code, c.chapter)}</span>
                          <span className="min-w-0">{c.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </div>
          </details>
        ))}
      </div>
    </PageShell>
  );
}
