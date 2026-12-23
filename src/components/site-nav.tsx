"use client";

import { pick, type UiLang } from "@/lib/ui-text";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/", label: "Workspace", hi: "कार्यक्षेत्र" },
  { href: "/plan", label: "Planner", hi: "कक्षा योजना" },
  { href: "/test", label: "Test generator", hi: "परीक्षा निर्माता" },
  { href: "/syllabus", label: "Syllabus", hi: "पाठ्यक्रम" },
  { href: "/questions", label: "Book questions", hi: "पुस्तक के प्रश्न" },
  { href: "/history", label: "History", hi: "इतिहास" },
  { href: "/notes", label: "Notes", hi: "नोट्स" },
  { href: "/check", label: "Fact check", hi: "तथ्य जाँच" },
  { href: "/review", label: "Review", hi: "समीक्षा" },
  { href: "/about", label: "About", hi: "परिचय" },
  { href: "/settings", label: "Settings", hi: "सेटिंग्स" },
];

/** Main navigation, the signed-in teacher's name and sign-out. */
export function SiteNav({ teacher, lang = "en" }: { teacher?: string | null; lang?: UiLang }) {
  const path = usePathname();
  const router = useRouter();
  const signOut = async () => {
    await fetch("/api/auth/sign-out", { method: "POST" });
    router.replace("/sign-in");
    router.refresh();
  };
  return (
    <nav aria-label="Main" className="flex flex-wrap items-center gap-1 text-sm">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-pill px-3 py-1.5 font-semibold no-underline transition-colors ${active ? "bg-brand-tint text-brand" : "text-muted hover:text-ink"}`}
          >
            {pick(lang, l.label, l.hi)}
          </Link>
        );
      })}
      {teacher && (
        <span className="ml-1 flex items-center gap-2 border-l border-line pl-3">
          <span className="max-w-[10rem] truncate text-muted" title={teacher}>{teacher}</span>
          <button type="button" onClick={signOut} className="rounded-pill px-3 py-1.5 font-bold text-ink hover:bg-brand-tint">
            {pick(lang, "Sign out", "साइन आउट")}
          </button>
        </span>
      )}
      <span className="ml-1">
        <ThemeToggle lang={lang} />
      </span>
    </nav>
  );
}

export function BrandMark({ lang = "en" }: { lang?: UiLang }) {
  return (
    <Link href="/" className="flex items-center gap-3 no-underline">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl text-lg font-extrabold text-white" style={{ backgroundImage: "linear-gradient(135deg, #1f6d00, #2a7f0a)" }} aria-hidden>
        P
      </span>
      <span>
        <span className="block font-display text-base font-extrabold leading-tight tracking-tight text-ink">Panda Teacher Companion</span>
        <span className="block text-xs text-muted">{pick(lang, "For teachers · CBSE Class 10 & 12", "शिक्षकों के लिए · CBSE कक्षा 10 और 12")}</span>
      </span>
    </Link>
  );
}
