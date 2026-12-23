/**
 * Arithmetic checks that need no model: find written calculations ("12 × 4 = 48", "20% of 150 = 30")
 * and recompute them. A wrong result is a mathematical inconsistency, whatever the sources say.
 */

export interface MathCheck {
  /** The calculation as written in the answer. */
  expression: string;
  stated: number;
  computed: number;
  ok: boolean;
}

const DEVANAGARI = "०१२३४५६७८९";

/** Latin digits, no thousands separators ("1,200" → "1200", "१२" → "12"). */
export function normaliseDigits(text: string): string {
  return text.replace(/[०-९]/g, (d) => String(DEVANAGARI.indexOf(d))).replace(/(\d),(?=\d{3}\b)/g, "$1");
}

const NUM = String.raw`\d+(?:\.\d+)?`;
const OP = String.raw`\s*(?:[+\-−–*/÷×]|(?<=\d\s)x(?=\s)|(?<=\d)x(?=\d))\s*`;
// a op b (op c …) = result
const CHAIN = new RegExp(String.raw`(?<![\d.])(${NUM}(?:${OP}${NUM})+)\s*=\s*(-?${NUM})(?!\d|\.\d)`, "g");
// p% of q = r
const PERCENT = new RegExp(String.raw`(?<![\d.])(${NUM})\s*%\s*of\s*(${NUM})\s*(?:=|is)\s*(-?${NUM})(?!\d|\.\d)`, "gi");

/** Evaluate "a op b op c" with the usual precedence (× and ÷ before + and −). Returns null if malformed. */
export function evaluate(expr: string): number | null {
  const tokens = expr
    .replace(/[−–]/g, "-")
    .replace(/[×x]/g, "*")
    .replace(/÷/g, "/")
    .match(/\d+(?:\.\d+)?|[+\-*/]/g);
  if (!tokens || tokens.length % 2 === 0) return null;
  // First pass: * and /.
  const terms: (number | string)[] = [Number(tokens[0])];
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i];
    const n = Number(tokens[i + 1]);
    if (!Number.isFinite(n)) return null;
    if (op === "*" || op === "/") {
      const prev = terms.pop() as number;
      if (op === "/" && n === 0) return null;
      terms.push(op === "*" ? prev * n : prev / n);
    } else terms.push(op, n);
  }
  let total = terms[0] as number;
  for (let i = 1; i < terms.length; i += 2) total = terms[i] === "+" ? total + (terms[i + 1] as number) : total - (terms[i + 1] as number);
  return total;
}

/** Whether a stated result matches the computed one, allowing rounding to the stated number of decimals. */
export function matches(stated: number, statedText: string, computed: number): boolean {
  const decimals = statedText.includes(".") ? statedText.split(".")[1].length : 0;
  const tolerance = decimals > 0 ? 0.5 * 10 ** -decimals : 0.5;
  // Whole-number answers to a division (7 / 2 = 3.5 written as 3.5) need exact-ish match; to an integer
  // product they must be exact. Allow a 0.5 band only when the computed value is not an integer.
  if (decimals === 0 && Number.isInteger(computed)) return stated === computed;
  return Math.abs(stated - computed) <= tolerance + 1e-9;
}

/** Every written calculation in the text, recomputed. */
export function checkArithmetic(text: string): MathCheck[] {
  const t = normaliseDigits(text);
  const out: MathCheck[] = [];
  for (const m of t.matchAll(CHAIN)) {
    const computed = evaluate(m[1]);
    if (computed == null) continue;
    const stated = Number(m[2]);
    out.push({ expression: m[0].trim(), stated, computed: round(computed), ok: matches(stated, m[2], computed) });
  }
  for (const m of t.matchAll(PERCENT)) {
    const computed = (Number(m[1]) / 100) * Number(m[2]);
    const stated = Number(m[3]);
    out.push({ expression: m[0].trim(), stated, computed: round(computed), ok: matches(stated, m[3], computed) });
  }
  return out;
}

function round(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}
