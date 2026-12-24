import net from "node:net";
import { afterEach, expect, it } from "vitest";
import { closeDb, many } from "@/lib/db";

/**
 * Supabase's transaction pooler can lose replies when a client sends a second query on a connection before the
 * first is answered (pipelining), which left long checks waiting forever. This fake Postgres server answers
 * every query after a short delay and counts queries that arrive while an earlier one is still open.
 */
function fakePostgres() {
  const seen = { queries: 0, pipelined: 0, connections: 0 };
  const msg = (type: string, body = Buffer.alloc(0)) => {
    const b = Buffer.alloc(5 + body.length);
    b.write(type, 0);
    b.writeInt32BE(4 + body.length, 1);
    body.copy(b, 5);
    return b;
  };
  const ready = msg("Z", Buffer.from("I"));
  const done = msg("C", Buffer.from("SELECT 0\0"));
  const server = net.createServer((socket) => {
    seen.connections++;
    let buf = Buffer.alloc(0);
    let started = false;
    let waiting = 0;
    const finish = (reply: Buffer) => {
      seen.queries++;
      waiting++;
      setTimeout(() => (waiting--, socket.write(Buffer.concat([reply, ready]))), 15);
    };
    socket.on("error", () => {});
    socket.on("data", (d) => {
      buf = Buffer.concat([buf, d]);
      for (;;) {
        const head = started ? 1 : 0;
        if (buf.length < head + 4) return;
        const size = head + buf.readInt32BE(head);
        if (buf.length < size) return;
        const type = started ? String.fromCharCode(buf[0]) : "startup";
        buf = buf.subarray(size);
        if (type === "startup") {
          started = true;
          socket.write(Buffer.concat([msg("R", Buffer.from([0, 0, 0, 0])), ready]));
          continue;
        }
        if ((type === "P" || type === "Q") && waiting > 0) seen.pipelined++;
        if (type === "P") socket.write(msg("1"));
        else if (type === "D") socket.write(Buffer.concat([msg("t", Buffer.from([0, 0])), msg("n")]));
        else if (type === "B") socket.write(msg("2"));
        else if (type === "E") socket.write(done);
        else if (type === "S") finish(Buffer.alloc(0));
        else if (type === "Q") finish(done);
        else if (type === "X") socket.end();
      }
    });
  });
  return { server, seen };
}

let server: net.Server | null = null;
const url = process.env.DATABASE_URL;
afterEach(async () => {
  await closeDb();
  server?.close();
  if (url === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = url;
});

it("never sends a query on a pooled connection before the last one is answered", async () => {
  const fake = fakePostgres();
  server = fake.server;
  await new Promise<void>((r) => server!.listen(0, "127.0.0.1", r));
  await closeDb();
  process.env.DATABASE_URL = `postgres://u:p@127.0.0.1:${(server.address() as net.AddressInfo).port}/db?sslmode=disable`;
  await Promise.all(Array.from({ length: 40 }, () => many("SELECT 1 AS n")));
  expect(fake.seen.queries).toBeGreaterThanOrEqual(40);
  expect(fake.seen.connections).toBeLessThanOrEqual(5);
  expect(fake.seen.pipelined).toBe(0);
}, 10_000);
