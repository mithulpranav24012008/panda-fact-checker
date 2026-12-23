import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { requireTeacher } from "@/lib/auth/current";
import { loadChapter } from "@/lib/syllabus/chapter";
import { PageShell } from "@/components/page-shell";
import { BookText } from "@/components/book-text";
import { teacherLang } from "@/lib/profile";
import { pick } from "@/lib/ui-text";
import { printedChapter } from "@/lib/syllabus/printed-chapter";

export const metadata: Metadata = { title: "Chapter · Panda Fact Checker" };

/** Reads the session cookie before rendering (to redirect signed-out visitors), so this route renders per request. */
export const instant = false;

const pageLabel = (a: number | null, b: number | null, ui: string) =>
  a == null ? null : b && b !== a ? pick(ui, `Pages ${a}–${b}`, `पृष्ठ ${a}–${b}`) : pick(ui, `Page ${a}`, `पृष्ठ ${a}`);

/** A chapter of an NCERT book, page by page: the text the fact checker searches. */
export default async function ChapterReader({ params }: { params: Promise<{ book: string; chapter: string }> }) {
  const teacher = await requireTeacher("/syllabus");
  await connection();
  const { book, chapter } = await params;
  if (!/^[a-z]{4,5}\d$/.test(book) || !/^\d{1,2}$/.test(chapter)) notFound();
  const view = await loadChapter(book, Number(chapter));
  if (!view) notFound();

  // The page's labels follow the teacher's language from Settings (not the book's edition).
  const ui = await teacherLang(teacher.id);
  const T = (en: string, hi: string) => pick(ui, en, hi);
  // Show a page label only where the page changes.
  const labels = view.passages.map((p) => pageLabel(p.page_start, p.page_end, ui));
  // An anchor (#page-N) at the first passage that contains each page, so a source can link to its exact page.
  const seen = new Set<number>();
  const anchors = view.passages.map((p) => {
    const out: number[] = [];
    if (p.page_start == null) return out;
    for (let n = p.page_start; n <= (p.page_end ?? p.page_start); n++) {
      if (seen.has(n)) continue;
      seen.add(n);
      out.push(n);
    }
    return out;
  });

  return (
    <PageShell
      lang={ui}
      teacher={teacher.name}
      title={`${printedChapter(view.book.book_code, view.chapter)}. ${view.title}`}
      intro={
        <>
          {T("Class", "कक्षा")} {view.cls} · {view.subject}{view.book.title !== view.subject ? ` · ${view.book.title}` : ""} ·{" "}
          <Link href={`/syllabus?class=${view.cls}`} className="text-brand underline underline-offset-2 hover:decoration-2">{T("All chapters", "सभी अध्याय")}</Link>
        </>
      }
    >
      <div className="flex flex-wrap gap-2">
        <a href={view.pdfUrl} target="_blank" rel="noreferrer" className="rounded-pill border border-line bg-card px-5 py-2.5 font-semibold hover:border-brand">
          {pick(ui, `Open the ${view.publisher} PDF ↗`, `${view.publisher} PDF खोलें ↗`)}
        </a>
        {view.pair && (
          <Link href={`/syllabus/${view.pair.book_code}/${view.chapter}`} className="rounded-pill border border-line bg-card px-5 py-2.5 font-semibold hover:border-brand">
            {view.pair.medium === "hi" ? T("Read in Hindi", "हिन्दी में पढ़ें") : view.pair.medium === "ur" ? T("Read in Urdu", "उर्दू में पढ़ें") : T("Read in English", "अंग्रेज़ी में पढ़ें")}
          </Link>
        )}
      </div>

      {view.quality !== "ok" && (
        <p className="rounded-xl border border-warning/40 bg-warning/5 px-4 py-3 text-sm">
          {pick(ui, `This chapter was read from scanned pages (OCR), so the text below may contain recognition errors. The ${view.publisher} PDF has the original.`, `यह अध्याय स्कैन किए गए पृष्ठों (OCR) से पढ़ा गया है, इसलिए नीचे के पाठ में त्रुटियाँ हो सकती हैं। मूल पाठ ${view.publisher} PDF में है।`)}
        </p>
      )}

      <article lang={view.book.medium} dir={view.book.medium === "ur" ? "rtl" : undefined} className="rounded-card border border-card-border bg-card px-5 py-4 shadow-card sm:px-8">
        {view.passages.length === 0 && <p className="py-6 text-muted">{pick(ui, `No text is available for this chapter. Open the ${view.publisher} PDF instead.`, `इस अध्याय का पाठ उपलब्ध नहीं है। ${view.publisher} PDF खोलें।`)}</p>}
        {view.passages.map((p, i) => {
          const label = labels[i];
          const show = Boolean(label) && label !== labels.slice(0, i).findLast(Boolean);
          return (
            <section key={i} aria-label={label ?? undefined}>
              {anchors[i].map((n) => (
                <span key={n} id={`page-${n}`} className="block scroll-mt-24" aria-hidden />
              ))}
              {show && <p className="mt-6 border-t border-line pt-3 text-xs font-bold uppercase tracking-wide text-muted first:mt-2 first:border-0 first:pt-0">{label}</p>}
              <BookText text={p.text} />
            </section>
          );
        })}
      </article>

      <nav aria-label="Chapters" className="flex flex-wrap justify-between gap-3">
        {view.prev != null ? (
          <Link href={`/syllabus/${view.book.book_code}/${view.prev}`} className="rounded-pill border border-line bg-card px-5 py-2.5 font-semibold hover:border-brand">← Chapter {view.prev}</Link>
        ) : <span />}
        {view.next != null && (
          <Link href={`/syllabus/${view.book.book_code}/${view.next}`} className="rounded-pill border border-line bg-card px-5 py-2.5 font-semibold hover:border-brand">Chapter {view.next} →</Link>
        )}
      </nav>
      <p className="text-xs text-muted">Text © NCERT, extracted from the official textbook PDFs for teaching use.</p>
    </PageShell>
  );
}
