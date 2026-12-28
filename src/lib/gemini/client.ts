import { GoogleGenAI } from "@google/genai";

let client: GoogleGenAI | null = null;

/** Shared Gemini client. The API key is read on the server only. */
export function gemini(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set (see .env.example).");
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

export const models = {
  get generate() {
    return process.env.GEMINI_MODEL_GENERATE || "gemini-3.1-flash-lite";
  },
  get fast() {
    return process.env.GEMINI_MODEL_FAST || "gemini-3.1-flash-lite";
  },
  /** A different model to try when the main one is overloaded (HTTP 503) or slow. */
  get fallback() {
    return process.env.GEMINI_MODEL_FALLBACK || "gemini-3.5-flash-lite";
  },
};

export const EMBED_DIMS = 768;

export class QuotaExhaustedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuotaExhaustedError";
  }
}

/** HTTP status from a Gemini SDK error, if it has one. */
export function errorStatus(err: unknown): number | null {
  const e = err as { status?: number; message?: string };
  if (typeof e?.status === "number") return e.status;
  const m = e?.message?.match(/"code":\s*(\d{3})/);
  return m ? Number(m[1]) : null;
}

/** Name of the quota a 429 hit (e.g. "...PerMinutePerProject..."), for logs. */
export function quotaName(err: unknown): string | null {
  const m = (err as { message?: string })?.message?.match(/"quotaId":\s*"([^"]+)"/);
  return m ? m[1] : null;
}

/** Retry delay the API suggested (e.g. "retryDelay":"23s"), in ms. */
export function suggestedDelayMs(err: unknown): number | null {
  const m = (err as { message?: string })?.message?.match(/"retryDelay":\s*"(\d+(?:\.\d+)?)s"/);
  return m ? Math.ceil(Number(m[1]) * 1000) : null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface RetryOptions {
  retries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  /** Fail at once instead of waiting longer than this (when there is another model to try). */
  giveUpOverMs?: number;
  onRetry?: (attempt: number, delayMs: number, status: number | null, err: unknown) => void;
}

/**
 * Run a Gemini call, retrying on rate limits (429) and overload (500/503) with exponential backoff.
 * A 429 that says the daily quota is used up becomes a QuotaExhaustedError, so callers can show a clear message.
 */
export async function withRetry<T>(fn: () => Promise<T>, opts: RetryOptions = {}): Promise<T> {
  const { retries = 6, baseDelayMs = 2000, maxDelayMs = 90_000, giveUpOverMs = Infinity, onRetry } = opts;
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const status = errorStatus(err);
      const msg = (err as Error)?.message ?? "";
      // Only a quota whose id is per-day means "stop for today"; per-minute limits are retried.
      if (status === 429 && /PerDay/i.test(quotaName(err) ?? "")) throw new QuotaExhaustedError(msg);
      const retryable = status === 429 || status === 500 || status === 503 || status === 504;
      if (!retryable || attempt >= retries) throw err;
      const backoff = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt) * (0.75 + Math.random() * 0.5);
      const delay = Math.max(suggestedDelayMs(err) ?? 0, backoff);
      if (delay > giveUpOverMs) throw err;
      onRetry?.(attempt + 1, delay, status, err);
      await sleep(delay);
    }
  }
}
