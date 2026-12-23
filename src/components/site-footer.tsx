import { pick, type UiLang } from "@/lib/ui-text";
import Link from "next/link";

const LINKS = [
  { href: "/", en: "Fact check", hi: "तथ्य जाँच" },
  { href: "/review", en: "Review", hi: "समीक्षा" },
  { href: "/syllabus", en: "Textbooks", hi: "पाठ्यपुस्तकें" },
  { href: "/about", en: "About", hi: "परिचय" },
];

/** Dark footer in the learningpanda.ai pattern: brand and tagline, links, and the unofficial-entry line. */
export function SiteFooter({ lang = "en" }: { lang?: UiLang }) {
  return (
    <footer className="mt-12 bg-footer text-white/70 print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="max-w-sm">
          <p className="font-display text-lg font-extrabold tracking-tight text-white">Panda Fact Checker</p>
          <p className="mt-2 text-sm">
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
          {pick(lang, "PS01 entry, LearningPanda National AI Agent Hackathon · Team Render Nest", "PS01 प्रविष्टि, LearningPanda National AI Agent Hackathon · Team Render Nest")}
        </p>
      </div>
    </footer>
  );
}
