import { pick, type UiLang } from "@/lib/ui-text";
import Link from "next/link";

const LINKS = [
  { href: "/", en: "Fact check", hi: "तथ्य जाँच" },
  { href: "/review", en: "Review", hi: "समीक्षा" },
  { href: "/syllabus", en: "Textbooks", hi: "पाठ्यपुस्तकें" },
  { href: "/about", en: "About", hi: "परिचय" },
];

/** Dark footer: the tagline with a pen line under it, links, and the hackathon-entry line. */
export function SiteFooter({ lang = "en" }: { lang?: UiLang }) {
  return (
    <footer className="mt-12 bg-footer text-white/70 print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="max-w-sm">
          <p className="inline-block font-display text-2xl font-bold text-white">
            {pick(lang, "Check it before you teach it.", "पढ़ाने से पहले जाँच लें।")}
            <svg viewBox="0 0 300 12" preserveAspectRatio="none" className="pen-line block h-3 w-full text-gold" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" aria-hidden>
              <path pathLength="1" d="M3 8C48 3 96 2 141 5s102 5 156-1" />
            </svg>
          </p>
          <p className="mt-3 text-sm">
            {pick(lang, "Checks AI-generated answers against the NCERT textbooks, claim by claim. CBSE Class 10 and 12.", "AI के उत्तरों की NCERT पुस्तकों से दावा-दर-दावा जाँच। CBSE कक्षा 10 और 12।")}
          </p>
        </div>
        <nav aria-label={pick(lang, "Footer", "फ़ुटर")} className="flex flex-wrap gap-2 text-sm">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-pill bg-white/10 px-4 py-2 font-semibold text-white no-underline hover:bg-white/20">
              {pick(lang, l.en, l.hi)}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs sm:px-6">
          Panda Fact Checker · Team Render Nest · PS01, LearningPanda National AI Agents Hackathon 2026
        </p>
      </div>
    </footer>
  );
}
