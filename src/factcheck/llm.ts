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
 * One JSON-mode Gemini call with a schema, retried on rate limits, then tried on the fallback model if the
 * first is overloaded. Gives up after `timeoutMs` so a stalled call cannot hang the check.
 */
export async function askJson<S extends z.ZodType>(
  name: string,
  contents: string,
  schema: S,
  opts: { model?: string; timeoutMs?: number; temperature?: number } = {},
): Promise<LlmResult<z.infer<S>>> {
  const first = opts.model ?? models.fast;
  const tryModel = async (model: string): Promise<LlmResult<z.infer<S>>> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 45_000);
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
        { retries: 2 },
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
    return await tryModel(first);
  } catch (err) {
    if (models.fallback === first) throw err;
    return await tryModel(models.fallback);
  }
}

/** Whether a Gemini key is configured (without one the checker runs its model-free steps only). */
export function hasModel(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}
