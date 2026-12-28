import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const calls: string[] = [];
let reply: (model: string) => Promise<unknown>;
vi.mock("@/lib/gemini/client", async (original) => ({
  ...(await original<typeof import("@/lib/gemini/client")>()),
  gemini: () => ({ models: { generateContent: ({ model }: { model: string }) => (calls.push(model), reply(model)) } }),
}));
const { askJson } = await import("@/factcheck/llm");
const { models } = await import("@/lib/gemini/client");

const good = { text: '{"ok":true}' };
const limited = Object.assign(new Error('{"error":{"code":429,"details":[{"quotaId":"PerMinute","retryDelay":"40s"}]}}'.replace('"retryDelay":"40s"', '"retryDelay": "40s"')), { status: 429 });
const ask = () => askJson("factcheck-extract", "x", z.object({ ok: z.boolean() }));

describe("model fallback", () => {
  beforeEach(() => {
    calls.length = 0;
  });

  it("goes straight to the other model when the first says to wait 40 seconds", async () => {
    reply = (m) => (m === models.fast ? Promise.reject(limited) : Promise.resolve(good));
    const t = Date.now();
    expect((await ask()).model).toBe(models.fallback);
    expect(Date.now() - t).toBeLessThan(1000);
    expect(calls).toEqual([models.fast, models.fallback]);
  });

  it("stays with the first model when it answers", async () => {
    reply = () => Promise.resolve(good);
    expect((await ask()).model).toBe(models.fast);
    expect(calls).toEqual([models.fast]);
  });
});
