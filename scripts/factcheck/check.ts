/**
 * Fact-check an answer from the command line.
 *
 *   npm run check -- "The SI unit of resistance is the volt."
 *   npm run check -- --file=answer.txt --class=10 --subject=Science
 *   npm run check -- --json "…"            # the full report as JSON
 */
import fs from "node:fs";
import { checkAnswer } from "../../src/factcheck/agent";
import { closeDb } from "../../src/lib/db";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=").slice(1).join("=");

async function main() {
  const file = arg("file");
  const text = file ? fs.readFileSync(file, "utf8") : process.argv.slice(2).filter((a) => !a.startsWith("--")).join(" ");
  if (!text.trim()) throw new Error('Give an answer to check: npm run check -- "…"');
  const cls = arg("class") === "12" ? 12 : arg("class") === "10" ? 10 : undefined;
  const r = await checkAnswer({ text, cls, subject: arg("subject") });
  if (process.argv.includes("--json")) console.log(JSON.stringify(r, null, 2));
  else {
    if (r.meta.degraded) console.log(`! ${r.meta.degraded}\n`);
    for (const c of r.claims) {
      console.log(`[${c.verdict.toUpperCase()} ${Math.round(c.confidence * 100)}%${c.needs_review ? ", review" : ""}] ${c.text}`);
      if (c.verdict !== "supported") console.log(`    ${c.reason}`);
      if (c.correction) console.log(`    → ${c.correction}`);
      for (const e of c.evidence) console.log(`    evidence: Class ${e.class} ${e.subject}, ${e.chapter_title}${e.pages ? `, p. ${e.pages}` : ""}`);
    }
    for (const c of r.citations) console.log(`[CITATION ${c.status.toUpperCase()}] ${c.text}\n    ${c.reason}`);
    for (const m of r.arithmetic) console.log(`[MATHS ${m.ok ? "OK" : "WRONG"}] ${m.expression}${m.ok ? "" : ` (should be ${m.computed})`}`);
    if (r.corrected) console.log(`\nCorrected answer:\n${r.corrected.text}`);
    console.log(`\n${r.summary.claims} claims · ${r.meta.latency_ms.total} ms · ${r.meta.tokens.input + r.meta.tokens.output} tokens`);
  }
  await closeDb();
}

main().catch((e) => (console.error(e.message), process.exit(1)));
