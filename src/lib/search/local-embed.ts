import path from "node:path";

/**
 * Local multilingual embeddings (no API, no quota, works offline).
 * Model: multilingual-e5-small (ONNX, quantised), 384 dimensions, supports Hindi and English.
 * The weights (~135 MB) download from Hugging Face on first use into data/models (git-ignored), or /tmp on Vercel.
 *
 * e5 models expect a prefix: "query: " for questions and "passage: " for documents.
 */
export const LOCAL_EMBED_MODEL = process.env.LOCAL_EMBED_MODEL ?? "Xenova/multilingual-e5-small";

type Extractor = (texts: string | string[], opts: { pooling: "mean"; normalize: boolean }) => Promise<{ tolist(): number[][]; dims: number[] }>;

let extractor: Promise<Extractor> | null = null;
let loadingSince = 0;
let loaded = false;

/**
 * How long a search may wait for the model to load. A new server on Vercel downloads it first, which can take
 * long or stall; until it is ready, search uses keywords only. Elsewhere (ingest, benchmarks) it waits.
 */
const loadWaitMs = () => Number(process.env.EMBED_WAIT_MS ?? (process.env.VERCEL ? 8_000 : Infinity));
const GIVE_UP_MS = 90_000;

async function getExtractor(): Promise<Extractor> {
  // A download that stalled is started again instead of being waited for by every later search.
  if (extractor && !loaded && Date.now() - loadingSince > GIVE_UP_MS && loadWaitMs() < Infinity) extractor = null;
  if (!extractor) loadingSince = Date.now();
  extractor ??= (async () => {
    const { pipeline, env } = await import("@huggingface/transformers");
    // On Vercel only /tmp is writable: the model downloads there once per server instance.
    env.cacheDir = process.env.MODEL_CACHE_DIR ?? (process.env.VERCEL ? "/tmp/models" : path.join(process.cwd(), "data", "models"));
    return (await pipeline("feature-extraction", LOCAL_EMBED_MODEL, { dtype: "q8" })) as unknown as Extractor;
  })();
  const mine = extractor;
  mine.then(
    () => (loaded = true),
    () => extractor === mine && (extractor = null),
  );
  if (loaded || loadWaitMs() === Infinity) return mine;
  let timer: NodeJS.Timeout;
  const late = new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error("the search model is still loading")), Math.max(0, loadingSince + loadWaitMs() - Date.now()))));
  return Promise.race([mine, late]).finally(() => clearTimeout(timer));
}

/** Normalised embeddings for document passages. */
export async function embedPassages(texts: string[]): Promise<Float32Array[]> {
  const ex = await getExtractor();
  const out = await ex(
    texts.map((t) => `passage: ${t}`),
    { pooling: "mean", normalize: true },
  );
  return out.tolist().map((v) => Float32Array.from(v));
}

/** Normalised embedding for a search query. */
export async function embedLocalQuery(text: string): Promise<Float32Array> {
  const ex = await getExtractor();
  const out = await ex(`query: ${text}`, { pooling: "mean", normalize: true });
  return Float32Array.from(out.tolist()[0]);
}
