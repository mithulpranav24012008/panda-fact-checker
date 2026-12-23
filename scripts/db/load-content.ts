/**
 * Copy the NCERT content built by `npm run ingest` into the app's database: Supabase when DATABASE_URL is set,
 * otherwise the local Postgres under data/pglite.
 *
 *   data/processed/books.json          → catalog_books
 *   data/index/fts.sqlite (chunks)     → chunks, with embeddings from data/index/vectors.bin + vector-ids.json
 *   data/index/fts.sqlite (vocabulary) → chunk_vocab
 *   data/index/fts.sqlite (questions)  → questions (leaving out data/answers/exclude.json; question-fixes.json applied)
 *
 * The content tables are replaced; teachers' data is never touched. With --app-data it also copies teachers,
 * kits, notes and LearningPanda token ids from a local data/app.db (a one-time move from the SQLite version).
 *
 * Usage: npm run db:load [-- --app-data]
 */
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { closeDb, db, usesSupabase, type Db } from "../../src/lib/db";

const ROOT = process.cwd();
const INDEX = process.env.INDEX_DIR ?? path.join(ROOT, "data", "index");
const BATCH = 400;

async function batches<T>(rows: T[], size: number, fn: (part: T[]) => Promise<void>, label: string) {
  for (let i = 0; i < rows.length; i += size) {
    await fn(rows.slice(i, i + size));
    process.stdout.write(`\r${label}: ${Math.min(i + size, rows.length)}/${rows.length}`);
  }
  if (rows.length) process.stdout.write("\n");
}

const col = <T, K extends keyof T>(rows: T[], k: K) => rows.map((r) => r[k] ?? null);

async function loadCatalog(d: Db) {
  const books = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "processed", "books.json"), "utf8")) as { book_code: string }[];
  await d.query("DELETE FROM catalog_books");
  // JSON goes in as text and is cast per row: a jsonb[] parameter would be encoded twice by the postgres driver.
  await d.query("INSERT INTO catalog_books (book_code, sort, entry) SELECT b, s, e::jsonb FROM unnest($1::text[], $2::int[], $3::text[]) AS x(b, s, e)", [
    books.map((b) => b.book_code),
    books.map((_, i) => i),
    books.map((b) => JSON.stringify(b)),
  ]);
  console.log(`catalog: ${books.length} books`);
}

interface ChunkRow {
  rowid: number;
  id: string;
  book_code: string;
  class: number;
  subject: string;
  medium: string;
  part: string;
  chapter: number | null;
  chapter_title: string;
  section: string | null;
  page_start: number | null;
  page_end: number | null;
  quality: string;
  pair_book_code: string | null;
  overlap_chars: number;
  text: string;
}

function vectors(): Map<string, string> | null {
  const bin = path.join(INDEX, "vectors.bin");
  const ids = path.join(INDEX, "vector-ids.json");
  if (!fs.existsSync(bin) || !fs.existsSync(ids)) return null;
  const meta = JSON.parse(fs.readFileSync(ids, "utf8")) as { dims: number; ids: string[] };
  if (meta.dims !== 384) throw new Error(`vectors are ${meta.dims}-d; the chunks.embedding column is 384-d`);
  const buf = fs.readFileSync(bin);
  const m = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  const out = new Map<string, string>();
  meta.ids.forEach((id, i) => out.set(id, `[${Array.from(m.subarray(i * 384, (i + 1) * 384), (x) => x.toFixed(6)).join(",")}]`));
  return out;
}

async function loadChunks(d: Db, src: Database.Database) {
  const rows = src.prepare("SELECT * FROM chunks ORDER BY rowid").all() as ChunkRow[];
  const vec = vectors();
  await d.query("DELETE FROM chunks");
  await batches(
    rows,
    usesSupabase() ? 200 : BATCH,
    async (p) => {
      await d.query(
        `INSERT INTO chunks (rowid, id, book_code, class, subject, medium, part, chapter, chapter_title, section, page_start, page_end,
                             quality, pair_book_code, overlap_chars, text, embedding)
         SELECT r, i, b, c, s, m, pt, ch, ct, se, ps, pe, q, pb, o, t, e::extensions.vector
         FROM unnest($1::int[], $2::text[], $3::text[], $4::int[], $5::text[], $6::text[], $7::text[], $8::int[], $9::text[], $10::text[],
                     $11::int[], $12::int[], $13::text[], $14::text[], $15::int[], $16::text[], $17::text[])
              AS x(r, i, b, c, s, m, pt, ch, ct, se, ps, pe, q, pb, o, t, e)`,
        [
          col(p, "rowid"), col(p, "id"), col(p, "book_code"), col(p, "class"), col(p, "subject"), col(p, "medium"), col(p, "part"),
          col(p, "chapter"), col(p, "chapter_title"), col(p, "section"), col(p, "page_start"), col(p, "page_end"), col(p, "quality"),
          col(p, "pair_book_code"), col(p, "overlap_chars"), col(p, "text"), p.map((r) => vec?.get(r.id) ?? null),
        ],
      );
    },
    `chunks${vec ? " + vectors" : ""}`,
  );
}

async function loadVocab(d: Db, src: Database.Database) {
  let rows: { term: string; doc: number }[] = [];
  try {
    rows = src.prepare("SELECT term, doc FROM chunks_vocab WHERE doc >= 3").all() as { term: string; doc: number }[];
  } catch {
    console.log("vocabulary: none in this index");
  }
  await d.query("DELETE FROM chunk_vocab");
  await batches(
    rows,
    5000,
    async (p) => {
      await d.query("INSERT INTO chunk_vocab (term, doc) SELECT * FROM unnest($1::text[], $2::int[]) ON CONFLICT (term) DO NOTHING", [col(p, "term"), col(p, "doc")]);
    },
    "vocabulary",
  );
}

async function loadQuestions(d: Db, src: Database.Database) {
  const ex = readJson<{ not_a_question?: string[]; duplicate?: string[] }>("exclude.json", {});
  const skip = new Set([...(ex.not_a_question ?? []), ...(ex.duplicate ?? [])]);
  const fixes = readJson<Record<string, string>>("question-fixes.json", {});
  const rows = (src.prepare("SELECT * FROM questions ORDER BY rowid").all() as Record<string, unknown>[])
    .filter((r) => !skip.has(r.id as string))
    .map((r) => (fixes[r.id as string]?.trim() ? { ...r, text: fixes[r.id as string].trim() } : r));
  await d.query("DELETE FROM questions");
  const keys = ["rowid", "id", "kind", "book_code", "book_title", "class", "subject", "medium", "chapter", "chapter_title", "exercise", "number", "page", "text", "book_solution"];
  const types = ["int", "text", "text", "text", "text", "int", "text", "text", "int", "text", "text", "text", "int", "text", "text"];
  await batches(
    rows,
    BATCH,
    async (p) => {
      await d.query(
        `INSERT INTO questions (${keys.join(", ")}) SELECT * FROM unnest(${types.map((t, i) => `$${i + 1}::${t}[]`).join(", ")})`,
        keys.map((k) => p.map((r) => r[k] ?? null)),
      );
    },
    "questions",
  );
}

function readJson<T>(name: string, fallback: T): T {
  const f = path.join(ROOT, "data", "answers", name);
  return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")) as T) : fallback;
}

/** One-time copy of teachers' own data from the SQLite version (rows already present are kept). */
async function loadAppData(d: Db) {
  const file = path.join(ROOT, "data", "app.db");
  if (!fs.existsSync(file)) return console.log("app data: no data/app.db");
  const a = new Database(file, { readonly: true });
  const has = (t: string) => Boolean(a.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t));
  const copy = async (table: string, cols: string[], types: string[]) => {
    if (!has(table)) return;
    const rows = a.prepare(`SELECT ${cols.join(", ")} FROM ${table}`).all() as Record<string, unknown>[];
    await batches(
      rows,
      200,
      async (p) => {
        await d.query(
          `INSERT INTO ${table} (${cols.join(", ")}) SELECT * FROM unnest(${types.map((t, i) => `$${i + 1}::${t}[]`).join(", ")}) ON CONFLICT DO NOTHING`,
          cols.map((c) => p.map((r) => r[c] ?? null)),
        );
      },
      table,
    );
  };
  await copy("teachers", ["id", "name", "created_at", "device", "external_id", "profile"], ["text", "text", "text", "text", "text", "text"]);
  await copy("kits", ["id", "teacher_id", "created_at", "query", "language", "topic", "class", "subject", "chapter_title", "response", "rating"], [
    "text", "text", "text", "text", "text", "text", "int", "text", "text", "text", "text",
  ]);
  await copy("notes", ["id", "teacher_id", "created_at", "updated_at", "kind", "title", "body", "audio", "audio_type", "duration_s"], [
    "text", "text", "text", "text", "text", "text", "text", "bytea", "text", "int",
  ]);
  await copy("lp_token_jti", ["jti", "exp"], ["text", "bigint"]);
  a.close();
}

async function main() {
  const src = path.join(INDEX, "fts.sqlite");
  if (!fs.existsSync(src)) throw new Error(`No index at ${src}: run \`npm run ingest\` first.`);
  console.log(`Loading into ${usesSupabase() ? "Supabase (DATABASE_URL)" : "the local database (data/pglite)"}…`);
  const s = new Database(src, { readonly: true });
  const d = await db();
  await loadCatalog(d);
  await loadChunks(d, s);
  await loadVocab(d, s);
  await loadQuestions(d, s);
  if (process.argv.includes("--app-data")) await loadAppData(d);
  s.close();
  const counts = await d.query<{ t: string; n: number }>(
    `SELECT 'catalog_books' t, COUNT(*)::int n FROM catalog_books UNION ALL SELECT 'chunks', COUNT(*)::int FROM chunks
     UNION ALL SELECT 'with vectors', COUNT(*)::int FROM chunks WHERE embedding IS NOT NULL UNION ALL SELECT 'chunk_vocab', COUNT(*)::int FROM chunk_vocab
     UNION ALL SELECT 'questions', COUNT(*)::int FROM questions UNION ALL SELECT 'teachers', COUNT(*)::int FROM teachers`,
  );
  console.log(counts.map((c) => `${c.t}: ${c.n}`).join(" · "));
  await closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
