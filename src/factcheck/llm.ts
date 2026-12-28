import fs from "node:fs";
import path from "node:path";
import type { z } from "zod";
import { toJSONSchema } from "zod";
import { gemini, models, withRetry } from "../lib/gemini/client";

const prompts = new Map<string, string>();

/** A system prompt from prompts/system (read once). */
export function systemPrompt(name: string): string {
  if (!prompts.has(name)) prompts.set(name, fs.readFileSync(path.join(process.cwd(), "prompts", "system", `${name}.md`), "utf8"));
  return prompts.get(name)!;
}

export interface LlmResult<T> {
  data: T;
  model: string;
  tokens: { input: number; output: number };
}

/**
 * How long the first model may keep someone waiting before the fallback is tried. The free tier often answers
 * "try again in 40 s", while the fallback has its own limit and is usually free. The benchmark sets this high,
 * so that it scores the main model.
 */
const patienceMs = () => Number(process.env.MODEL_PATIENCE_MS ?? 20_000);

/**
 * One JSON-mode Gemini call with a schema. A first model that is rate-limited, overloaded or slow is given up
 * on early for the fallback model, which is retried and gets the full `timeoutMs`, so a stalled call cannot hang the check.
 */
export async function askJson<S extends z.ZodType>(
  name: string,
  contents: string,
  schema: S,
  opts: { model?: string; timeoutMs?: number; temperature?: number; deadline?: number } = {},
): Promise<LlmResult<z.infer<S>>> {
  const first = opts.model ?? models.fast;
  const hasFallback = models.fallback !== first;
  const tryModel = async (model: string, last: boolean): Promise<LlmResult<z.infer<S>>> => {
    const left = (opts.deadline ?? Infinity) - Date.now();
    if (left < 1000) throw new Error("the check ran out of time");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(opts.timeoutMs ?? 45_000, left, last ? Infinity : patienceMs()));
    try {
      const res = await withRetry(
        () =>
          gemini().models.generateContent({
            model,
            contents,
            config: {
              systemInstruction: systemPrompt(name),
              responseMimeType: "application/json",
              responseJsonSchema: toJSONSchema(schema, { target: "draft-7" }),
              temperature: opts.temperature ?? 0,
              abortSignal: controller.signal,
            },
          }),
        { retries: 2, giveUpOverMs: Math.min(left / 2, last ? Infinity : patienceMs() / 5) },
      );
      const usage = res.usageMetadata;
      return {
        data: schema.parse(JSON.parse(res.text ?? "{}")),
        model,
        tokens: { input: usage?.promptTokenCount ?? 0, output: (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0) },
      };
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    return await tryModel(first, !hasFallback);
  } catch (err) {
    if (!hasFallback) throw err;
    return await tryModel(models.fallback, true);
  }
}

/** Whether a Gemini key is configured (without one the checker runs its model-free steps only). */
export function hasModel(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}
