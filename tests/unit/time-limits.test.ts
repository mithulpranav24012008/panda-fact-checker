import net from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { closeDb, many } from "@/lib/db";

vi.mock("@huggingface/transformers", () => ({ env: {}, pipeline: () => new Promise(() => {}) }));

const saved = { ...process.env };
let server: net.Server | null = null;
afterEach(async () => {
  await closeDb();
  server?.close();
  server = null;
  process.env = { ...saved };
});

describe("nothing waits forever", () => {
  it("gives up on a search model that never finishes loading", async () => {
    process.env.EMBED_WAIT_MS = "50";
    const { embedLocalQuery } = await import("@/lib/search/local-embed");
    await expect(embedLocalQuery("ohm")).rejects.toThrow("still loading");
    const t = Date.now();
    await expect(embedLocalQuery("volt")).rejects.toThrow("still loading"); // later searches do not wait again
    expect(Date.now() - t).toBeLessThan(40);
  });

  it("asks a read again on a new connection, but never repeats a write", async () => {
    let connections = 0;
    server = net.createServer((s) => (connections++, s.on("error", () => {}))); // accepts, never answers
    await new Promise<void>((r) => server!.listen(0, "127.0.0.1", r));
    process.env.DATABASE_URL = `postgres://u:p@127.0.0.1:${(server.address() as net.AddressInfo).port}/db`;
    process.env.DATABASE_REPLY_MS = "150";
    await closeDb();
    await expect(many("SELECT 1")).rejects.toThrow("did not reply in time");
    expect(connections).toBe(2);
    const before = connections;
    await expect(many("UPDATE x SET y = 1")).rejects.toThrow("did not reply in time");
    expect(connections - before).toBeLessThanOrEqual(1); // one try only
  }, 20_000);
});
