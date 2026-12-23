import path from "node:path";
import { many } from "../db";
import type { SearchFilters } from "./types";

/** Folder of local index files kept for the ingest scripts (the app itself reads the database). */
export function indexDir(): string {
  return process.env.INDEX_DIR ?? path.join(process.cwd(), "data", "index");
}

let books: { book_code: string; class: number; subject: string }[] | null = null;

/** Every book in the index (code, class, subject), for resolving hints like "Physics Part 1". */
export async function listBooks(): Promise<{ book_code: string; class: number; subject: string }[]> {
  books ??= await many<{ book_code: string; class: number; subject: string }>("SELECT DISTINCT book_code, class, subject FROM chunks");
  return books;
}

/**
 * SQL WHERE fragment for the filters on table alias `c`, with $n placeholders numbered from `first`,
 * and the values for them in order.
 */
export function filterSql(f: SearchFilters = {}, first = 1): { where: string; params: unknown[] } {
  const clauses: string[] = [];
  const params: unknown[] = [];
  const add = (sql: (n: string) => string, value: unknown) => {
    params.push(value);
    clauses.push(sql(`$${first + params.length - 1}`));
  };
  if (f.classes?.length) add((n) => `c.class = ANY(${n}::int[])`, f.classes);
  if (f.subjects?.length) add((n) => `c.subject = ANY(${n}::text[])`, f.subjects);
  if (f.media?.length) add((n) => `c.medium = ANY(${n}::text[])`, f.media);
  if (f.book_codes?.length) add((n) => `c.book_code = ANY(${n}::text[])`, f.book_codes);
  if (f.chapter != null) add((n) => `c.chapter = ${n}`, f.chapter);
  // Urdu-medium pages are only searched when asked for:
  // an Urdu book, the Urdu subject, the Urdu medium, or a question typed in Urdu.
  const asksUrdu = f.includeUrdu || f.media?.includes("ur") || f.subjects?.includes("Urdu") || f.book_codes?.some((b) => /^[jl]u/.test(b));
  if (!asksUrdu) clauses.push("c.medium != 'ur'");
  return { where: clauses.length ? clauses.join(" AND ") : "TRUE", params };
}
