import path from "node:path";

const ROOT = path.resolve(__dirname, "..", "..");

/** Where the processed NCERT data repo is checked out. Override with DATA_REPO_PATH. */
export const DATA_REPO = path.resolve(ROOT, process.env.DATA_REPO_PATH ?? "../ncert-cbse-10-12");

export const DATA_DIR = path.join(ROOT, "data");
export const PROCESSED_DIR = path.join(DATA_DIR, "processed");
export const INDEX_DIR = path.join(DATA_DIR, "index");

export const CHUNKS_FILE = path.join(PROCESSED_DIR, "chunks.jsonl");
export const BOOKS_FILE = path.join(PROCESSED_DIR, "books.json");
export const FTS_DB = path.join(INDEX_DIR, "fts.sqlite");

export const OVERRIDES_FILE = path.join(ROOT, "data-overrides", "chapter-titles.json");
export const INGEST_REPORT = path.join(ROOT, "docs", "ingest-report.md");

/** Mediums this project serves. Urdu is left out: its scanned text is too garbled to cite. */
export const MEDIUM_MAP: Record<string, "en" | "hi" | "sa" | "ur" | "fr"> = {
  french: "fr",
  english: "en",
  hindi: "hi",
  sanskrit: "sa",
};

/** Books that are not NCERT's, in the same layout (e.g. CBSE's French book; see cbse_french.py). */
export const EXTRA_BOOKS_DIR = path.join(DATA_DIR, "extra-books");
