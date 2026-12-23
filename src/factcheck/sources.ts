import { cachedBookTitle } from "../lib/syllabus/catalog";
import { chapterPdfUrl } from "../lib/syllabus/pdf";
import type { SearchHit } from "../lib/search/types";

/** A textbook passage shown as evidence, with a link to the chapter PDF at its page. */
export interface SourceRef {
  id: string;
  book_code: string;
  book_title: string;
  class: number;
  subject: string;
  medium: "en" | "hi" | "sa" | "ur" | "fr";
  chapter: number | null;
  chapter_title: string;
  section: string | null;
  pages: string;
  source_url: string;
  quality: string;
}

/** Book title from the catalog (loaded by search before sources are shown). */
export function bookTitle(book_code: string): string {
  return cachedBookTitle(book_code) ?? book_code;
}

export function toSourceRef(h: SearchHit): SourceRef {
  const pages = h.page_start == null ? "" : h.page_end && h.page_end !== h.page_start ? `${h.page_start}–${h.page_end}` : `${h.page_start}`;
  return {
    id: h.id,
    book_code: h.book_code,
    book_title: bookTitle(h.book_code),
    class: h.class,
    subject: h.subject,
    medium: h.medium,
    chapter: h.chapter,
    chapter_title: h.chapter_title,
    section: h.section,
    pages,
    // #page=N opens the chapter PDF at the cited page (page numbers are positions in the chapter PDF).
    source_url: chapterPdfUrl(h.book_code, h.chapter, h.page_start),
    quality: h.quality,
  };
}
