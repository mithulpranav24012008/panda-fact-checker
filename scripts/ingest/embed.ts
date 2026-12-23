/**
 * Step 4 of ingestion: embed every chunk with a local multilingual model (no API, no quota).
 * Resumable: finished batches are appended to data/index/embeddings-local.partial.jsonl.
 * When all chunks are done it writes data/index/vectors.bin (normalised Float32, chunk order)
 * and data/index/vector-ids.json.
 *
 * Usage: npm run ingest:embed
 *
 * Why local: the Gemini free tier allows 1,000 embedding requests per day per model, and each chunk
 * counts as one request, so ~19,000 chunks would take ~19 days. The local model needs a one-time
 * download (~135 MB) and then runs offline.
 */
import fs from "node:fs";
import path from "node:path";
import type { Chunk } from "../../src/lib/syllabus/types";
import { LOCAL_EMBED_MODEL, embedPassages } from "../../src/lib/search/local-embed";
import { CHUNKS_FILE, INDEX_DIR } from "./paths";

const PARTIAL = path.join(INDEX_DIR, "embeddings-local.partial.jsonl");
export const VECTORS_FILE = path.join(INDEX_DIR, "vectors.bin");
export const VECTOR_IDS_FILE = path.join(INDEX_DIR, "vector-ids.json");
const BATCH = Number(process.env.EMBED_BATCH ?? 32);
/** e5-small reads up to 512 tokens; this keeps the title line plus most of a chunk. */
const MAX_CHARS = 1800;

/** The text we embed for a chunk: where it is in the book, then its own text (without overlap). */
export function embedText(c: Pick<Chunk, "book_title" | "chapter_title" | "section" | "text" | "overlap_chars">): string {
  const where = [c.book_title, c.chapter_title, c.section].filter(Boolean).join(" — ");
  return `${where}\n${c.text.slice(c.overlap_chars)}`.slice(0, MAX_CHARS);
}

function toB64(v: Float32Array) {
  return Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString("base64");
}

function fromB64(s: string) {
  const b = Buffer.from(s, "base64");
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}

async function main() {
  const chunks: Chunk[] = fs.readFileSync(CHUNKS_FILE, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  fs.mkdirSync(INDEX_DIR, { recursive: true });
  const done = new Map<string, string>();
  if (fs.existsSync(PARTIAL)) {
    for (const line of fs.readFileSync(PARTIAL, "utf8").split("\n")) {
      if (!line.trim()) continue;
      const { id, v } = JSON.parse(line);
      done.set(id, v);
    }
  }
  const todo = chunks.filter((c) => !done.has(c.id));
  console.log(`${chunks.length} chunks, ${done.size} already embedded, ${todo.length} to go (model ${LOCAL_EMBED_MODEL}, batch ${BATCH})`);

  const out = fs.createWriteStream(PARTIAL, { flags: "a" });
  const t0 = Date.now();
  for (let i = 0; i < todo.length; i += BATCH) {
    const batch = todo.slice(i, i + BATCH);
    const vecs = await embedPassages(batch.map(embedText));
    batch.forEach((c, k) => {
      const v = toB64(vecs[k]);
      done.set(c.id, v);
      out.write(JSON.stringify({ id: c.id, v }) + "\n");
    });
    const n = i + batch.length;
    if ((i / BATCH) % 20 === 0 || n === todo.length) {
      const rate = n / ((Date.now() - t0) / 60000);
      console.log(`  ${done.size}/${chunks.length} (${rate.toFixed(0)}/min, ~${Math.round((todo.length - n) / rate)} min left)`);
    }
  }
  await new Promise<void>((r) => out.end(r));

  const dims = fromB64(done.values().next().value!).length;
  const buf = Buffer.alloc(chunks.length * dims * 4);
  chunks.forEach((c, row) => {
    const v = fromB64(done.get(c.id)!);
    Buffer.from(v.buffer, v.byteOffset, v.byteLength).copy(buf, row * dims * 4);
  });
  fs.writeFileSync(VECTORS_FILE, buf);
  fs.writeFileSync(VECTOR_IDS_FILE, JSON.stringify({ model: LOCAL_EMBED_MODEL, dims, ids: chunks.map((c) => c.id) }));
  console.log(`Wrote ${chunks.length} vectors (${dims} dims) → ${VECTORS_FILE}`);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
