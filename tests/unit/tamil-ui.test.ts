import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { TA } from "@/lib/ta-strings";
import { pick, taOf } from "@/lib/ui-text";

const STR = String.raw`"((?:[^"\\\n]|\\.)*)"`;

/** Every English label that has a Hindi version next to it in the components. */
function englishLabels(): Set<string> {
  const dir = path.join(process.cwd(), "src", "components");
  const found = new Set<string>();
  for (const f of readdirSync(dir).filter((n) => /\.tsx?$/.test(n))) {
    const s = readFileSync(path.join(dir, f), "utf8");
    for (const m of s.matchAll(new RegExp(String.raw`\b(?:pick\([^,()]+,|L\((?:ui,)?)\s*` + STR, "g"))) found.add(JSON.parse(`"${m[1]}"`));
    for (const m of s.matchAll(new RegExp(String.raw`\b(?:en|label):\s*` + STR + String.raw`\s*,\s*hi:`, "g"))) found.add(JSON.parse(`"${m[1]}"`));
  }
  return new Set([...found].filter((x) => /[A-Za-z]/.test(x) && x !== "s"));
}

describe("Tamil interface", () => {
  it("has Tamil for every English/Hindi label in the components", () => {
    const missing = [...englishLabels()].filter((en) => taOf(en) === en && TA[en] === undefined);
    expect(missing).toEqual([]);
  });

  it("fills numbers into Tamil text", () => {
    expect(pick("ta", "3 not checked", "3 जाँचे नहीं गए")).toBe("3 சரிபார்க்கப்படவில்லை");
    expect(pick("ta", "97% sure", "")).toBe("97% உறுதி");
    expect(pick("hi", "Supported", "समर्थित")).toBe("समर्थित");
    expect(pick("en", "Supported", "समर्थित")).toBe("Supported");
  });
});
