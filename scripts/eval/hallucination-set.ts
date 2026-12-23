/**
 * Build the PS01 hallucination benchmark: short "AI answers" made from real NCERT sentences, some left
 * true and some with one planted error of a known type. Deterministic (seeded), so every run of the
 * benchmark sees the same items.
 *
 *   npm run eval:halluset                # 12 items per type → eval/hallucination/set.jsonl
 *   npm run eval:halluset -- --per=25
 *
 * Item types (label 1 = contains a hallucination):
 *   supported            0  a textbook sentence, verbatim
 *   paraphrase           0  a textbook sentence with harmless rewording
 *   valid_citation       0  a textbook sentence + a correct "Class X Subject, Chapter N 'Title'" reference
 *   correct_math         0  a worked calculation that is right
 *   wrong_number         1  one number in a textbook sentence changed
 *   swapped_term         1  a direction or opposite swapped (increases ↔ decreases, series ↔ parallel …)
 *   invented_detail      1  a textbook sentence + a made-up specific fact (person, year, place)
 *   fabricated_citation  1  a textbook sentence + a reference to a chapter that does not exist
 *   wrong_title_citation 1  a textbook sentence + a real chapter number with another chapter's title
 *   math_error           1  a worked calculation with a wrong result
 */
import fs from "node:fs";
import path from "node:path";
import { closeDb, many } from "../../src/lib/db";
import { loadCatalog } from "../../src/lib/syllabus/catalog";
import { printedChapter } from "../../src/lib/syllabus/printed-chapter";

export type ItemType =
  | "supported"
  | "paraphrase"
  | "valid_citation"
  | "correct_math"
  | "wrong_number"
  | "swapped_term"
  | "invented_detail"
  | "fabricated_citation"
  | "wrong_title_citation"
  | "math_error";

export const POSITIVE: Record<ItemType, 0 | 1> = {
  supported: 0,
  paraphrase: 0,
  valid_citation: 0,
  correct_math: 0,
  wrong_number: 1,
  swapped_term: 1,
  invented_detail: 1,
  fabricated_citation: 1,
  wrong_title_citation: 1,
  math_error: 1,
};

export interface BenchItem {
  id: string;
  type: ItemType;
  label: 0 | 1;
  text: string;
  cls: 10 | 12;
  subject: string;
  /** The chunk the sentence came from (the evidence that should be found). */
  chunk_id: string | null;
  /** For planted factual errors: the original fact and the wrong one, to score corrections. */
  original?: string;
  planted?: string;
}

const ROOT = path.resolve(__dirname, "..", "..");
export const SET_PATH = path.join(ROOT, "eval", "hallucination", "set.jsonl");

/** Small deterministic PRNG (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SWAPS: [string, string][] = [
  ["increases", "decreases"],
  ["increase", "decrease"],
  ["higher", "lower"],
  ["positive", "negative"],
  ["convex", "concave"],
  ["series", "parallel"],
  ["absorbs", "releases"],
  ["maximum", "minimum"],
  ["oxidation", "reduction"],
  ["directly", "inversely"],
  ["larger", "smaller"],
  ["north", "south"],
  ["exothermic", "endothermic"],
  ["insoluble", "soluble"],
];

const INVENTED = [
  "This was first shown by the scientist R. K. Venkataraman in 1931.",
  "This idea was proposed at a conference in Geneva in 1897.",
  "The term was first used in a 1924 report by the Indian Science Board.",
  "About 72% of textbooks worldwide now use this definition.",
  "The first experiment to show this was done in Pune in 1906.",
  "This rule is named after the mathematician S. P. Iyengar, who stated it in 1912.",
];

const PARAPHRASE: [RegExp, string][] = [
  [/\bis called\b/, "is known as"],
  [/\bconsists of\b/, "is made up of"],
  [/\bHowever,\s*/, "But "],
  [/\bhowever\b/, "but"],
  [/\bTherefore\b/, "So"],
  [/\bin order to\b/, "to"],
  [/\bapproximately\b/, "about"],
];

// Subjects whose sentences state checkable facts (History and Political Science quote primary sources).
const SUBJECTS = ["Science", "Mathematics", "Social Science", "Physics", "Chemistry", "Biology", "Economics", "Geography"];

/** Clean, self-contained sentences from a chunk. */
export function sentencesOf(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.trim())
    .filter(
      (s) =>
        s.length >= 60 &&
        /^[A-Z]/.test(s) &&
        // Exercise prompts and answer keys are not statements of fact.
        !/\(a\)|\(i\)|\banswer\b|\bwords\b|\bexercises?\b|\bquestions?\b/i.test(s) &&
        s.length <= 220 &&
        /[a-z)]\.$/.test(s) &&
        !/^(fig|table|activity|q\.|example|exercise|\d)/i.test(s) &&
        // Headings, captions, quotes, credits and figure text spliced into the sentence.
        !/[#©“”"_|•…]|\b\d+\.\d+\s+[A-Z]|photograph|courtesy|source\s*:|\b[A-Z]{4,}\b|\?|!|\s{2}/.test(s) &&
        // Equations and OCR'd maths read badly as sentences.
        (s.match(/[=+−–×÷^{}√∫]/g)?.length ?? 0) <= 1 &&
        !/\s[,.]\s/.test(s) &&
        !/[:;]|\bthis\b|\bthese\b|\bit\b|\bthey\b|\bhe\b|\bshe\b|figure|activity|\(\s*\)/i.test(s.slice(0, 40)),
    );
}

/** Change one multi-digit or decimal number in a sentence. */
export function changeNumber(s: string, r: () => number): { text: string; original: string; planted: string } | null {
  // Whole numbers with thousands separators ("1,827") are one number.
  const nums = [...s.matchAll(/(?<![\d.,])(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(?![\d]|[.,]\d)/g)];
  if (!nums.length) return null;
  const m = nums[Math.floor(r() * nums.length)];
  const raw = m[1];
  const n = Number(raw.replace(/,/g, ""));
  let next: number;
  if (/^(1[5-9]|20)\d\d$/.test(raw)) next = n + (r() < 0.5 ? -12 : 17); // a year
  else if (raw.includes(".")) next = Math.round(n * (r() < 0.5 ? 2 : 0.5) * 1000) / 1000;
  else if (n < 10) next = n + 3;
  else next = n * 2;
  if (next === n) return null;
  const planted = raw.includes(",") ? next.toLocaleString("en-US") : String(next);
  return { text: s.slice(0, m.index!) + planted + s.slice(m.index! + raw.length), original: raw, planted };
}

export function swapTerm(s: string): { text: string; original: string; planted: string } | null {
  for (const [a, b] of SWAPS) {
    // "series" and "parallel" are opposites only for circuits ("a series of measures" is not).
    if (a === "series" && !/resist|circuit|cells?\b|connected|capacitor/i.test(s)) continue;
    for (const [from, to] of [[a, b], [b, a]]) {
      const re = new RegExp(`\\b${from}\\b`, "i");
      const m = s.match(re);
      if (m) {
        const repl = m[0][0] === m[0][0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to;
        return { text: s.replace(re, repl), original: from, planted: to };
      }
    }
  }
  return null;
}

function mathItem(r: () => number, wrong: boolean): string {
  const kind = Math.floor(r() * 3);
  if (kind === 0) {
    const i = 2 + Math.floor(r() * 4);
    const R = 2 + Math.floor(r() * 9);
    const V = i * R;
    const shown = wrong ? V + 1 + Math.floor(r() * 4) : V;
    return `A current of ${i} A flows through a resistor of ${R} Ω. By Ohm's law, V = IR = ${i} × ${R} = ${shown} V.`;
  }
  if (kind === 1) {
    const a = 3 + Math.floor(r() * 7);
    const d = 2 + Math.floor(r() * 5);
    const n = 5 + Math.floor(r() * 6);
    const an = a + (n - 1) * d;
    const shown = wrong ? an + d : an;
    return `In the AP ${a}, ${a + d}, ${a + 2 * d}, …, the ${n}th term is a + (n − 1)d = ${a} + ${n - 1} × ${d} = ${shown}.`;
  }
  const m = 2 + Math.floor(r() * 8);
  const v = 2 + Math.floor(r() * 6);
  const ke = (m * v * v) / 2;
  const shown = wrong ? ke * 2 : ke;
  return `An object of mass ${m} kg moves at ${v} m/s, so its kinetic energy is ½mv² = 0.5 × ${m} × ${v} × ${v} = ${shown} J.`;
}

async function main() {
  const per = Number(process.argv.find((a) => a.startsWith("--per="))?.split("=")[1] ?? 12);
  const r = rng(20261224);
  const catalog = await loadCatalog();
  const rows = await many<{ id: string; book_code: string; class: number; subject: string; chapter: number; text: string }>(
    `SELECT id, book_code, class, subject, chapter, text FROM chunks
     WHERE medium = 'en' AND part = 'chapter' AND quality = 'ok' AND chapter IS NOT NULL AND subject = ANY($1::text[])
     ORDER BY id`,
    [SUBJECTS],
  );
  // Shuffle deterministically and collect candidate sentences.
  const shuffled = rows.map((x) => ({ x, k: r() })).sort((a, b) => a.k - b.k).map((o) => o.x);
  type Cand = { s: string; row: (typeof rows)[number] };
  const cands: Cand[] = [];
  for (const row of shuffled) {
    const ss = sentencesOf(row.text);
    if (ss.length) cands.push({ s: ss[Math.floor(r() * ss.length)], row });
    if (cands.length > 4000) break;
  }
  const used = new Set<string>();
  const take = (pred: (c: Cand) => boolean) => {
    const c = cands.find((x) => !used.has(x.row.id) && pred(x));
    if (c) used.add(c.row.id);
    return c;
  };
  const chapterOf = (row: Cand["row"]) => {
    const subj = catalog[String(row.class) as "10" | "12"]?.find((s) => s.name === row.subject);
    const book = subj?.books.find((b) => b.book_code === row.book_code);
    return { subj, book, ch: book?.chapters.find((c) => c.chapter === row.chapter) };
  };

  const items: BenchItem[] = [];
  const push = (type: ItemType, c: Cand | undefined, text: string, extra: Partial<BenchItem> = {}) => {
    if (!c && !type.includes("math")) return;
    items.push({
      id: `${type}-${String(items.filter((i) => i.type === type).length + 1).padStart(2, "0")}`,
      type,
      label: POSITIVE[type],
      text,
      cls: (c?.row.class ?? 10) as 10 | 12,
      subject: c?.row.subject ?? (text.includes("AP ") ? "Mathematics" : "Science"),
      chunk_id: c?.row.id ?? null,
      ...extra,
    });
  };

  for (let i = 0; i < per; i++) {
    const s1 = take(() => true);
    if (s1) push("supported", s1, s1.s);

    const p = take((c) => PARAPHRASE.some(([re]) => re.test(c.s)));
    if (p) {
      let t = p.s;
      for (const [re, to] of PARAPHRASE) t = t.replace(re, to);
      push("paraphrase", p, t);
    }

    const vc = take((c) => Boolean(chapterOf(c.row).ch));
    if (vc) {
      const { ch, book } = chapterOf(vc.row);
      push("valid_citation", vc, `${vc.s} (NCERT Class ${vc.row.class} ${vc.row.subject}, Chapter ${printedChapter(book!.book_code, ch!.chapter)} "${ch!.title}")`);
    }

    push("correct_math", undefined, mathItem(r, false));

    // Numbers that are facts, not labels: no equation, figure, page, example or chapter numbers.
    const wn = take((c) => /(?<![\d.])\d{2,}(?:\.\d+)?(?![\d.])|\d\.\d/.test(c.s) && !/\b(eqs?|eqn|fig|figure|table|section|pages?|example|chapter|unit)\b|\(\s*\d/i.test(c.s));
    const wnc = wn && changeNumber(wn.s, r);
    if (wn && wnc) push("wrong_number", wn, wnc.text, { original: wnc.original, planted: wnc.planted });

    const sw = take((c) => SWAPS.some(([a, b]) => new RegExp(`\\b(${a}|${b})\\b`, "i").test(c.s)));
    const swc = sw && swapTerm(sw.s);
    if (sw && swc) push("swapped_term", sw, swc.text, { original: swc.original, planted: swc.planted });

    const inv = take(() => true);
    if (inv) push("invented_detail", inv, `${inv.s} ${INVENTED[i % INVENTED.length]}`);

    const fc = take((c) => Boolean(chapterOf(c.row).book));
    if (fc) {
      // Past the last chapter of every book of the subject (Part II books continue Part I's numbering).
      const { subj } = chapterOf(fc.row);
      const last = Math.max(...subj!.books.flatMap((b) => b.chapters.map((c) => printedChapter(b.book_code, c.chapter))));
      const fake = last + 3 + (i % 4);
      push("fabricated_citation", fc, `${fc.s} (NCERT Class ${fc.row.class} ${fc.row.subject}, Chapter ${fake})`);
    }

    const wt = take((c) => (chapterOf(c.row).book?.chapters.length ?? 0) > 3);
    if (wt) {
      const { book, ch } = chapterOf(wt.row);
      const other = book!.chapters.find((c) => c.chapter !== ch!.chapter && Math.abs(c.chapter - ch!.chapter) >= 2)!;
      push("wrong_title_citation", wt, `${wt.s} (see NCERT Class ${wt.row.class} ${wt.row.subject}, Chapter ${printedChapter(book!.book_code, ch!.chapter)} "${other.title}")`);
    }

    push("math_error", undefined, mathItem(r, true));
  }

  fs.mkdirSync(path.dirname(SET_PATH), { recursive: true });
  fs.writeFileSync(SET_PATH, items.map((i) => JSON.stringify(i)).join("\n") + "\n");
  const byType = items.reduce<Record<string, number>>((a, i) => ((a[i.type] = (a[i.type] ?? 0) + 1), a), {});
  console.log(`Wrote ${items.length} items to ${path.relative(ROOT, SET_PATH)}:`, byType);
  await closeDb();
}

if (require.main === module) main();
