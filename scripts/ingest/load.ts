/**
 * Step 1 of ingestion: read the processed NCERT data repo, keep English, Hindi, Sanskrit and French books
 * (Urdu is left out: its scanned text is too garbled to cite),
 * re-chunk each part to retrieval size, link English and Hindi editions, clean chapter titles,
 * and write data/processed/chunks.jsonl + data/processed/books.json.
 *
 * Usage: npm run ingest:load
 */
import fs from "node:fs";
import path from "node:path";
import { glob } from "node:fs/promises";
import type { BookEntry, Chunk, Medium, PartKind, RawChunk, TextQuality } from "../../src/lib/syllabus/types";
import { rechunkPart } from "../../src/lib/syllabus/rechunk";
import { cleanTitle, isBogusTitle, pairBookCode, resolveTitle } from "../../src/lib/syllabus/titles";
import { devanagariShare } from "../../src/lib/text/tokens";
import { BOOKS_FILE, CHUNKS_FILE, DATA_REPO, MEDIUM_MAP, OVERRIDES_FILE, PROCESSED_DIR, EXTRA_BOOKS_DIR } from "./paths";

interface SourceBook {
  book_code: string;
  title: string;
  class: number;
  subject: string;
  medium: string;
}

function readJsonl<T>(file: string): T[] {
  return fs
    .readFileSync(file, "utf8")
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l) as T);
}

function partOf(raw: RawChunk): { kind: PartKind; key: string } | null {
  // Raw ids look like c10-jesc1-ch09-003, c12-leac2-zz-answers-001, c10-x-zz-appendix-1-002.
  const key = raw.id.split("-").slice(2, -1).join("-");
  if (raw.part === "chapter" && raw.chapter != null) return { kind: "chapter", key };
  if (raw.part === "answers") return { kind: "answers", key };
  if (raw.part === "appendix") return { kind: "appendix", key };
  return null; // prelims (foreword, contents) are not useful for teaching
}

async function main() {
  if (!fs.existsSync(DATA_REPO)) {
    throw new Error(`Data repo not found at ${DATA_REPO}. Set DATA_REPO_PATH to the ncert-cbse-10-12 checkout.`);
  }
  const overrides: Record<string, string> = JSON.parse(fs.readFileSync(OVERRIDES_FILE, "utf8"));
  delete overrides._comment;

  // Discover books.
  const books: { meta: SourceBook; dir: string }[] = [];
  const roots = [DATA_REPO, EXTRA_BOOKS_DIR].filter((r) => fs.existsSync(r));
  for (const root of roots) for await (const f of glob("cbse/class-*/*/*/book.json", { cwd: root })) {
    const meta = JSON.parse(fs.readFileSync(path.join(root, f), "utf8")) as SourceBook;
    if (!(meta.medium in MEDIUM_MAP)) continue;
    books.push({ meta, dir: path.dirname(path.join(root, f)) });
  }
  books.sort((a, b) => a.meta.book_code.localeCompare(b.meta.book_code));
  const known = new Set(books.map((b) => b.meta.book_code));

  // Load raw chunks per book and work out each book's real medium from its script
  // (a few Hindi books are filed as English in the source).
  const rawByBook = new Map<string, RawChunk[]>();
  const mediumByBook = new Map<string, Medium>();
  for (const { meta, dir } of books) {
    const raws: RawChunk[] = [];
    for await (const f of glob("*/chunks.jsonl", { cwd: dir })) raws.push(...readJsonl<RawChunk>(path.join(dir, f)));
    raws.sort((a, b) => a.id.localeCompare(b.id));
    // NCERT's server returns a stray file for a few chapter numbers (lhps108 and lhsy108 are an English page
    // from another book). Drop a chapter of a Hindi book that is not in Devanagari.
    const chapterText = new Map<number, string>();
    for (const r of raws) if (r.part === "chapter" && r.chapter != null) chapterText.set(r.chapter, (chapterText.get(r.chapter) ?? "") + " " + r.text.slice(0, 400));
    const stray = new Set([...chapterText].filter(([, t]) => meta.medium === "hindi" && devanagariShare(t) < 0.2).map(([ch]) => ch));
    const kept = raws.filter((r) => !(r.part === "chapter" && r.chapter != null && stray.has(r.chapter)));
    if (stray.size) console.warn(`  ${meta.book_code}: dropped chapter ${[...stray].join(", ")} (not in Hindi: a stray file)`);
    rawByBook.set(meta.book_code, kept);
    let medium = MEDIUM_MAP[meta.medium];
    const sample = raws.slice(0, 200).map((r) => r.text).join(" ");
    if (medium === "en" && devanagariShare(sample) > 0.5) {
      medium = "hi";
      console.warn(`  ${meta.book_code}: filed as English but written in Devanagari → treating as Hindi`);
    }
    mediumByBook.set(meta.book_code, medium);
  }

  // Clean source titles first, so Hindi fallbacks can borrow the English title of the paired chapter.
  const cleanTitleOf = new Map<string, string>(); // `${book}:${chapter}` → good title
  for (const { meta } of books) {
    const medium = mediumByBook.get(meta.book_code)!;
    for (const r of rawByBook.get(meta.book_code)!) {
      if (r.part !== "chapter" || r.chapter == null) continue;
      const key = `${meta.book_code}:${r.chapter}`;
      if (cleanTitleOf.has(key)) continue;
      const t = overrides[key] ?? cleanTitle(r.chapter_title);
      if (t && !isBogusTitle(t, medium)) cleanTitleOf.set(key, t);
    }
  }

  fs.mkdirSync(PROCESSED_DIR, { recursive: true });
  const out = fs.createWriteStream(CHUNKS_FILE);
  const bookEntries: BookEntry[] = [];
  let total = 0;

  for (const { meta } of books) {
    const medium = mediumByBook.get(meta.book_code)!;
    const pair = pairBookCode(meta.book_code, known);
    const groups = new Map<string, { kind: PartKind; raws: RawChunk[] }>();
    for (const r of rawByBook.get(meta.book_code)!) {
      const p = partOf(r);
      if (!p) continue;
      if (!groups.has(p.key)) groups.set(p.key, { kind: p.kind, raws: [] });
      groups.get(p.key)!.raws.push(r);
    }

    const entry: BookEntry = {
      book_code: meta.book_code,
      title: meta.title,
      class: meta.class,
      subject: meta.subject,
      medium,
      pair_book_code: pair,
      chapters: [],
    };

    for (const [key, { kind, raws }] of groups) {
      const first = raws[0];
      const chapter = kind === "chapter" ? first.chapter : null;
      const pairTitle = pair && chapter != null ? (cleanTitleOf.get(`${pair}:${chapter}`) ?? null) : null;
      const title =
        kind === "chapter"
          ? resolveTitle({ book_code: meta.book_code, chapter, medium, raw: first.chapter_title, pair_title: pairTitle }, overrides)
          : kind === "answers"
            ? medium === "en" || medium === "fr" ? "Answers" : "उत्तरमाला"
            : medium === "en" || medium === "fr" ? `Appendix ${key.split("-").pop()}` : `परिशिष्ट ${key.split("-").pop()}`;
      const quality = first.text_quality as TextQuality;

      const pieces = rechunkPart(
        raws.map((r) => ({
          text: r.text,
          section: cleanTitle(r.section) || "",
          page_start: r.page_start,
          page_end: r.page_end,
        })),
      );
      pieces.forEach((p, i) => {
        const chunk: Chunk = {
          id: `${meta.book_code}-${key}-${String(i + 1).padStart(3, "0")}`,
          book_code: meta.book_code,
          book_title: meta.title,
          class: meta.class,
          subject: meta.subject,
          medium,
          part: kind,
          part_key: key,
          chapter,
          chapter_title: title,
          section: p.section,
          page_start: p.page_start,
          page_end: p.page_end,
          quality,
          source_url: first.source_url,
          text: p.text,
          overlap_chars: p.overlap_chars,
          tokens: p.tokens,
          pair_book_code: pair,
        };
        out.write(JSON.stringify(chunk) + "\n");
      });
      total += pieces.length;
      entry.chapters.push({ part: kind, part_key: key, chapter, title, pair_title: pairTitle, chunk_count: pieces.length, quality });
    }
    entry.chapters.sort((a, b) => a.part_key.localeCompare(b.part_key));
    bookEntries.push(entry);
  }

  await new Promise<void>((resolve) => out.end(resolve));
  fs.writeFileSync(BOOKS_FILE, JSON.stringify(bookEntries, null, 2));
  const byMedium = bookEntries.reduce<Record<string, number>>((acc, b) => ({ ...acc, [b.medium]: (acc[b.medium] ?? 0) + 1 }), {});
  console.log(`Wrote ${total} chunks from ${bookEntries.length} books ${JSON.stringify(byMedium)}`);
  console.log(`  ${CHUNKS_FILE}\n  ${BOOKS_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
