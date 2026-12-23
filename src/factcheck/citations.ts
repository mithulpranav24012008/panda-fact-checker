/**
 * Citation checks: an AI answer that says "see NCERT Class 10 Science, Chapter 12 'Electricity', Example 12.3"
 * can be checked against the catalog and the indexed books without any model. A reference to a chapter,
 * example, exercise, figure or page that does not exist is a fabricated citation.
 */
import { many } from "../lib/db";
import { loadCatalog, type Catalog, type CatalogBook } from "../lib/syllabus/catalog";
import { printedChapter } from "../lib/syllabus/printed-chapter";
import { normaliseDigits } from "./math";

export type CitationStatus = "valid" | "fabricated" | "unclear";

export interface CitationCheck {
  /** The reference as written. */
  text: string;
  status: CitationStatus;
  reason: string;
  /** The book and printed chapter the reference resolved to, when it did. */
  resolved?: { book_code: string; book_title: string; chapter: number; chapter_title: string };
}

/** What a reference names; any part may be missing. */
export interface ParsedCitation {
  text: string;
  cls?: 10 | 12;
  subject?: string;
  chapter?: number;
  title?: string;
  example?: string;
  exercise?: string;
  figure?: string;
  page?: number;
}

const CLASS = /\b(?:class|कक्षा|std\.?|grade)\s*(10|12|x|xii)\b/i;
const CHAPTER = /\b(?:chapter|ch\.?|अध्याय|lesson)\s*(\d{1,2})\b/i;
const EXAMPLE = /\b(?:example|उदाहरण)\s*(\d{1,2}\.\d{1,2})\b/i;
const EXERCISE = /\b(?:exercise|ex\.?|प्रश्नावली)\s*(\d{1,2}\.\d{1,2})\b/i;
const FIGURE = /\b(?:fig(?:ure)?\.?|चित्र)\s*(\d{1,2}\.\d{1,2})\b/i;
const PAGE = /\b(?:page|pg\.?|p\.|पृष्ठ)\s*(\d{1,3})\b/i;
const QUOTED = /["“‘']([^"”’']{4,80})["”’']/;

/**
 * Split an answer into the sentences or bracketed spans that contain a reference. A span counts when it names
 * a chapter, example, exercise, figure or page.
 */
export function findCitations(text: string, subjects: string[]): ParsedCitation[] {
  const t = normaliseDigits(text);
  const spans = [...t.matchAll(/\(([^()]{6,200})\)|\[([^[\]]{6,200})\]/g)].map((m) => m[1] ?? m[2]);
  const sentences = t.split(/(?<=[.!?।])\s+(?=[A-Z"“(\[\u0900-\u097F])|\n+/);
  const out: ParsedCitation[] = [];
  const seen = new Set<string>();
  for (const raw of [...spans, ...sentences]) {
    const s = raw.trim();
    if (!s || !(CHAPTER.test(s) || EXAMPLE.test(s) || EXERCISE.test(s) || FIGURE.test(s) || PAGE.test(s))) continue;
    // A sentence that only contains a span we already took adds nothing.
    if (spans.some((sp) => s !== sp && s.includes(sp) && !CHAPTER.test(s.replace(sp, "")) && !EXAMPLE.test(s.replace(sp, "")))) continue;
    const p = parseCitation(s, subjects);
    const key = JSON.stringify({ ...p, text: undefined });
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}

export function parseCitation(s: string, subjects: string[]): ParsedCitation {
  const cls = s.match(CLASS)?.[1]?.toLowerCase();
  const subject = subjects
    .slice()
    .sort((a, b) => b.length - a.length)
    .find((name) => new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(s));
  const chapter = s.match(CHAPTER)?.[1];
  const page = s.match(PAGE)?.[1];
  return {
    text: s.length > 220 ? `${s.slice(0, 217)}…` : s,
    cls: cls === "10" || cls === "x" ? 10 : cls === "12" || cls === "xii" ? 12 : undefined,
    subject,
    chapter: chapter ? Number(chapter) : undefined,
    title: s.match(QUOTED)?.[1]?.trim(),
    example: s.match(EXAMPLE)?.[1],
    exercise: s.match(EXERCISE)?.[1],
    figure: s.match(FIGURE)?.[1],
    page: page ? Number(page) : undefined,
  };
}

/** Share of the words of `a` (3+ letters) that also appear in `b`. */
export function wordOverlap(a: string, b: string): number {
  const words = (x: string) => new Set(x.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []);
  const wa = words(a);
  if (wa.size === 0) return 0;
  const wb = words(b);
  return [...wa].filter((w) => wb.has(w)).length / wa.size;
}

interface Candidate {
  book: CatalogBook;
  cls: 10 | 12;
  subject: string;
  appChapter: number;
  printed: number;
  title: string;
}

/** Chapters the reference could mean, by class, subject, printed chapter number and title. */
function candidates(catalog: Catalog, p: ParsedCitation, scope?: { cls?: 10 | 12; subject?: string }): Candidate[] {
  const cls = p.cls ?? scope?.cls;
  const subject = p.subject ?? scope?.subject;
  const out: Candidate[] = [];
  for (const c of ["10", "12"] as const) {
    if (cls && Number(c) !== cls) continue;
    for (const s of catalog[c] ?? []) {
      if (subject && s.name.toLowerCase() !== subject.toLowerCase()) continue;
      for (const book of s.books) {
        if (book.medium === "ur") continue;
        for (const ch of book.chapters) {
          const printed = printedChapter(book.book_code, ch.chapter);
          out.push({ book, cls: Number(c) as 10 | 12, subject: s.name, appChapter: ch.chapter, printed, title: ch.title });
        }
      }
    }
  }
  return out;
}

/** The chapter's printed number from a dotted reference ("12.3" → 12). */
const chapterOfDotted = (x?: string) => (x ? Number(x.split(".")[0]) : undefined);

/** Check one parsed reference against the catalog, the question bank and the indexed book text. */
export async function verifyCitation(p: ParsedCitation, catalog: Catalog, scope?: { cls?: 10 | 12; subject?: string }): Promise<CitationCheck> {
  const chapterNo = p.chapter ?? chapterOfDotted(p.example) ?? chapterOfDotted(p.exercise) ?? chapterOfDotted(p.figure);
  const all = candidates(catalog, p, scope);
  if (all.length === 0) return { text: p.text, status: "unclear", reason: "The class or subject named is not one of the indexed CBSE books." };

  let pool = all;
  if (chapterNo != null) pool = pool.filter((c) => c.printed === chapterNo);
  if (p.title) {
    const titled = all.filter((c) => wordOverlap(p.title!, c.title) >= 0.6);
    if (chapterNo != null && titled.length > 0 && !titled.some((c) => c.printed === chapterNo)) {
      const real = titled[0];
      return {
        text: p.text,
        status: "fabricated",
        reason: `"${p.title}" is chapter ${real.printed} of ${real.book.title} (Class ${real.cls}), not chapter ${chapterNo}.`,
        resolved: resolved(real),
      };
    }
    if (titled.length > 0) pool = chapterNo != null ? pool.filter((c) => titled.includes(c)) : titled;
    else if (p.cls && p.subject) return { text: p.text, status: "fabricated", reason: `No Class ${p.cls} ${p.subject} chapter is titled "${p.title}".` };
  }
  if (chapterNo != null && pool.length === 0) {
    const named = [p.cls ? `Class ${p.cls}` : "", p.subject ?? ""].filter(Boolean).join(" ");
    return named
      ? { text: p.text, status: "fabricated", reason: `${named} has no chapter ${chapterNo}.` }
      : { text: p.text, status: "unclear", reason: `Chapter ${chapterNo} could not be matched to an indexed book.` };
  }
  // Only a chapter with no class/subject/title: too vague to call either way unless it matches exactly one book.
  const books = new Set(pool.map((c) => c.book.book_code));
  const specific = Boolean(p.cls && p.subject) || Boolean(p.title) || books.size === 1;

  // Example / exercise numbers must exist in the question bank for that chapter.
  for (const [kind, num] of [["example", p.example], ["exercise", p.exercise]] as const) {
    if (!num) continue;
    const codes = [...books];
    const rows = await many<{ book_code: string; chapter: number; number: string; exercise: string }>(
      kind === "example"
        ? "SELECT book_code, chapter, number, exercise FROM questions WHERE kind = 'example' AND book_code = ANY($1::text[])"
        : "SELECT book_code, chapter, number, exercise FROM questions WHERE kind = 'exercise' AND book_code = ANY($1::text[])",
      [codes],
    );
    const [ch, q] = num.split(".").map(Number);
    const hit = rows.find((r) =>
      kind === "example"
        ? printedChapter(r.book_code, r.chapter) === ch && Number(r.number.split(".").pop()) === q
        : printedChapter(r.book_code, r.chapter) === ch && new RegExp(`\\b${ch}\\.${q}\\b`).test(r.exercise),
    );
    const hasAny = rows.some((r) => printedChapter(r.book_code, r.chapter) === ch);
    if (hit) {
      const c = pool.find((x) => x.book.book_code === hit.book_code && x.appChapter === hit.chapter) ?? pool[0];
      return { text: p.text, status: "valid", reason: `${kind === "example" ? "Example" : "Exercise"} ${num} exists in ${c.book.title}.`, resolved: resolved(c) };
    }
    if (hasAny && specific) return { text: p.text, status: "fabricated", reason: `Chapter ${ch} of ${pool[0].book.title} has no ${kind} ${num}.`, resolved: resolved(pool[0]) };
    return { text: p.text, status: "unclear", reason: `Could not find ${kind} ${num} in the indexed question bank.` };
  }

  // Figures: the book text should mention "Fig. N.M" / "Figure N.M".
  if (p.figure) {
    const rows = await many<{ book_code: string }>(
      "SELECT DISTINCT book_code FROM chunks WHERE book_code = ANY($1::text[]) AND text ~* $2",
      [[...books], `(fig(ure)?\\.?|चित्र)\\s*${p.figure.replace(".", "\\.")}([^0-9]|$)`],
    );
    if (rows.length) {
      const c = pool.find((x) => x.book.book_code === rows[0].book_code) ?? pool[0];
      return { text: p.text, status: "valid", reason: `Figure ${p.figure} appears in ${c.book.title}.`, resolved: resolved(c) };
    }
    return specific
      ? { text: p.text, status: "fabricated", reason: `No Figure ${p.figure} was found in ${pool[0].book.title}.`, resolved: resolved(pool[0]) }
      : { text: p.text, status: "unclear", reason: `Figure ${p.figure} was not found in the indexed books.` };
  }

  // Pages: the chapter's chunks must cover the page.
  if (p.page != null && chapterNo != null && specific) {
    const c = pool[0];
    const row = await many<{ lo: number | null; hi: number | null }>(
      "SELECT min(page_start) AS lo, max(coalesce(page_end, page_start)) AS hi FROM chunks WHERE book_code = $1 AND chapter = $2",
      [c.book.book_code, c.appChapter],
    );
    const { lo, hi } = row[0] ?? {};
    if (lo != null && hi != null && (p.page < lo - 1 || p.page > hi + 1)) {
      return { text: p.text, status: "fabricated", reason: `Chapter ${c.printed} of ${c.book.title} is on pages ${lo}–${hi}, not page ${p.page}.`, resolved: resolved(c) };
    }
  }

  if (chapterNo != null && specific) {
    const c = pool[0];
    return { text: p.text, status: "valid", reason: `Chapter ${c.printed} of ${c.book.title} is "${c.title}".`, resolved: resolved(c) };
  }
  return { text: p.text, status: "unclear", reason: "The reference does not name a class and subject, so it could match several books." };
}

function resolved(c: Candidate): CitationCheck["resolved"] {
  return { book_code: c.book.book_code, book_title: c.book.title, chapter: c.printed, chapter_title: c.title };
}

/** Find and check every textbook reference in an answer. */
export async function checkCitations(text: string, scope?: { cls?: 10 | 12; subject?: string }): Promise<CitationCheck[]> {
  const catalog = await loadCatalog();
  const subjects = [...new Set([...(catalog["10"] ?? []), ...(catalog["12"] ?? [])].map((s) => s.name))];
  const found = findCitations(text, subjects).slice(0, 20);
  return Promise.all(found.map((p) => verifyCitation(p, catalog, scope)));
}
